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
    <div className="relative group/card overflow-hidden rounded-2xl border border-border/40 bg-muted/5 backdrop-blur-sm px-6 py-3 transition-all duration-300 hover:bg-muted/10">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar className="h-10 w-10 rounded-xl border border-border/50 shadow-sm">
              <AvatarImage src={photoUrl || undefined} alt={user.displayName} className="object-cover" />
              <AvatarFallback className="bg-primary/5 text-primary text-xs font-black">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className={cn(
              "absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-background shadow-sm",
              user.accountEnabled ? "bg-emerald-500" : "bg-red-500"
            )} />
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
            <span className="text-[15px] font-bold text-foreground tracking-tight">{user.displayName}</span>
            <span className="hidden sm:block text-muted-foreground/30 font-thin">|</span>
            <span className="text-[11px] font-bold text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-md border border-border/40 uppercase tracking-wider">
              {user.jobTitle || "Active Member"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Mail className="h-3 w-3 text-primary/40" />
            <span className="text-[12px] font-medium text-muted-foreground/80">{user.mail || user.userPrincipalName}</span>
          </div>
          
          <div className="hidden lg:flex items-center gap-2 border-l border-border/50 pl-6">
            <MapPin className="h-3 w-3 text-primary/40" />
            <span className="text-[12px] font-medium text-muted-foreground/80">{user.officeLocation || "Remote"}</span>
          </div>

          <Badge variant="outline" className={cn(
            "h-5 text-[9px] px-2 font-black uppercase tracking-tighter rounded-md border-border/60",
            user.accountEnabled ? "text-emerald-500" : "text-red-500"
          )}>
            {user.accountEnabled ? "Active" : "Revoked"}
          </Badge>
        </div>
      </div>
    </div>
  );
};

export default UserOverviewCard;
