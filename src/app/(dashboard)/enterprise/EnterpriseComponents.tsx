"use client";

import React, { useState, useEffect } from "react";
import { UserData, GraphUser, Email, Chat } from "@/types/user";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { RefreshCw, Download, Save, User, Mail, Calendar, Users, FolderOpen, Shield, AlertCircle } from "lucide-react";
import SearchBar from "@/components/dashboard/SearchBar";
import UserOverviewCard from "@/components/dashboard/UserOverviewCard";
import ProfileTab from "@/components/dashboard/tabs/ProfileTab";
import { fetchCoreProfile, fetchUserEmails, fetchUserFiles, fetchUserTeams, fetchUserChats, fetchUserMemberships, fetchGraphUsers } from "@/services/microsoft-graph";
import { dbSyncService } from "@/services/db-sync";
import { toast } from "sonner";
import dynamic from "next/dynamic";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";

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
  
  const [directoryUsers, setDirectoryUsers] = useState<GraphUser[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState(false);

  const refreshDirectory = async () => {
    setIsUsersLoading(true);
    try {
      const users = await dbSyncService.fetchAllCachedUsers();
      setDirectoryUsers(users);
    } catch (err) {
      console.error("Failed to refresh users directory:", err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  React.useEffect(() => {
    refreshDirectory();
  }, []);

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

  const handleSearch = async (email: string) => {
    if (!email) {
      toast.error("Please enter an email address");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      // Step 1: Eagerly load from Local DB Cache (Instant render)
      const cachedData = await dbSyncService.fetchFullCachedUserData(email);
      if (cachedData) {
        setUserData(cachedData); 
        setIsLoading(false); // Stop main spinner as we have UI now
        toast.info("Showing cached data, fetching latest from Microsoft...");
      }

      // Step 2: Background Profile Sync (Fastest Graph Call)
      const freshUser = await fetchCoreProfile(email);
      
      const baseUserData: UserData = cachedData ? {
        ...cachedData,
        user: freshUser
      } : {
        user: freshUser,
        emails: [], totalEmails: 0, events: [], teams: [], chats: [], files: [], memberships: []
      };
      
      setUserData(baseUserData);
      refreshDirectory();

      // Step 3: Trigger active tab reload using the confirmed User ID (not just search email)
      const identifier = freshUser.id || freshUser.userPrincipalName || email;
      loadModule(identifier, 'mail', baseUserData);
      loadModule(identifier, 'files', baseUserData);
      loadModule(identifier, 'teams', baseUserData);
      loadModule(identifier, 'permissions', baseUserData);

      if (!cachedData) {
        toast.success("Profile loaded from Microsoft");
      }
    } catch (err: any) {
      console.error("Search error:", err);
      setError(err.message || "Failed to fetch user data.");
      toast.error("User not found in Microsoft Directory");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    if (userData) handleSearch(userData.user.mail);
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
      toast.error("Local sync failed. Is the sync server running on port 3001?", { id: syncToast });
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

  return (
    <div className="bg-background flex flex-col font-sans">
      <header className="border-b border-border bg-background sticky top-0 z-40">
        <div className="max-w-6xl mx-auto w-full px-4 lg:px-8 py-6 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Enterprise Intelligence</div>
            <h1 className="text-[20px] font-medium text-foreground tracking-tight">
              {userData ? (
                <span>{userData.user.displayName}'s Profile</span>
              ) : (
                "Directory Console"
              )}
            </h1>
            <p className="text-[13px] text-muted-foreground">
              Management Hub • {activeTab}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {userData && (
              <>
                <Button variant="outline" size="sm" onClick={handleManualSync} disabled={isLoading} className="h-9 px-4 text-[13px] font-medium rounded-full border-zinc-200 dark:border-zinc-800">
                  <Shield className="h-3 w-3 mr-2" /> Cache Hub
                </Button>
                <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading} className="h-9 px-4 text-[13px] font-medium rounded-full border-zinc-200 dark:border-zinc-800">
                  <RefreshCw className={`h-3 w-3 mr-2 ${isLoading ? "animate-spin" : ""}`} /> Refresh
                </Button>
                <div className="hidden sm:block">
                  <AuditLogDialog />
                </div>
              </>
            )}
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
              <div className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">Directory</div>
              <SearchBar onSearch={handleSearch} isLoading={isLoading} />
            </div>

            <div className="rounded-xl border border-border overflow-hidden bg-background">
              <UsersTable 
                users={directoryUsers} 
                onViewDetails={handleSearch} 
                isLoading={isUsersLoading} 
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
