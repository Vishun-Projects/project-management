"use client";

import React, { useState, useEffect } from "react";
import { UserData, GraphUser, Email, Chat } from "@/types/user";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { RefreshCw, Shield, AlertCircle, Database, Cloud, Plus, Key, Mail, Users, FolderOpen } from "lucide-react";
import SearchBar from "@/components/dashboard/SearchBar";
import UserOverviewCard from "@/components/dashboard/UserOverviewCard";
import ProfileTab from "@/components/dashboard/tabs/ProfileTab";
import { fetchCoreProfile, fetchUserEmails, fetchUserFiles, fetchUserTeams, fetchUserChats, fetchUserMemberships } from "@/services/microsoft-graph";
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

// Dynamic imports for heavy tab components
const MailTab = dynamic(() => import("@/components/dashboard/tabs/MailTab"), {
  loading: () => <div className="h-96 flex items-center justify-center bg-muted/20 animate-pulse rounded-lg text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50">Loading Hub Mail...</div>,
  ssr: false
});

const FilesTab = dynamic(() => import("@/components/dashboard/tabs/FilesTab"), {
  loading: () => <div className="h-96 flex items-center justify-center bg-muted/20 animate-pulse rounded-lg text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50">Loading File Hub...</div>,
  ssr: false
});

const TeamsTab = dynamic(() => import("@/components/dashboard/tabs/TeamsTab"), {
  loading: () => <div className="h-96 flex items-center justify-center bg-muted/20 animate-pulse rounded-lg text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50">Loading Team Sync...</div>,
  ssr: false
});

const AuditLogDialog = dynamic(() => import("@/components/dashboard/AuditLogDialog"), {
  ssr: false
});

const CalendarTab = dynamic(() => import("@/components/dashboard/tabs/CalendarTab"), {
  ssr: false
});

const PermissionsTab = dynamic(() => import("@/components/dashboard/tabs/PermissionsTab"), {
  ssr: false
});

const UsersTable = dynamic(() => import("@/components/dashboard/UsersTable"), {
  ssr: false
});

export function EnterpriseHub() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [activeTab, setActiveTab] = useState("profile");
  
  // Per-module loading states for SWR
  const [loadingModules, setLoadingModules] = useState<Record<string, boolean>>({});
  
  // Directory Mode: 'cloud' (Microsoft Graph) or 'domain' (Local AD)
  const [directoryMode, setDirectoryMode] = useState<'cloud' | 'domain'>('cloud');
  
  const [directoryUsers, setDirectoryUsers] = useState<any[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredUsers = directoryUsers.filter(user => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (user.displayName?.toLowerCase().includes(q)) ||
      (user.mail?.toLowerCase().includes(q)) ||
      (user.userPrincipalName?.toLowerCase().includes(q)) ||
      (user.sAMAccountName?.toLowerCase().includes(q)) ||
      (user.employeeID?.toLowerCase().includes(q))
    );
  });

  // LDAP UI State
  const [showLdapDialog, setShowLdapDialog] = useState(false);
  const [selectedLdapUser, setSelectedLdapUser] = useState<any>(null);

  const refreshDirectory = async () => {
    setIsUsersLoading(true);
    try {
      if (directoryMode === 'cloud') {
        const users = await dbSyncService.fetchAllCachedUsers();
        setDirectoryUsers(users);
      } else {
        const result = await fetchAllLdapUsersAction();
        if (result.success) {
          setDirectoryUsers(result.data || []);
        } else {
          toast.error("Failed to fetch LDAP users: " + result.error);
        }
      }
    } catch (err) {
      console.error("Failed to refresh directory:", err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  useEffect(() => {
    refreshDirectory();
  }, [directoryMode]);

  // Sync Logic
  const loadModule = async (email: string, module: string, currentUserData: UserData) => {
    if (loadingModules[module]) return;
    
    setLoadingModules(prev => ({ ...prev, [module]: true }));
    try {
      switch (module) {
        case 'mail': {
          const mailResult = await fetchUserEmails(email);
          setUserData(prev => {
            if (!prev) return null;
            return {
              ...prev,
              emails: mailResult.emails,
              totalEmails: mailResult.totalEmails,
              emailsNextLink: mailResult.nextLink
            };
          });
          dbSyncService.syncModuleItems(currentUserData.user.id, 'mail', mailResult.emails);
          break;
        }
        case 'files': {
          const files = await fetchUserFiles(email);
          setUserData(prev => {
            if (!prev) return null;
            return { ...prev, files };
          });
          dbSyncService.syncModuleItems(currentUserData.user.id, 'files', files);
          break;
        }
        case 'teams': {
          const teams = await fetchUserTeams(email);
          const chatResult = await fetchUserChats(email, currentUserData.user);
          setUserData(prev => {
            if (!prev) return null;
            return {
              ...prev,
              teams,
              chats: chatResult.chats,
              chatsNextLink: chatResult.nextLink
            };
          });
          dbSyncService.syncModuleItems(currentUserData.user.id, 'teams', teams);
          break;
        }
        case 'permissions': {
          const memberships = await fetchUserMemberships(email);
          setUserData(prev => {
            if (!prev) return null;
            return { ...prev, memberships };
          });
          dbSyncService.syncModuleItems(currentUserData.user.id, 'permissions', memberships);
          break;
        }
      }
    } catch (err: any) {
      console.error(`Failed to load module ${module}:`, err);
      toast.error(`Module ${module} failed: ${err.message || 'Unknown error'}`);
    } finally {
      setLoadingModules(prev => ({ ...prev, [module]: false }));
    }
  };

  const handleManualSync = async () => {
    if (!userData) return;
    
    setIsLoading(true);
    const syncToast = toast.loading("Syncing member data to local database...");
    
    try {
      await dbSyncService.upsertAzureUser(userData.user);
      if (userData.emails.length > 0) await dbSyncService.syncModuleItems(userData.user.id, 'mail', userData.emails);
      if (userData.files.length > 0) await dbSyncService.syncModuleItems(userData.user.id, 'files', userData.files);
      if (userData.teams.length > 0) await dbSyncService.syncModuleItems(userData.user.id, 'teams', userData.teams);
      if (userData.memberships.length > 0) await dbSyncService.syncModuleItems(userData.user.id, 'permissions', userData.memberships);

      toast.success("Member cached successfully!", { id: syncToast });
    } catch (error) {
      toast.error("Local sync failed.", { id: syncToast });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailsUpdated = (newEmails: Email[], newNextLink: string | undefined) => {
    if (userData) {
      setUserData({
        ...userData,
        emails: [...userData.emails, ...newEmails],
        emailsNextLink: newNextLink
      });
    }
  };

  const handleChatsUpdated = (newChats: Chat[], newNextLink: string | undefined) => {
    if (userData) {
      setUserData({
        ...userData,
        chats: [...userData.chats, ...newChats],
        chatsNextLink: newNextLink
      });
    }
  };

  // LDAP Handlers
  const handleEditLdap = (user: any) => {
    setSelectedLdapUser(user);
    setShowLdapDialog(true);
  };

  const handleAddLdap = () => {
    setSelectedLdapUser(null);
    setShowLdapDialog(true);
  };

  const handleDeleteLdap = async (dn: string) => {
    if (!confirm("Are you sure you want to delete this user from the Domain?")) return;
    const result = await deleteLdapUserAction(dn);
    if (result.success) {
      toast.success(result.message);
      refreshDirectory();
    } else {
      toast.error(result.message);
    }
  };

  const handleResetPassword = async (dn: string) => {
    const newPassword = prompt("Enter new password for this user:");
    if (!newPassword) return;
    const result = await resetLdapPasswordAction(dn, newPassword);
    if (result.success) toast.success(result.message);
    else toast.error(result.message);
  };

  const handleToggleStatus = async (dn: string, currentUAC: number, type: string, isOn: boolean) => {
    const result = await toggleLdapFlagAction(dn, type, !isOn, currentUAC);
    if (result.success) {
      toast.success(result.message);
      refreshDirectory();
    } else {
      toast.error(result.message);
    }
  };

  const handleSearch = async (query: string) => {
    if (!query) {
      setSearchQuery("");
      setUserData(null);
      return;
    }

    setSearchQuery(query);
    const isEmail = query.includes('@');

    // If it's just a name, we've already filtered the table via filteredUsers.
    // But if it's an email, we attempt a full profile load.
    if (!isEmail) return;

    setIsLoading(true);
    setError(null);
    try {
      // Step 1: Eagerly load from Local DB Cache
      const cachedData = await dbSyncService.fetchFullCachedUserData(query);
      if (cachedData) {
        setUserData(cachedData); 
        setIsLoading(false);
        toast.info("Showing cached data, fetching latest...");
      }

      // Step 2: Background Profile Sync (Silencing manager errors)
      const freshUser = await fetchCoreProfile(query);
      
      const baseUserData: UserData = cachedData ? {
        ...cachedData,
        user: freshUser
      } : {
        user: freshUser,
        emails: [], totalEmails: 0, events: [], teams: [], chats: [], files: [], memberships: []
      };
      
      setUserData(baseUserData);
      refreshDirectory();

      // Step 3: Trigger module reloads
      const identifier = freshUser.id || freshUser.userPrincipalName || query;
      loadModule(identifier, 'mail', baseUserData);
      loadModule(identifier, 'files', baseUserData);
      loadModule(identifier, 'teams', baseUserData);
      loadModule(identifier, 'permissions', baseUserData);

      if (!cachedData) {
        toast.success("Profile loaded from Microsoft");
      }
    } catch (err: any) {
      console.error("Search error:", err);
      // If direct email fetch fails, don't show full-page error, just toast
      toast.error("Cloud member not found. Local data used if available.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-background flex flex-col font-sans">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto w-full px-4 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-[9px] font-black uppercase tracking-[0.25em] text-muted-foreground/60 leading-none mb-1">Enterprise Intelligence</div>
            <h1 className="text-[18px] sm:text-[20px] font-black text-foreground tracking-tight leading-tight">
              {userData ? (
                <span className="flex items-center gap-2">
                  <span className="text-primary/80">Member:</span> {userData.user.displayName}
                </span>
              ) : (
                directoryMode === 'cloud' ? "Cloud Directory Console" : "Domain Directory Console"
              )}
            </h1>
            <p className="text-[11px] font-bold text-muted-foreground/80 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {directoryMode === 'cloud' ? "Microsoft Entra ID" : "Local Windows Domain"}
              <span className="opacity-30">|</span>
              <span className="text-foreground/60 uppercase">{activeTab}</span>
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex bg-muted/30 p-1 rounded-full border border-border mr-2">
              <Button 
                variant={directoryMode === 'cloud' ? "default" : "ghost"} 
                size="sm" 
                onClick={() => { setDirectoryMode('cloud'); setUserData(null); }}
                className={cn("h-7 px-3 text-[11px] font-bold rounded-full transition-all", directoryMode === 'cloud' ? "shadow-sm bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
              >
                <Cloud className="h-3 w-3 mr-1.5" /> CLOUD
              </Button>
              <Button 
                variant={directoryMode === 'domain' ? "default" : "ghost"} 
                size="sm" 
                onClick={() => { setDirectoryMode('domain'); setUserData(null); }}
                className={cn("h-7 px-3 text-[11px] font-bold rounded-full transition-all", directoryMode === 'domain' ? "shadow-sm bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
              >
                <Database className="h-3 w-3 mr-1.5" /> DOMAIN
              </Button>
            </div>

            {directoryMode === 'domain' && !userData && (
              <Button onClick={handleAddLdap} size="sm" className="h-9 px-4 text-[13px] font-medium rounded-full bg-foreground text-background hover:bg-foreground/90">
                <Plus className="h-3.5 w-3.5 mr-2" /> Add User
              </Button>
            )}

            {userData && (
              <>
                <Button variant="outline" size="sm" onClick={handleManualSync} disabled={isLoading} className="h-9 px-4 text-[13px] font-medium rounded-full border-zinc-200 dark:border-zinc-800">
                  <Shield className="h-3 w-3 mr-2" /> Cache Hub
                </Button>
                <Button variant="outline" size="sm" onClick={() => setUserData(null)} className="h-9 px-4 text-[13px] font-medium rounded-full border-zinc-200 dark:border-zinc-800">
                  Back to Directory
                </Button>
              </>
            )}
            
            <Button variant="outline" size="sm" onClick={refreshDirectory} disabled={isUsersLoading} className="h-9 px-4 text-[13px] font-medium rounded-full border-zinc-200 dark:border-zinc-800">
              <RefreshCw className={cn("h-3 w-3 mr-2", isUsersLoading && "animate-spin")} /> Refresh
            </Button>

            <div className="hidden sm:block">
              <AuditLogDialog />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-4 lg:px-8 py-10 space-y-12 pb-32">
        {error && (
          <div className="max-w-2xl mx-auto p-4 border border-destructive/20 bg-destructive/5 rounded-lg flex items-center gap-3">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <p className="text-[13px] font-medium text-destructive">{error}</p>
          </div>
        )}

        {userData ? (
          <div className="space-y-12 animate-in fade-in duration-500">
            <UserOverviewCard user={userData.user} />
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="relative mb-12 overflow-x-auto no-scrollbar">
                <TabsList className="bg-transparent h-auto p-0 flex space-x-6 justify-start">
                  {[
                    { id: 'profile', label: 'Profile' },
                    { id: 'mail', label: 'Mail' },
                    { id: 'calendar', label: 'Events' },
                    { id: 'teams', label: 'Teams' },
                    { id: 'files', label: 'Files' },
                    { id: 'permissions', label: 'Permissions' }
                  ].map(tab => (
                    <TabsTrigger 
                      key={tab.id}
                      value={tab.id}
                      className="data-[state=active]:bg-foreground data-[state=active]:text-background px-4 py-1.5 rounded-full text-[13px] font-medium transition-all text-muted-foreground hover:text-foreground bg-transparent shadow-none"
                    >
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <div className="absolute bottom-[-16px] left-0 right-0 h-[1px] bg-border" />
              </div>
              
              <div className="mt-0 lg:mt-4">
                <TabsContent value="profile" className="m-0 focus-visible:outline-none"><ProfileTab user={userData.user} /></TabsContent>
                
                <TabsContent value="mail" className="m-0 focus-visible:outline-none">
                  {userData.emails.length === 0 && loadingModules['mail'] ? (
                    <div className="h-64 flex flex-col items-center justify-center gap-4 bg-muted/10 border border-dashed border-border rounded-xl">
                       <Mail className="h-8 w-8 text-primary animate-bounce" />
                       <p className="text-xs font-medium text-muted-foreground">Loading mail...</p>
                    </div>
                  ) : (
                    <MailTab 
                      emails={userData.emails} 
                      totalEmails={userData.totalEmails} 
                      nextLink={userData.emailsNextLink}
                      onLoadMore={handleEmailsUpdated}
                      userEmail={userData.user.mail}
                    />
                  )}
                </TabsContent>

                <TabsContent value="calendar" className="m-0 focus-visible:outline-none"><CalendarTab events={userData.events} /></TabsContent>
                
                <TabsContent value="teams" className="m-0 focus-visible:outline-none">
                  {userData.teams.length === 0 && loadingModules['teams'] ? (
                    <div className="h-64 flex flex-col items-center justify-center gap-4 bg-muted/10 border border-dashed border-border rounded-xl">
                        <Users className="h-8 w-8 text-primary animate-pulse" />
                        <p className="text-xs font-medium text-muted-foreground">Loading teams...</p>
                    </div>
                  ) : (
                    <TeamsTab 
                      teams={userData.teams} 
                      chats={userData.chats} 
                      user={userData.user} 
                      nextLink={userData.chatsNextLink}
                      onLoadMore={handleChatsUpdated}
                    />
                  )}
                </TabsContent>

                <TabsContent value="files" className="m-0 focus-visible:outline-none">
                  {userData.files.length === 0 && loadingModules['files'] ? (
                    <div className="h-[400px] flex flex-col items-center justify-center gap-4 bg-muted/10 border border-dashed border-border rounded-xl">
                        <FolderOpen className="h-8 w-8 text-primary animate-pulse" />
                        <p className="text-xs font-medium text-muted-foreground">Loading files...</p>
                    </div>
                  ) : (
                    <FilesTab files={userData.files} userEmail={userData.user.mail} />
                  )}
                </TabsContent>

                <TabsContent value="permissions" className="m-0 focus-visible:outline-none">
                  {userData.memberships.length === 0 && loadingModules['permissions'] ? (
                    <div className="h-32 flex items-center justify-center gap-3 bg-muted/10 border border-dashed border-border rounded-xl">
                        <Shield className="h-5 w-5 text-primary animate-spin" />
                        <p className="text-xs font-medium text-muted-foreground">Loading permissions...</p>
                    </div>
                  ) : (
                    <PermissionsTab memberships={userData.memberships} />
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </div>
        ) : (
          <div className="space-y-10 animate-in fade-in duration-500">
            <div className="space-y-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">
                {directoryMode === 'cloud' ? "Azure Entra Directory" : "Local Domain Users"}
              </div>
              <SearchBar onSearch={handleSearch} isLoading={isLoading} />
            </div>

            <div className="rounded-xl border border-border overflow-hidden bg-background">
              <UsersTable 
                users={filteredUsers} 
                onViewDetails={handleSearch} 
                isLoading={isUsersLoading} 
                isLdap={directoryMode === 'domain'}
                onEditLdap={handleEditLdap}
                onDeleteLdap={handleDeleteLdap}
                onResetPassword={handleResetPassword}
                onToggleStatus={handleToggleStatus}
              />
            </div>
          </div>
        )}
      </main>

      <LdapUserDialog 
        open={showLdapDialog} 
        onOpenChange={setShowLdapDialog} 
        user={selectedLdapUser}
        onSuccess={refreshDirectory}
      />
    </div>
  );
}
