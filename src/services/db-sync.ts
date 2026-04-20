import { GraphUser } from "@/types/user";

const API_BASE_URL = typeof window !== 'undefined' 
  ? (process.env.NEXT_PUBLIC_SYNC_SERVER_URL || "http://localhost:3001/api")
  : "http://localhost:3001/api";

let isServerOffline = false;
let lastCheckTime = 0;

const checkServerHealth = async () => {
  const now = Date.now();
  if (isServerOffline && now - lastCheckTime < 60000) return false; // Don't check more than once a minute if offline
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1000);
    const response = await fetch(`${API_BASE_URL}/users`, { method: 'HEAD', signal: controller.signal });
    clearTimeout(timeoutId);
    isServerOffline = !response.ok && response.status !== 404;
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
    if (!await checkServerHealth()) return [];
    
    try {
      const response = await fetch(`${API_BASE_URL}/users`);
      if (!response.ok) return [];
      return await response.json();
    } catch (e) {
      if (e instanceof TypeError && e.message.includes("fetch")) {
        // Silently handled by health check
      } else {
        console.error("Failed to fetch all cached users:", e);
      }
      return [];
    }
  },

  /**
   * Fetches the cached user rapidly from Supabase `wp_data.users` table
   */
  async getCachedUser(email: string): Promise<GraphUser | null> {
    if (!await checkServerHealth()) return null;
    try {
      const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(email)}`);
      
      if (!response.ok) {
        if (response.status !== 404) {
          console.error(`MySQL cache fetch error: ${response.status} ${response.statusText}`);
        }
        return null;
      }

      const data = await response.json();
      if (!data) return null;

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
      };
    } catch (e) {
      // Quietly fail for connectivity issues to keep UX clean
      if (!(e instanceof TypeError && e.message.includes("fetch"))) {
        console.error("MySQL network connectivity failed:", e);
      }
      return null;
    }
  },

  /**
   * Reconstructs the complete UserData payload from available caches
   * Allows the UI to render instantly while background fetch processes.
   */
  async fetchFullCachedUserData(email: string): Promise<any | null> {
    const user = await this.getCachedUser(email);
    if (!user) return null;

    // Fetch all module data in parallel for speed
    const [emails, files, teams, memberships] = await Promise.all([
      this.fetchModuleCache(user.id, 'mail'),
      this.fetchModuleCache(user.id, 'files'),
      this.fetchModuleCache(user.id, 'teams'),
      this.fetchModuleCache(user.id, 'permissions')
    ]);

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
   * Syncs a list of items to the module cache table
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
    if (!await checkServerHealth()) return;
    try {
      const response = await fetch(`${API_BASE_URL}/users/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(user)
      });
      
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        console.error("Failed to Sync User to MySQL:", errData || response.statusText);
      }
    } catch (e) {
      if (!(e instanceof TypeError && e.message.includes("fetch"))) {
        console.error("MySQL Sync process write execution failed:", e);
      }
    }
  }
};
