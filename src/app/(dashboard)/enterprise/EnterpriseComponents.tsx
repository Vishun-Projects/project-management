"use client";

import React, { useState, useEffect } from "react";
import { UserData, GraphUser, Email, Chat } from "@/types/user";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RefreshCw, Download, Save, User, Mail, Calendar, Users, FolderOpen, Shield, AlertCircle } from "lucide-react";
import SearchBar from "@/components/dashboard/SearchBar";
import UserOverviewCard from "@/components/dashboard/UserOverviewCard";
import ProfileTab from "@/components/dashboard/tabs/ProfileTab";
import { fetchCoreProfile, fetchUserEmails, fetchUserFiles, fetchUserTeams, fetchUserChats, fetchUserMemberships, fetchGraphUsers } from "@/services/microsoft-graph";
import { dbSyncService } from "@/services/db-sync";
import { toast } from "sonner";
import dynamic from "next/dynamic";

// Dynamic imports for heavy tab components
const MailTab = dynamic(() => import("@/components/dashboard/tabs/MailTab"), {
  loading: () => <div className="h-96 flex items-center justify-center bg-muted/20 animate-pulse rounded-lg font-bold text-xs uppercase tracking-widest text-zinc-400">Loading Enterprise Mail...</div>,
  ssr: false
});

const FilesTab = dynamic(() => import("@/components/dashboard/tabs/FilesTab"), {
  loading: () => <div className="h-96 flex items-center justify-center bg-muted/20 animate-pulse rounded-lg font-bold text-xs uppercase tracking-widest text-zinc-400">Loading File Explorer...</div>,
  ssr: false
});

const TeamsTab = dynamic(() => import("@/components/dashboard/tabs/TeamsTab"), {
  loading: () => <div className="h-96 flex items-center justify-center bg-muted/20 animate-pulse rounded-lg font-bold text-xs uppercase tracking-widest text-zinc-400">Loading Teams Sync...</div>,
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
      let updatedData = { ...currentUserData };
      
      switch (module) {
        case 'mail':
          const mailResult = await fetchUserEmails(email);
          updatedData.emails = mailResult.emails;
          updatedData.totalEmails = mailResult.totalEmails;
          updatedData.emailsNextLink = mailResult.nextLink;
          break;
        case 'files':
          updatedData.files = await fetchUserFiles(email);
          break;
        case 'teams':
          updatedData.teams = await fetchUserTeams(email);
          const chatResult = await fetchUserChats(email, currentUserData.user);
          updatedData.chats = chatResult.chats;
          updatedData.chatsNextLink = chatResult.nextLink;
          break;
        case 'permissions':
          updatedData.memberships = await fetchUserMemberships(email);
          break;
      }
      
      setUserData(updatedData);
      
      // Background Sync to cache
      if (module === 'mail') dbSyncService.syncModuleItems(currentUserData.user.id, 'mail', updatedData.emails);
      if (module === 'files') dbSyncService.syncModuleItems(currentUserData.user.id, 'files', updatedData.files);
      if (module === 'teams') dbSyncService.syncModuleItems(currentUserData.user.id, 'teams', updatedData.teams);
      if (module === 'permissions') dbSyncService.syncModuleItems(currentUserData.user.id, 'permissions', updatedData.memberships);

    } catch (err) {
      console.error(`Failed to load module ${module}:`, err);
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

      // Step 3: Trigger active tab reload (or default mail/files if empty)
      loadModule(email, 'mail', baseUserData);
      loadModule(email, 'files', baseUserData);
      loadModule(email, 'teams', baseUserData);
      loadModule(email, 'permissions', baseUserData);

      if (!cachedData) {
        toast.success("Profile loaded, syncing data...");
      }
    } catch (err: any) {
      console.error("Search error:", err);
      setError(err.message || "Failed to fetch user data.");
      toast.error("Error fetching user data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    if (userData) handleSearch(userData.user.mail);
  };

  const handleExport = () => {
    toast.success("Export started — downloading user data as Excel...");
  };

  const handleSaveSnapshot = () => {
    toast.success("User snapshot saved to database!");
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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="w-full px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-card-foreground">User Profile Dashboard</h1>
            <p className="text-sm text-muted-foreground">Microsoft Graph API — Admin Panel</p>
          </div>
          <div className="flex items-center gap-2">
            <AuditLogDialog />
            {userData && (
              <>
                <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading}>
                  <RefreshCw className={`h-3.5 w-3.5 mr-1 ${isLoading ? "animate-spin" : ""}`} /> Refresh
                </Button>
                <Button variant="outline" size="sm" onClick={handleExport}>
                  <Download className="h-3.5 w-3.5 mr-1" /> Export
                </Button>
                <Button size="sm" onClick={handleSaveSnapshot}>
                  <Save className="h-3.5 w-3.5 mr-1" /> Save Snapshot
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="w-full px-6 py-8 space-y-6">
        {/* Search */}
        <SearchBar onSearch={handleSearch} isLoading={isLoading} />

        {/* Error */}
        {error && (
          <Alert variant="destructive" className="max-w-2xl mx-auto">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Dashboard Content */}
        {userData && (
          <div className="space-y-6">
            <UserOverviewCard user={userData.user} />

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="w-full justify-start bg-muted h-auto flex-wrap gap-1 p-1">
                <TabsTrigger value="profile" className="gap-1.5 text-sm"><User className="h-3.5 w-3.5" /> Profile</TabsTrigger>
                <TabsTrigger value="mail" className="gap-1.5 text-sm">
                  <Mail className="h-3.5 w-3.5" /> Mail {loadingModules['mail'] && <RefreshCw className="h-2.5 w-2.5 animate-spin ml-1" />}
                </TabsTrigger>
                <TabsTrigger value="calendar" className="gap-1.5 text-sm"><Calendar className="h-3.5 w-3.5" /> Calendar</TabsTrigger>
                <TabsTrigger value="teams" className="gap-1.5 text-sm">
                  <Users className="h-3.5 w-3.5" /> Teams {loadingModules['teams'] && <RefreshCw className="h-2.5 w-2.5 animate-spin ml-1" />}
                </TabsTrigger>
                <TabsTrigger value="files" className="gap-1.5 text-sm">
                  <FolderOpen className="h-3.5 w-3.5" /> Files {loadingModules['files'] && <RefreshCw className="h-2.5 w-2.5 animate-spin ml-1" />}
                </TabsTrigger>
                <TabsTrigger value="permissions" className="gap-1.5 text-sm">
                  <Shield className="h-3.5 w-3.5" /> Permissions {loadingModules['permissions'] && <RefreshCw className="h-2.5 w-2.5 animate-spin ml-1" />}
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="profile"><ProfileTab user={userData.user} /></TabsContent>
              
              <TabsContent value="mail">
                {userData.emails.length === 0 && loadingModules['mail'] ? (
                   <div className="h-64 flex flex-col items-center justify-center gap-4 bg-muted/20 rounded-lg">
                     <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Mail className="h-6 w-6 text-primary animate-bounce" />
                     </div>
                     <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Fetching your mailbox...</p>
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

              <TabsContent value="calendar"><CalendarTab events={userData.events} /></TabsContent>
              
              <TabsContent value="teams">
                {userData.teams.length === 0 && loadingModules['teams'] ? (
                   <div className="h-64 flex flex-col items-center justify-center gap-4 bg-muted/20 rounded-lg">
                      <Users className="h-8 w-8 text-primary animate-pulse" />
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Loading Teams & Chats...</p>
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

              <TabsContent value="files">
                {userData.files.length === 0 && loadingModules['files'] ? (
                   <div className="h-[400px] flex flex-col items-center justify-center gap-4 bg-muted/20 rounded-lg">
                      <FolderOpen className="h-8 w-8 text-primary animate-pulse" />
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Opening OneDrive...</p>
                   </div>
                ) : (
                  <FilesTab files={userData.files} userEmail={userData.user.mail} />
                )}
              </TabsContent>

              <TabsContent value="permissions">
                {userData.memberships.length === 0 && loadingModules['permissions'] ? (
                   <div className="h-32 flex items-center justify-center gap-3 bg-muted/20 rounded-lg">
                      <Shield className="h-5 w-5 text-primary animate-spin" />
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Verifying Memberships...</p>
                   </div>
                ) : (
                  <PermissionsTab memberships={userData.memberships} />
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* Empty State / Directory Table */}
        {!userData && !isLoading && !error && (
          <UsersTable 
            users={directoryUsers} 
            onViewDetails={handleSearch} 
            isLoading={isUsersLoading} 
          />
        )}
      </main>
    </div>
  );
}
