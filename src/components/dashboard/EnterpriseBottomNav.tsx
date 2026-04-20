import React from "react";
import { User, Mail, Calendar, Users, FolderOpen, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  activeTab: string;
  onTabChange: (tab: string) => void;
  loadingModules: Record<string, boolean>;
}

const EnterpriseBottomNav = ({ activeTab, onTabChange, loadingModules }: Props) => {
  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "mail", label: "Mail", icon: Mail },
    { id: "calendar", label: "Events", icon: Calendar },
    { id: "teams", label: "Teams", icon: Users },
    { id: "files", label: "Files", icon: FolderOpen },
    { id: "permissions", label: "Security", icon: Shield },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-background/95 backdrop-blur-lg border-t border-border shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-around px-2 h-16 max-w-lg mx-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const isLoading = loadingModules[tab.id];
          
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 min-w-[60px] relative transition-all duration-300",
                isActive ? "text-primary scale-110" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className={cn(
                "p-1.5 rounded-xl transition-all duration-300",
                isActive && "bg-primary/10 shadow-inner"
              )}>
                <tab.icon className={cn("h-5 w-5", isLoading && "animate-pulse")} />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-tighter">
                {tab.label}
              </span>
              
              {isActive && (
                <div className="absolute -top-1 w-1 h-1 bg-primary rounded-full shadow-[0_0_8px_rgba(var(--primary),0.8)]" />
              )}
              
              {isLoading && (
                <div className="absolute top-1 right-3 flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
                </div>
              )}
            </button>
          );
        })}
      </div>
      {/* Mobile Notch Spacer */}
      <div className="h-[env(safe-area-inset-bottom)] bg-background/95" />
    </div>
  );
};

export default EnterpriseBottomNav;
