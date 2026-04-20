"use client";

import { usePathname } from "next/navigation";
import { Search, Bell, Settings, ChevronRight, Moon, Sun, User } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { SearchPalette } from "./SearchPalette";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { Cloud, CloudOff, RefreshCw, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "./Sidebar";
import { cn } from "@/lib/utils";

export function Header({ user }: { user?: any }) {
  const pathname = usePathname();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const isFetching = useIsFetching();
  const isMutating = useIsMutating();
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const paths = pathname.split('/').filter(Boolean);
  const breadcrumbs = paths.length === 0 ? ['Overview'] : paths.map(p => p.charAt(0).toUpperCase() + p.slice(1));

  return (
    <header className="sticky top-0 z-40 w-full bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center px-4 sm:px-6 h-16 transition-all">
       <SearchPalette open={searchOpen} setOpen={setSearchOpen} />
       
       {/* Mobile Menu & Breadcrumbs */}
       <div className="flex items-center gap-2 sm:gap-4 overflow-hidden">
          <Sheet>
            <SheetTrigger asChild>
              <button className="p-2 -ml-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors lg:hidden shrink-0">
                <Menu className="w-5 h-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64 border-none">
               <Sidebar user={user} className="relative w-full" />
            </SheetContent>
          </Sheet>

          <div className="flex items-center text-xs sm:text-sm font-medium text-zinc-500 truncate">
             <span className="text-zinc-900 dark:text-white mr-1 sm:mr-2 shrink-0">Precision</span>
             <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 mx-1 shrink-0" />
             <div className="flex items-center truncate">
               {breadcrumbs.map((crumb, index) => (
                  <React.Fragment key={index}>
                    <span className={cn("truncate", index === breadcrumbs.length - 1 ? "text-zinc-900 dark:text-white" : "")}>
                      {crumb}
                    </span>
                    {index < breadcrumbs.length - 1 && <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 mx-1 shrink-0" />}
                  </React.Fragment>
               ))}
             </div>
          </div>
       </div>

       {/* Toolbar */}
       <div className="flex items-center gap-4">
          <div 
            onClick={() => setSearchOpen(true)}
            className="relative group hidden md:flex items-center cursor-pointer"
          >
            <Search className="absolute left-3 w-4 h-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white transition-colors" />
            <div className="w-64 pl-9 pr-4 py-1.5 bg-zinc-100 dark:bg-zinc-900 border border-transparent rounded-md text-sm text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all flex items-center justify-between">
              <span>Search...</span>
              <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
                <span className="text-xs">⌘</span>K
              </kbd>
            </div>
          </div>
          
          {mounted && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 bg-zinc-100 dark:bg-zinc-900 rounded-md border border-transparent shadow-sm">
              {!isOnline ? (
                <div className="flex items-center text-rose-500" title="Offline">
                  <CloudOff className="w-4 h-4" />
                </div>
              ) : (isFetching > 0 || isMutating > 0) ? (
                <div className="flex items-center text-primary" title="Syncing data...">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                </div>
              ) : (
                <div className="flex items-center text-emerald-500" title="All data synced">
                  <Cloud className="w-4 h-4" />
                </div>
              )}
            </div>
          )}

          {mounted && (
            <button 
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="p-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          <button className="p-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors relative">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-zinc-900 dark:bg-white rounded-full border-2 border-white dark:border-zinc-950"></span>
          </button>
          
          <div className="w-px h-6 bg-zinc-200 dark:bg-zinc-800 mx-2"></div>

          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 overflow-hidden flex items-center justify-center">
                {user?.profile?.img_url ? (
                  <img 
                    src={user.profile.img_url} 
                    alt="User" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-zinc-500" />
                )}
            </div>
          </div>
       </div>
    </header>
  );
}
