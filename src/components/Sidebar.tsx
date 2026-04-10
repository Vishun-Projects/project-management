"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  FolderKanban, 
  Settings, 
  LogOut, 
  Users, 
  BarChart, 
  Package, 
  HardHat,
  Search,
  LifeBuoy,
  ScrollText,
  User
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/actions";

const navigation = [
  { name: 'Overview', href: '/', icon: LayoutDashboard },
  { name: 'Workspaces', href: '/projects', icon: FolderKanban },
  { name: 'Kanban Board', href: '/kanban', icon: FolderKanban },
  { name: 'Team Directory', href: '/team', icon: Users },
  { name: 'Reports', href: '/reports', icon: BarChart },
];

const systemNavigation = [
  { name: 'Settings', href: '/settings', icon: Settings },
  { name: 'Support', href: '/support', icon: LifeBuoy },
  { name: 'System Logs', href: '/logs', icon: ScrollText },
];

export function Sidebar({ user }: { user: any }) {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col h-screen overflow-y-auto z-50">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-zinc-900 dark:bg-white rounded-lg flex items-center justify-center">
            <span className="text-white dark:text-zinc-900 font-bold text-xl leading-none tracking-tighter">P</span>
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-white">Jira-Lite</span>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-8">
        <div>
          <div className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Operations
          </div>
          <ul className="space-y-1">
             {navigation.map((item) => {
               const isActive = pathname === item.href;
               return (
                 <li key={item.name}>
                   <Link 
                     href={item.href}
                     className={cn(
                       "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                       isActive 
                         ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white" 
                         : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-white"
                     )}
                   >
                     <item.icon className="w-4 h-4" />
                     {item.name}
                   </Link>
                 </li>
               );
             })}
          </ul>
        </div>

        <div>
          <div className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            System
          </div>
          <ul className="space-y-1">
             {systemNavigation.map((item) => {
               const isActive = pathname === item.href;
               return (
                 <li key={item.name}>
                   <Link 
                     href={item.href}
                     className={cn(
                       "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                       isActive 
                         ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white" 
                         : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-white"
                     )}
                   >
                     <item.icon className="w-4 h-4" />
                     {item.name}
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
          <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center overflow-hidden">
             {user?.profile?.img_url ? (
               <img src={user.profile.img_url} alt="" className="w-full h-full object-cover" />
             ) : (
               <User className="w-4 h-4 text-zinc-500" />
             )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {user?.profile?.name || user?.email || 'User'}
            </p>
            <p className="text-[10px] text-zinc-500 truncate uppercase tracking-tight">
              {user?.profile?.role || 'Guest'}
            </p>
          </div>
        </div>

        <button 
          onClick={() => signOut()}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-red-600 dark:hover:text-red-400 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          End Session
        </button>
      </div>
    </aside>
  );
}
