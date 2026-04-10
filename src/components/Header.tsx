"use client";

import { usePathname } from "next/navigation";
import { Search, Bell, Settings, ChevronRight, Moon, Sun, User } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";

export function Header({ user }: { user?: any }) {
  const pathname = usePathname();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const paths = pathname.split('/').filter(Boolean);
  const breadcrumbs = paths.length === 0 ? ['Overview'] : paths.map(p => p.charAt(0).toUpperCase() + p.slice(1));

  return (
    <header className="sticky top-0 z-40 w-full bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center px-6 h-16 transition-all">
       {/* Dynamic Breadcrumbs */}
       <div className="flex items-center text-sm font-medium text-zinc-500">
          <span className="text-zinc-900 dark:text-white mr-2">Precision</span>
          <ChevronRight className="w-4 h-4 mx-1" />
          {breadcrumbs.map((crumb, index) => (
             <React.Fragment key={index}>
               <span className={index === breadcrumbs.length - 1 ? "text-zinc-900 dark:text-white" : ""}>
                 {crumb}
               </span>
               {index < breadcrumbs.length - 1 && <ChevronRight className="w-4 h-4 mx-1" />}
             </React.Fragment>
          ))}
       </div>

       {/* Toolbar */}
       <div className="flex items-center gap-4">
          <div className="relative group hidden md:block">
            <Search className="absolute left-3 top-1/2 -tranzinc-y-1/2 w-4 h-4 text-zinc-400 group-focus-within:text-zinc-900 dark:group-focus-within:text-white transition-colors" />
            <input 
              type="text" 
              placeholder="Search..." 
              className="w-64 pl-9 pr-4 py-1.5 bg-zinc-100 dark:bg-zinc-900 border border-transparent rounded-md text-sm focus:border-zinc-300 dark:focus:border-zinc-700 focus:bg-white dark:focus:bg-zinc-950 transition-all outline-none text-zinc-900 dark:text-white placeholder:text-zinc-500"
            />
          </div>
          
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
