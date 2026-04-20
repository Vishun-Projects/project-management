"use client";

import React, { memo } from "react";
import { 
  LayoutDashboard, 
  FolderKanban, 
  Settings, 
  LogOut, 
  Users, 
  BarChart, 
  Package, 
  LifeBuoy, 
  ScrollText, 
  User as UserIcon, 
  ShieldAlert, 
  Zap, 
  Rocket,
  List,
  GraduationCap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/actions";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { projectsFetcher, tasksFetcher } from "@/lib/fetchers";

const navigation = [
  { name: 'Overview', href: '/', icon: LayoutDashboard },
  { name: 'Projects', href: '/projects', icon: FolderKanban },
  { name: 'Team Directory', href: '/team', icon: Users },
  { name: 'Enterprise', href: '/enterprise', icon: Package },
  { name: 'Engineering Library', href: '/mastery', icon: GraduationCap },
];

const systemNavigation = [
  { name: 'Settings', href: '/settings', icon: Settings },
  { name: 'Role Management', href: '/settings/roles', icon: ShieldAlert },
  { name: 'Support', href: '/support', icon: LifeBuoy },
  { name: 'Logs', href: '/logs', icon: ScrollText },
];

function SidebarComponent({ user, className }: { user: any, className?: string }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const settings = (user?.profile?.settings as Record<string, any>) ?? {};
  const isCollapsed = settings.sidebarCollapsed ?? false;

  const handlePrefetch = (href: string) => {
    if (href === '/projects') {
      queryClient.prefetchQuery({
        queryKey: ["projects"],
        queryFn: projectsFetcher,
        staleTime: 60000,
      });
    } else if (href === '/kanban') {
      queryClient.prefetchQuery({
        queryKey: ["tasks", undefined],
        queryFn: () => tasksFetcher(),
        staleTime: 60000,
      });
    }
  };

  const isProjectRoute = pathname.startsWith('/projects/') && pathname.split('/').length > 2;
  const projectId = isProjectRoute ? pathname.split('/')[2] : null;
  const projectBaseUrl = `/projects/${projectId}`;

  const projectNavigation = isProjectRoute ? [
    { name: 'Overview', href: projectBaseUrl, icon: LayoutDashboard },
    { name: 'Board', href: `${projectBaseUrl}/board`, icon: FolderKanban },
    { name: 'Backlog', href: `${projectBaseUrl}/backlog`, icon: List },
    { name: 'Sprints', href: `${projectBaseUrl}/sprints`, icon: Zap },
    { name: 'Bugs', href: `${projectBaseUrl}/bugs`, icon: ShieldAlert },
    { name: 'Releases', href: `${projectBaseUrl}/releases`, icon: Rocket },
    { name: 'Reports', href: `${projectBaseUrl}/reports`, icon: BarChart },
    { name: 'Team', href: `${projectBaseUrl}/team`, icon: Users },
  ] : [];

  return (
    <aside className={cn(
      "left-0 top-0 h-full border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col h-screen overflow-y-auto z-50 transition-all duration-300",
      isCollapsed ? "w-20" : "w-64",
      "fixed", // Default to fixed for desktop
      className
    )}>
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-zinc-900 dark:bg-white rounded-lg flex items-center justify-center shrink-0">
            <span className="text-white dark:text-zinc-900 font-bold text-xl leading-none tracking-tighter">P</span>
          </div>
          {!isCollapsed && <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-white">Jira-Lite</span>}
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-8">
        {/* Project Workspace Section (Conditional) - Hidden as requested when redundant with tabs */}
        {isProjectRoute && false && (
          <div>
            <div className={cn(
              "px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500",
              isCollapsed && "sr-only"
            )}>
              Project Workspace
            </div>
            <ul className="space-y-1">
               {projectNavigation.map((item) => {
                 const isActive = pathname === item.href || (item.name === 'Overview' && pathname === projectBaseUrl);
                 return (
                   <li key={item.name}>
                     <Link 
                       href={item.href}
                       className={cn(
                         "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                         isActive 
                           ? "bg-primary/10 text-primary" 
                           : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-white"
                       )}
                     >
                       <item.icon className="w-4 h-4 shrink-0" />
                       {!isCollapsed && <span>{item.name}</span>}
                     </Link>
                   </li>
                 );
               })}
            </ul>
          </div>
        )}

        <div>
          <div className={cn(
            "px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500",
            isCollapsed && "sr-only"
          )}>
            Global Operations
          </div>
          <ul className="space-y-1">
             {navigation.map((item) => {
               const isActive = pathname === item.href;
               
               // Restricted Access Check for Enterprise & Mastery
               if ((item.href === '/enterprise' || item.href === '/mastery') && user?.email !== 'vishunvishwakarma90211@gmail.com') {
                 return null;
               }

               return (
                 <li key={item.name}>
                   <Link 
                     href={item.href}
                     onMouseEnter={() => handlePrefetch(item.href)}
                     className={cn(
                       "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                       isActive 
                         ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white" 
                         : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-white"
                     )}
                   >
                     <item.icon className="w-4 h-4 shrink-0" />
                     {!isCollapsed && <span>{item.name}</span>}
                   </Link>
                 </li>
               );
             })}
          </ul>
        </div>

        <div>
           {!isCollapsed && (
             <div className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
               System
             </div>
           )}
          <ul className="space-y-1">
             {systemNavigation.map((item) => {
               const isActive = pathname === item.href;
               return (
                 <li key={item.name}>
                   <Link 
                     href={item.href}
                     onMouseEnter={() => handlePrefetch(item.href)}
                     className={cn(
                       "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                       isActive 
                         ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white" 
                         : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-white"
                     )}
                   >
                     <item.icon className="w-4 h-4" />
                     {!isCollapsed && <span>{item.name}</span>}
                   </Link>
                 </li>
               );
             })}
          </ul>
        </div>
      </nav>

      {/* User Information & Logout */}
      <div className="mt-auto p-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center gap-3 px-3">
          <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center overflow-hidden shrink-0">
             {user?.profile?.imgUrl ? (
               <img src={user.profile.imgUrl} alt="" className="w-full h-full object-cover" />
             ) : (
               <UserIcon className="w-4 h-4 text-zinc-500" />
             )}
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {user?.profile?.name || user?.email || 'User'}
              </p>
              <p className="text-[10px] text-zinc-500 truncate uppercase tracking-tight">
                {user?.profile?.role?.name || 'Guest'}
              </p>
            </div>
          )}
        </div>

        <button 
          onClick={() => signOut()}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-red-600 dark:hover:text-red-400 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>End Session</span>}
        </button>
      </div>
    </aside>
  );
}

export const Sidebar = memo(SidebarComponent);
