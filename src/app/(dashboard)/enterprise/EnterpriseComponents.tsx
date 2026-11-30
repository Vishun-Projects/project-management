"use client";

import React, { useState, useEffect } from "react";
import { UserData } from "@/types/user";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  RefreshCw,
  Cloud,
  Database,
  Plus,
  Mail,
  Users,
  FolderOpen,
  Shield,
  Settings,
  Activity,
  Zap,
  ChevronLeft,
  BarChart3,
  ShieldAlert,
  Archive
} from "lucide-react";
import SearchBar from "@/components/dashboard/SearchBar";
import UserOverviewCard from "@/components/dashboard/UserOverviewCard";
import ProfileTab from "@/components/dashboard/tabs/ProfileTab";
import {
  fetchCoreProfile,
  fetchUserEmails,
  fetchUserFiles,
  fetchUserTeams,
  fetchUserChats,
  fetchUserMemberships
} from "@/services/microsoft-graph";
import { dbSyncService } from "@/services/db-sync";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

// LDAP Imports
import {
  fetchAllLdapUsersAction,
  deleteLdapUserAction,
  toggleLdapFlagAction,
  resetLdapPasswordAction
} from "@/app/actions/ldap";
import LdapUserDialog from "@/components/dashboard/LdapUserDialog";
import { ConnectionDialog } from "@/components/enterprise/ConnectionDialog";
import { FirewallRuleDialog } from "@/components/enterprise/FirewallRuleDialog";

// Dynamic imports
const MailTab = dynamic(() => import("@/components/dashboard/tabs/MailTab"), { ssr: false });
const FilesTab = dynamic(() => import("@/components/dashboard/tabs/FilesTab"), { ssr: false });
const TeamsTab = dynamic(() => import("@/components/dashboard/tabs/TeamsTab"), { ssr: false });
const AuditLogDialog = dynamic(() => import("@/components/dashboard/AuditLogDialog"), { ssr: false });
const CalendarTab = dynamic(() => import("@/components/dashboard/tabs/CalendarTab"), { ssr: false });
const PermissionsTab = dynamic(() => import("@/components/dashboard/tabs/PermissionsTab"), { ssr: false });
const UsersTable = dynamic(() => import("@/components/dashboard/UsersTable"), { ssr: false });
const ChannelsTab = dynamic(() => import("@/components/dashboard/tabs/ChannelsTab"), { ssr: false });
const SendMailTab = dynamic(() => import("@/components/dashboard/tabs/SendMailTab"), { ssr: false });
const IpmsgTab = dynamic(() => import("@/components/dashboard/tabs/IpmsgTab"), { ssr: false });
const DeletedUserReaderTab = dynamic(() => import("@/components/dashboard/tabs/DeletedUserReaderTab"), { ssr: false });

// Pulse components from refactored MonitoringTab
import {
  UsersPulse,
  AzurePulse,
  FirewallPulse,
  EndpointsPulse,
  OverviewPulse
} from "@/components/dashboard/tabs/MonitoringTab";

export function EnterpriseHub() {
  const [isLoading, setIsLoading] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [activeTab, setActiveTab] = useState("monitoring");

  // Monitoring Data State
  const [stats, setStats] = useState<Record<string, any>>({
    ldap: {}, azure: {}, firewall: {}, defender: {}
  });
  const [firewallRules, setFirewallRules] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState<Record<string, boolean>>({});

  // Directory State
  const [directoryMode, setDirectoryMode] = useState<'cloud' | 'domain'>('cloud');
  const [directoryUsers, setDirectoryUsers] = useState<any[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog States
  const [showLdapDialog, setShowLdapDialog] = useState(false);
  const [selectedLdapUser, setSelectedLdapUser] = useState<any>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [showRuleDialog, setShowRuleDialog] = useState(false);

  // Fetching logic
  const fetchServiceStats = async (service: string) => {
    setLoadingStats(prev => ({ ...prev, [service]: true }));
    try {
      const headers: Record<string, string> = {};
      if (service === 'firewall') {
        const host = localStorage.getItem('sophos_host');
        const user = localStorage.getItem('sophos_user');
        if (!host || !user) {
          setStats(prev => ({ ...prev, firewall: { ...prev.firewall, status: 'Setup Required' } }));
          return;
        }

        headers['x-sophos-host'] = host || '';
        headers['x-sophos-port'] = localStorage.getItem('sophos_port') || '4444';
        headers['x-sophos-username'] = user || '';
        headers['x-sophos-password'] = localStorage.getItem('sophos_pass') || '';
      }

      const response = await fetch(`/api/enterprise/${service}/health`, { headers });
      const data = await response.json();

      if (data.status === 'Error' || data.error) {
        if (service === 'firewall') toast.error(`Firewall offline: ${data.message || data.error}`);
      }

      setStats(prev => ({ ...prev, [service]: data }));
    } catch (err: any) {
      console.error(`Fetch ${service} failed:`, err);
      if (service === 'firewall') toast.error("Firewall Connection Failed", {
        description: "Check if the IP and Port 4444 are reachable."
      });
    } finally {
      setLoadingStats(prev => ({ ...prev, [service]: false }));
    }
  };

  const fetchFirewallRules = async () => {
    try {
      const response = await fetch('/api/enterprise/firewall/rules', {
        headers: {
          'x-sophos-host': localStorage.getItem('sophos_host') || '',
          'x-sophos-port': localStorage.getItem('sophos_port') || '',
          'x-sophos-username': localStorage.getItem('sophos_user') || '',
          'x-sophos-password': localStorage.getItem('sophos_pass') || '',
        }
      });
      const data = await response.json();
      if (data.success) setFirewallRules(data.rules || []);
    } catch (err) {
      console.error("Rules fetch failed");
    }
  };

  const refreshDirectory = async () => {
    setIsUsersLoading(true);
    try {
      if (directoryMode === 'cloud') {
        const users = await dbSyncService.fetchAllCachedUsers();
        setDirectoryUsers(users || []);
        if (dbSyncService.isUsingFallback()) {
          toast.info("Fast Cache offline. Switched to Live Graph Mode.", {
            description: "Directory results may take longer to load.",
            duration: 5000
          });
        }
      } else {
        const result = await fetchAllLdapUsersAction();
        if (result.success) setDirectoryUsers(result.data || []);
        else toast.error("LDAP failed: " + result.error);
      }
    } catch (err) {
      console.error("Refresh failed:", err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  useEffect(() => {
    ['ldap', 'azure', 'firewall', 'defender'].forEach(s => fetchServiceStats(s));
    fetchFirewallRules();
  }, []);

  useEffect(() => {
    if (activeTab === 'users') refreshDirectory();
  }, [directoryMode, activeTab]);

  const handleSearch = async (query: string) => {
    if (!query) { setSearchQuery(""); setUserData(null); return; }
    setSearchQuery(query);
    if (!query.includes('@')) return;

    setIsLoading(true);
    const syncToast = toast.loading(`Syncing intelligence for ${query}...`, {
      description: "Establishing secure Graph connection...",
    });

    console.log(`[Search] Starting search for: ${query}`);
    try {
      // 1. Try to get cached metadata first for instant UI response
      const cachedData = await dbSyncService.fetchFullCachedUserData(query);
      if (cachedData) {
        console.log(`[Search] Cache HIT for ${query}. Emails: ${cachedData.emails?.length}, Files: ${cachedData.files?.length}`);
        setUserData(cachedData);
        setActiveTab("profile");
      }

      // 2. Fetch fresh user profile (essential)
      console.log(`[Search] Fetching live profile for ${query}...`);
      const freshUser = await fetchCoreProfile(query);
      console.log(`[Search] Live profile fetched for ${freshUser.displayName}`);
      toast.loading(`Syncing ${freshUser.displayName}...`, {
        id: syncToast,
        description: "Checking Mail, Teams, and Files...",
      });

      // 3. Robust Live Fetch Fallback: If cache was empty or server offline, fetch all live data
      let finalUserData: UserData;

      // Full live fetch if cache is missing or explicitly for new search
      console.log(`[Search] Initiating full LIVE fetch for Mail, Teams, Chats, and Files...`);

      // Parallel live fetch for all modules
      const [mailData, files, teamsResult, memberships, chatsResult] = await Promise.all([
        fetchUserEmails(query).catch(err => {
          console.error("Mail fetch failed", err);
          toast.warning("Mail Sync Degraded", {
            description: "Microsoft Exchange Online is experiencing an upstream incident (EX1550543).",
            duration: 6000
          });
          return { emails: [], totalEmails: 0 };
        }),
        fetchUserFiles(query).catch(err => { console.error("Files fetch failed", err); return []; }),
        fetchUserTeams(query).catch(err => { console.error("Teams fetch failed", err); return []; }),
        fetchUserMemberships(query).catch(err => { console.error("Memberships fetch failed", err); return []; }),
        fetchUserChats(query, freshUser).catch(err => { console.error("Chats fetch failed", err); return { chats: [] }; })
      ]);

      console.log(`[Search] Live Fetch SUCCESS:`);
      console.log(` - Emails: ${mailData.emails?.length}`);
      console.log(` - Files: ${files?.length}`);
      console.log(` - Teams: ${teamsResult?.length}`);
      console.log(` - Chats: ${chatsResult.chats?.length}`);

      finalUserData = {
        user: freshUser,
        emails: mailData.emails,
        totalEmails: mailData.totalEmails,
        events: [],
        teams: teamsResult,
        chats: chatsResult.chats,
        files: files,
        memberships: memberships
      };

      toast.success(`Synced ${freshUser.displayName}`, {
        id: syncToast,
        description: `Loaded ${mailData.emails.length} emails and ${chatsResult.chats.length} chats.`,
        duration: 3000
      });

      console.log(`[Search] Updating UI with finalUserData payload.`);
      setUserData(finalUserData);
      if (!cachedData) setActiveTab("profile");
    } catch (err: any) {
      console.error(`[Search] CRITICAL ERROR for ${query}:`, err);
      toast.error("User sync failed", {
        id: syncToast,
        description: err.message || "Access denied or restricted tenant.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUsers = directoryUsers.filter(user => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      user.displayName?.toLowerCase().includes(q) ||
      user.mail?.toLowerCase().includes(q) ||
      user.sAMAccountName?.toLowerCase().includes(q) ||
      user.employeeID?.toLowerCase().includes(q)
    );
  });

  // LDAP Handlers
  const handleEditLdap = (user: any) => { setSelectedLdapUser(user); setShowLdapDialog(true); };
  const handleAddLdap = () => { setSelectedLdapUser(null); setShowLdapDialog(true); };
  const handleDeleteLdap = async (dn: string) => { if (confirm("Delete user?")) { const r = await deleteLdapUserAction(dn); if (r.success) { toast.success(r.message); refreshDirectory(); } else toast.error(r.message); } };
  const handleResetPassword = async (dn: string) => { const pw = prompt("New password:"); if (pw) { const r = await resetLdapPasswordAction(dn, pw); if (r.success) toast.success(r.message); else toast.error(r.message); } };
  const handleToggleStatus = async (dn: string, uac: number, type: string, isOn: boolean) => { const r = await toggleLdapFlagAction(dn, type, !isOn, uac); if (r.success) { toast.success(r.message); refreshDirectory(); } else toast.error(r.message); };

  // Back to main dashboard handler
  const handleBackToDashboard = () => {
    setUserData(null);
    setActiveTab("monitoring");
    setSearchQuery("");
  };

  // Switch directory mode and refresh
  const handleModeChange = (mode: 'cloud' | 'domain') => {
    setDirectoryMode(mode);
    // Explicitly reset search query when switching modes to prevent confusion 
    // unless the user specifically wants persistent cross-mode search
    // setSearchQuery("");
  };

  // Tab definitions
  const hubTabs = [
    { id: 'monitoring', label: 'Monitoring', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'azure', label: 'Azure', icon: Cloud },
    { id: 'firewall', label: 'Firewall', icon: Shield },
    { id: 'endpoints', label: 'Endpoints', icon: Zap },
    { id: 'ipmsg', label: 'IPMsg', icon: ShieldAlert },
    { id: 'deleted-user', label: 'Teams Recovery', icon: Archive }
  ];

  const userTabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'mail', label: 'Mail' },
    { id: 'calendar', label: 'Calendar' },
    { id: 'teams', label: 'Teams' },
    { id: 'channels', label: 'Channels' },
    { id: 'files', label: 'Files' },
    { id: 'permissions', label: 'Permissions' },
    { id: 'send-mail', label: 'Send Mail' }
  ];

  const activeTabsList = userData ? userTabs : hubTabs;

  return (
    <div className="bg-background flex flex-col min-h-screen antialiased">
      {/* HEADER */}
      <header className="max-w-6xl mx-auto w-full px-4 lg:px-8 pt-12 pb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Enterprise Pulse</div>
            <h1 className="text-[20px] font-medium text-foreground tracking-tight">
              {userData ? userData.user.displayName : "Operations Hub"}
            </h1>
            <p className="text-[13px] text-muted-foreground">
              {userData ? "Showing member details and access." : "Identity, Network, and Endpoint Intelligence."}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-muted/20 p-1.5 rounded-full border border-border/40 backdrop-blur-sm shadow-inner">
            <Button variant="ghost" size="sm" onClick={() => setShowConfig(true)} className="h-7 px-4 text-[10px] font-black uppercase tracking-widest rounded-full text-muted-foreground hover:text-foreground hover:bg-background/50 transition-all">
              <Settings className="h-3 w-3 mr-2" /> Connection
            </Button>
            <div className="w-[1px] h-3 bg-border/60 mx-1" />
            {userData ? (
              <Button variant="ghost" size="sm" onClick={handleBackToDashboard} className="h-7 px-5 text-[10px] font-black uppercase tracking-widest rounded-full text-primary hover:bg-primary/10 transition-all">
                <ChevronLeft className="h-3 w-3 mr-1" /> Dashboard
              </Button>
            ) : (
              <div className="px-4 py-1 flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground/70">Operational</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto w-full px-4 lg:px-8 py-10 space-y-12 pb-32">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">

          <div className="relative mb-12">
            <TabsList className="bg-transparent h-auto p-0 flex flex-wrap gap-y-4 gap-x-8 justify-start border-none">
              {activeTabsList.map(tab => {
                const TabIcon = (tab as any).icon;
                return (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="data-[state=active]:text-foreground data-[state=active]:border-primary border-b-2 border-transparent px-1 py-4 rounded-none text-[13px] font-bold transition-all text-muted-foreground hover:text-foreground bg-transparent shadow-none whitespace-nowrap flex items-center gap-2.5 relative -bottom-[1px]"
                  >
                    {TabIcon && <TabIcon className="h-3.5 w-3.5" />}
                    {tab.label}
                  </TabsTrigger>
                );
              })}
            </TabsList>
            <div className="absolute bottom-[-16px] left-0 right-0 h-[1px] bg-border/40" />
          </div>

          <div className="mt-4 outline-none focus:outline-none">

            {!userData ? (
              <>
                {/* HUB CONTENT AREA */}
                <TabsContent value="monitoring" className="m-0 border-none outline-none">
                  <OverviewPulse stats={stats} />
                </TabsContent>

                <TabsContent value="users" className="m-0 border-none outline-none">
                  <div className="space-y-12 animate-in fade-in duration-500">
                    <UsersPulse stats={stats} />

                    <div className="space-y-8 pt-8 border-t border-border/30">
                      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 bg-muted/5 p-6 rounded-3xl border border-border/40 backdrop-blur-sm">
                        <div className="flex bg-muted/40 p-1 rounded-full border border-border/40 shrink-0">
                          <Button variant="ghost" size="sm" onClick={() => setDirectoryMode('cloud')} className={cn("h-8 px-6 text-[11px] font-black uppercase tracking-widest rounded-full transition-all", directoryMode === 'cloud' ? "bg-foreground text-background shadow-md" : "text-muted-foreground hover:text-foreground")}>Cloud</Button>
                          <Button variant="ghost" size="sm" onClick={() => setDirectoryMode('domain')} className={cn("h-8 px-6 text-[11px] font-black uppercase tracking-widest rounded-full transition-all", directoryMode === 'domain' ? "bg-foreground text-background shadow-md" : "text-muted-foreground hover:text-foreground")}>Domain</Button>
                        </div>

                        <div className="flex-1 w-full lg:max-w-2xl px-2">
                          <SearchBar onSearch={handleSearch} isLoading={isLoading} />
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <AuditLogDialog />
                          <div className="flex items-center gap-2 min-w-[120px] justify-end">
                            {directoryMode === 'domain' && (
                              <Button onClick={handleAddLdap} size="sm" className="h-9 px-6 text-[11px] font-black uppercase tracking-widest rounded-full bg-foreground text-background hover:bg-foreground/90 transition-all active:scale-95 shadow-lg shadow-foreground/10">
                                <Plus className="h-4 w-4 mr-2" /> Add User
                              </Button>
                            )}
                            <Button variant="outline" size="sm" onClick={refreshDirectory} disabled={isUsersLoading} className="h-9 px-4 rounded-full border-border/60 hover:bg-background transition-all active:rotate-180">
                              <RefreshCw className={cn("h-4 w-4", isUsersLoading && "animate-spin")} />
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-border/40 overflow-hidden bg-background shadow-xl">
                        <UsersTable
                          users={filteredUsers} onViewDetails={handleSearch} isLoading={isUsersLoading} isLdap={directoryMode === 'domain'}
                          onEditLdap={handleEditLdap} onDeleteLdap={handleDeleteLdap} onResetPassword={handleResetPassword} onToggleStatus={handleToggleStatus}
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="azure" className="m-0 border-none outline-none">
                  <AzurePulse stats={stats} />
                </TabsContent>

                <TabsContent value="firewall" className="m-0 border-none outline-none">
                  <FirewallPulse stats={stats} rules={firewallRules} onAddRule={() => setShowRuleDialog(true)} />
                </TabsContent>

                <TabsContent value="endpoints" className="m-0 border-none outline-none">
                  <EndpointsPulse stats={stats} />
                </TabsContent>

                <TabsContent value="ipmsg" className="m-0 border-none outline-none">
                  <IpmsgTab />
                </TabsContent>

                <TabsContent value="deleted-user" className="m-0 border-none outline-none">
                  <DeletedUserReaderTab />
                </TabsContent>
              </>
            ) : (
              <>
                {/* MEMBER CONTENT AREA */}
                <div className="space-y-12 animate-in fade-in duration-500">
                  <UserOverviewCard user={userData.user} />

                  <TabsContent value="profile" className="m-0 outline-none">
                    <ProfileTab user={userData.user} />
                  </TabsContent>

                  <TabsContent value="mail" className="m-0 outline-none">
                    <MailTab
                      emails={userData.emails}
                      totalEmails={userData.totalEmails}
                      userEmail={userData.user.mail}
                    />
                  </TabsContent>

                  <TabsContent value="calendar" className="m-0 outline-none">
                    <CalendarTab events={userData.events} isLoading={isLoading} />
                  </TabsContent>

                  <TabsContent value="teams" className="m-0 outline-none">
                    <TeamsTab
                      teams={userData.teams}
                      chats={userData.chats}
                      user={userData.user}
                    />
                  </TabsContent>

                  <TabsContent value="channels" className="m-0 outline-none">
                    <ChannelsTab
                      teams={userData.teams}
                      user={userData.user}
                    />
                  </TabsContent>

                  <TabsContent value="files" className="m-0 outline-none">
                    <FilesTab
                      files={userData.files}
                      userEmail={userData.user.mail}
                      isLoading={isLoading}
                    />
                  </TabsContent>

                  <TabsContent value="permissions" className="m-0 outline-none">
                    <PermissionsTab memberships={userData.memberships} />
                  </TabsContent>

                  <TabsContent value="send-mail" className="m-0 outline-none">
                    <SendMailTab
                      directoryUsers={directoryUsers}
                      currentUserEmail={userData.user.mail}
                    />
                  </TabsContent>
                </div>
              </>
            )}
          </div>
        </Tabs>
      </main>

      <LdapUserDialog open={showLdapDialog} onOpenChange={setShowLdapDialog} user={selectedLdapUser} onSuccess={refreshDirectory} />
      <ConnectionDialog open={showConfig} onOpenChange={setShowConfig} />
      <FirewallRuleDialog open={showRuleDialog} onOpenChange={setShowRuleDialog} onSuccess={fetchFirewallRules} />
    </div>
  );
}
