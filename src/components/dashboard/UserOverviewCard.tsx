"use client";

import { useState, useEffect } from "react";
import { GraphUser } from "@/types/user";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Briefcase, Building2, Mail } from "lucide-react";
import { fetchGraphImage } from "@/services/microsoft-graph";
import { cn } from "@/lib/utils";

interface Props {
  user: GraphUser;
}

const UserOverviewCard = ({ user }: Props) => {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const identifier = user.userPrincipalName || user.mail || user.id;
    
    if (identifier) {
      const url = `/users/${identifier}/photo/$value`;
      fetchGraphImage(url)
        .then(url => { if (active) setPhotoUrl(url); })
        .catch(() => { if (active) setPhotoUrl(null); });
    }
    return () => { active = false; };
  }, [user.id, user.userPrincipalName, user.mail]);

  const initials = (user.displayName || "User")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

  return (
    <div className="relative group/card overflow-hidden rounded-3xl border border-border/50 bg-card/40 backdrop-blur-md p-6 sm:p-8 animate-in fade-in slide-in-from-bottom-4 duration-700 shadow-xl">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover/card:bg-primary/10 transition-colors" />
      
      <div className="flex flex-col md:flex-row items-center md:items-start gap-8 relative z-10">
        <div className="relative group/avatar">
          <Avatar className="h-28 w-28 rounded-2xl border-4 border-background shadow-2xl transition-transform duration-500 group-hover/avatar:scale-105">
            <AvatarImage src={photoUrl || undefined} alt={user.displayName} className="object-cover" />
            <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/5 text-primary text-2xl font-black">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-2 -right-2 h-8 w-8 rounded-xl bg-background border border-border shadow-lg flex items-center justify-center">
            <div className={cn("h-3 w-3 rounded-full animate-pulse", user.accountEnabled ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]")} />
          </div>
        </div>

        <div className="flex-1 space-y-6 text-center md:text-left w-full">
          <div className="space-y-1">
            <div className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground/60 mb-2">Member Intelligence Hub</div>
            <div className="flex flex-col md:flex-row items-center gap-4">
              <h2 className="text-[24px] sm:text-[28px] font-black text-foreground tracking-tight leading-none group-hover/card:text-primary transition-colors">
                {user.displayName}
              </h2>
              <Badge variant="outline" className={cn(
                "h-6 text-[10px] px-3 font-black uppercase tracking-widest rounded-full border-2",
                user.accountEnabled ? "border-emerald-500/20 text-emerald-500 bg-emerald-500/5" : "border-red-500/20 text-red-500 bg-red-500/5"
              )}>
                {user.accountEnabled ? "Access Active" : "Access Revoked"}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Mail, label: user.mail || user.userPrincipalName, title: "Identity" },
              { icon: Briefcase, label: user.jobTitle || "No Title", title: "Function" },
              { icon: Building2, label: user.department || "Organization", title: "Dept" },
              { icon: MapPin, label: user.officeLocation || "Remote", title: "Nexus" }
            ].map((item, i) => (
              <div key={i} className="group/item p-4 bg-muted/20 hover:bg-muted/40 border border-border/40 rounded-2xl space-y-2 transition-all duration-300">
                <div className="flex items-center gap-2">
                  <item.icon className="h-3.5 w-3.5 text-primary/60 group-hover/item:text-primary transition-colors" />
                  <span className="text-[8px] font-black uppercase tracking-[0.2em] text-muted-foreground/50">{item.title}</span>
                </div>
                <p className="text-[13px] font-bold text-foreground/90 truncate">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserOverviewCard;
