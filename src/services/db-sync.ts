import { GraphUser } from "@/types/user";

const API_BASE_URL = "/api-sync";

let isServerOffline = false;
let isSyncDisabled = false;
let isFallback = false;
let lastCheckTime = 0;

const checkServerHealth = async () => {
  const now = Date.now();
  // If we've determined the server is dead or sync is disabled for this session, don't re-check every time
  if (isServerOffline || isSyncDisabled) return false;
  
  if (now - lastCheckTime < 30000) return true; // Cache healthy status for 30s

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 800); // Tight timeout
    // Hit the proxy endpoint
    const response = await fetch(`${API_BASE_URL}/users`, { method: 'HEAD', signal: controller.signal });
    clearTimeout(timeoutId);
    
    // If we get a 404 on the base users endpoint, the server is running but doesn't have this API.
    // In that case, we should treat it as 'Sync Disabled' to stop the noise.
    if (response.status === 404) {
       isSyncDisabled = true;
       return false;
    }

    isServerOffline = !response.ok;
    lastCheckTime = now;
    return !isServerOffline;
  } catch (e) {
    isServerOffline = true;
    lastCheckTime = now;
    return false;
  }
};

/**
 * Service to sync Azure Graph API data down into Local MySQL Server
 * for SWR (Stale-While-Revalidate) caching mechanism.
 */
export const dbSyncService = {
  /**
   * Fetches all cached users from the wp_data_users table
   */
  async fetchAllCachedUsers(): Promise<GraphUser[]> {
    const isOnline = await checkServerHealth();
    
    if (isOnline) {
      try {
        const response = await fetch(`${API_BASE_URL}/users`);
        if (response.ok) {
          const users = await response.json();
          if (users && users.length > 0) {
            isFallback = false;
            return users;
          }
        }
      } catch (e) {
        console.warn("Fast Cache failed, falling back to Graph API...");
      }
    }
    
    // Fallback to Live Graph Data
    try {
      isFallback = true;
      const { fetchGraphUsers } = await import("./microsoft-graph");
      return await fetchGraphUsers();
    } catch (err) {
      console.error("Critical: Both Cache and Live Fetch failed", err);
      return [];
    }
  },

  /**
   * Fetches the cached user rapidly from Supabase `wp_data.users` table
   */
  async getCachedUser(email: string): Promise<GraphUser | null> {
    const isOnline = await checkServerHealth();
    
    if (isOnline) {
      try {
        const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(email)}`);
        
        if (response.ok) {
          const data = await response.json();
          if (data) {
             isFallback = false;
             // Reconstruct GraphUser natively from SQL schema map
             return {
               id: data.azure_id,
               displayName: data.display_name,
               mail: data.email,
               jobTitle: data.job_title,
               department: data.department,
               officeLocation: data.office_location,
               mobilePhone: data.mobile_phone,
               city: data.city,
               postalCode: data.postal_code,
               streetAddress: data.street_address,
               mailNickname: data.mail_nickname,
               accountEnabled: Boolean(data.account_enabled),
               lastSignInDateTime: data.last_sign_in_datetime,
               userPrincipalName: data.email, // Standardized 
               createdDateTime: data.created_at,
               manager: data.manager_name ? { displayName: data.manager_name, mail: "" } : null,
               chatBackgroundImg: data.chat_background_image,
               chatBgSettings: typeof data.chat_background_settings === 'string' 
                 ? JSON.parse(data.chat_background_settings) 
                 : (data.chat_background_settings || {}),
             };
          }
        }
      } catch (e) {
        console.warn("MySQL cache fetch failed, bypassing cache...");
      }
    }

    try {
      isFallback = true;
      const { fetchCoreProfile } = await import("./microsoft-graph");
      return await fetchCoreProfile(email);
    } catch (err) {
      return null;
    }
  },

  /**
   * Reconstructs the complete UserData payload from available caches
   * Allows the UI to render instantly while background fetch processes.
   */
  async fetchFullCachedUserData(email: string): Promise<any | null> {
    const user = await this.getCachedUser(email);
    if (!user) {
      console.log(`[Cache] No user record found for ${email}`);
      return null;
    }

    console.log(`[Cache] Fetching module data for ${user.id}...`);
    // Fetch all module data in parallel for speed
    const [emails, files, teams, memberships] = await Promise.all([
      this.fetchModuleCache(user.id, 'mail'),
      this.fetchModuleCache(user.id, 'files'),
      this.fetchModuleCache(user.id, 'teams'),
      this.fetchModuleCache(user.id, 'permissions')
    ]);

    console.log(`[Cache] Module status: Emails(${emails?.length}) Files(${files?.length}) Teams(${teams?.length})`);

    return {
      user: user,
      emails: emails || [],
      totalEmails: emails?.length || 0,
      events: [], // Calendar not prioritized for cache yet
      teams: teams || [],
      chats: [],  // Chats are too dynamic for simple caching right now
      files: files || [],
      memberships: memberships || []
    };
  },

  /**
   * Fetches specific module data from the cache table
   */
  async fetchModuleCache(userId: string, moduleType: string): Promise<any[]> {
    if (!await checkServerHealth()) return [];
    try {
      const response = await fetch(`${API_BASE_URL}/cache/${userId}/${moduleType}`);
      if (!response.ok) return [];
      return await response.json();
    } catch (e) {
      console.error(`Failed to fetch cache for ${moduleType}:`, e);
      return [];
    }
  },

  /**
   * Returns whether the service is currently falling back to live data
   */
  isUsingFallback(): boolean {
    return isFallback;
  },

  /**
   * syncs a list of items to the module cache table
   */
  async syncModuleItems(userId: string, moduleType: string, items: any[]): Promise<void> {
    if (!await checkServerHealth()) return;
    try {
      if (!items || items.length === 0) return;
      
      const response = await fetch(`${API_BASE_URL}/cache/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, moduleType, items })
      });
      
      if (!response.ok) {
        console.error(`Failed to sync module ${moduleType} to MySQL`);
      }
    } catch (e) {
      console.error(`MySQL Module Sync execution failed for ${moduleType}:`, e);
    }
  },

  /**
   * Pushes the latest Graph API data into the database asynchronously.
   */
  async upsertAzureUser(user: GraphUser): Promise<void> {
    if (isSyncDisabled || !await checkServerHealth()) return;
    try {
      const response = await fetch(`${API_BASE_URL}/users/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(user)
      });
      
      if (!response.ok) {
        if (response.status === 404) {
          isSyncDisabled = true; // Stop trying if endpoint doesn't exist
          return;
        }
        const errData = await response.json().catch(() => null);
        console.error("Failed to Sync User to MySQL:", errData || response.statusText);
      }
    } catch (e) {
      if (!(e instanceof TypeError && e.message.includes("fetch"))) {
        console.error("MySQL Sync process write execution failed:", e);
      }
    }
  },

  /**
   * Updates user specific chat settings in the database
   */
  async updateChatSettings(azureId: string, settings: { chatBackgroundImage: string | null; chatBgSettings: any }): Promise<boolean> {
    if (!await checkServerHealth()) return false;
    try {
      const response = await fetch(`${API_BASE_URL}/users/${azureId}/chat-settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      return response.ok;
    } catch (e) {
      console.error("Failed to update chat settings in MySQL:", e);
      return false;
    }
  },

  /**
   * Syncs a list of devices to the wp_data_devices table
   */
  async syncDevices(devices: any[]): Promise<void> {
    if (!await checkServerHealth()) return;
    try {
      if (!devices || devices.length === 0) return;
      
      const response = await fetch(`${API_BASE_URL}/devices/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ devices })
      });
      
      if (!response.ok) {
        console.error("Failed to sync devices to MySQL");
      }
    } catch (e) {
      console.error("MySQL Devices Sync failed:", e);
    }
  },

  /**
   * Fetches all cached devices from the wp_data_devices table
   */
  async fetchAllCachedDevices(): Promise<any[]> {
    if (!await checkServerHealth()) return [];
    try {
      const response = await fetch(`${API_BASE_URL}/devices`);
      if (!response.ok) return [];
      const data = await response.json();
      
      // Map SQL schema back to GraphDevice format
      return data.map((d: any) => ({
        id: d.id,
        deviceId: d.device_id,
        displayName: d.display_name,
        operatingSystem: d.os,
        operatingSystemVersion: d.os_version,
        trustType: d.trust_type,
        approximateLastSignInDateTime: d.last_signin,
        complianceState: d.compliance_state,
        isManaged: Boolean(d.is_managed),
        isCompliant: Boolean(d.is_compliant),
        manufacturer: d.manufacturer,
        model: d.model,
        synced_at: d.synced_at
      }));
    } catch (e) {
      console.error("Failed to fetch cached devices:", e);
      return [];
    }
  }
};
