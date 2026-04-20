"use client";

import { useState, useEffect } from "react";
import { GraphUser } from "@/types/user";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Briefcase, Building2, Mail } from "lucide-react";
import { fetchGraphImage } from "@/services/microsoft-graph";

interface Props {
  user: GraphUser;
}

const UserOverviewCard = ({ user }: Props) => {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (user.userPrincipalName || user.id) {
      const identifier = user.userPrincipalName || user.id;
      const url = `/users/${identifier}/photo/$value`;
      fetchGraphImage(url)
        .then(url => { if (active) setPhotoUrl(url); })
        .catch(() => { if (active) setPhotoUrl(null); });
    }
    return () => { active = false; };
  }, [user.id, user.userPrincipalName]);

  const initials = (user.displayName || "User")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

  return (
    <div className="flex flex-col sm:flex-row items-start gap-8 animate-in fade-in duration-700">
      <Avatar className="h-24 w-24 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm">
        <AvatarImage src={photoUrl || undefined} alt={user.displayName} className="object-cover" />
        <AvatarFallback className="bg-muted text-muted-foreground text-xl font-medium">
          {initials}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 space-y-4">
        <div className="space-y-1">
          <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Member Profile</div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[20px] font-medium text-foreground tracking-tight">{user.displayName}</h2>
            <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-muted text-muted-foreground border-none font-medium uppercase tracking-tight">
              {user.accountEnabled ? "Active Account" : "Access Restricted"}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {[
            { icon: Mail, label: user.mail || user.userPrincipalName, title: "Email Address" },
            { icon: Briefcase, label: user.jobTitle || "No Title", title: "Role" },
            { icon: Building2, label: user.department || "Organization", title: "Department" },
            { icon: MapPin, label: user.officeLocation || "Remote", title: "Location" }
          ].map((item, i) => (
            <div key={i} className="p-4 bg-muted/30 rounded-lg space-y-1.5">
              <div className="flex items-center gap-2">
                <item.icon className="h-3 w-3 text-muted-foreground/60" />
                <span className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground/50">{item.title}</span>
              </div>
              <p className="text-[12px] font-medium text-foreground truncate">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UserOverviewCard;
