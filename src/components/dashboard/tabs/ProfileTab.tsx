import { useState, useEffect } from "react";
import { GraphUser } from "@/types/user";
import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { parseLdapDate } from "@/lib/ldap-utils";
import { fetchGraphImage } from "@/services/microsoft-graph";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface Props {
  user: GraphUser | any;
}

const InfoRow = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <div className="flex justify-between py-3 border-b border-border/40 last:border-0 hover:bg-muted/5 px-2 rounded-lg transition-colors">
    <span className="text-muted-foreground text-[12px] font-medium tracking-tight">{label}</span>
    <span className="text-[12px] font-bold text-foreground text-right max-w-[60%] truncate">{value || "N/A"}</span>
  </div>
);

const ProfileTab = ({ user }: Props) => {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const isLdap = !!user.dn || !!user.distinguishedName;

  useEffect(() => {
    let active = true;
    const identifier = user.userPrincipalName || user.mail || user.id;
    if (identifier) {
      fetchGraphImage(`/users/${identifier}/photo/$value`)
        .then(url => { if (active) setPhotoUrl(url); })
        .catch(() => { if (active) setPhotoUrl(null); });
    }
    return () => { active = false; };
  }, [user.id, user.userPrincipalName, user.mail]);

  const initials = (user.displayName || "U")
    .split(" ")
    .map((n: any) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const safeFormat = (dateStr: string | undefined | null, formatStr: string) => {
    if (!dateStr) return "N/A";
    try {
      const normalizedDate = (dateStr.length > 10 && !dateStr.includes("-")) 
        ? parseLdapDate(dateStr) 
        : dateStr;
        
      const date = new Date(normalizedDate);
      if (isNaN(date.getTime())) return "N/A";
      return format(date, formatStr);
    } catch (e) {
      return "N/A";
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex items-center gap-6 p-1">
        <Avatar className="h-16 w-16 rounded-2xl border-2 border-border shadow-md">
          <AvatarImage src={photoUrl || undefined} className="object-cover" />
          <AvatarFallback className="bg-primary/10 text-primary font-black text-xl">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-xl font-black tracking-tight text-foreground">{user.displayName}</h2>
          <p className="text-xs font-medium text-muted-foreground">{user.jobTitle || "Member Overview"}</p>
        </div>
      </div>

      <Card className="border-border/60 shadow-xl bg-card/40 backdrop-blur-xl overflow-hidden rounded-3xl">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-0">
            <div>
              <h3 className="text-[10px] font-black uppercase text-primary/70 tracking-[0.25em] mb-4 mt-0 opacity-80">Identity Architecture</h3>
              <InfoRow label="Display Identity" value={user.displayName} />
              <InfoRow label="Access Key (UPN/ID)" value={user.userPrincipalName || user.sAMAccountName} />
              <InfoRow label="Registry Alias" value={user.mailNickname || user.givenName} />
              <InfoRow label="Reporting Line" value={user.manager?.displayName || user.manager} />
              <InfoRow label="Node Creation Date" value={safeFormat(user.wpJoinDate || user.createdDateTime, "MMMM dd, yyyy")} />
              {!isLdap && <InfoRow label="System Authentication" value={safeFormat(user.lastSignInDateTime, "MMM dd, yyyy 'at' h:mm a")} />}
            </div>
            <div>
              <h3 className="text-[10px] font-black uppercase text-primary/70 tracking-[0.25em] mb-4 mt-8 md:mt-0 opacity-80">Demographics & Nexus</h3>
              <InfoRow label="Personal Uplink" value={user.wppersonalemail || "N/A"} />
              <InfoRow label="Origin Date" value={safeFormat(user.wpBirthDate, "MMMM dd, yyyy")} />
              <InfoRow label="Gender Marker" value={user.wpGender === "1" || user.wpGender?.includes("1") ? "Male" : user.wpGender === "2" || user.wpGender?.includes("2") ? "Female" : "N/A"} />
              <InfoRow label="Communication Node" value={user.mobilePhone || user.mobile} />
              <InfoRow label="Deployment Base" value={user.officeLocation || user.physicalDeliveryOfficeName} />
              <InfoRow label="Street Vector" value={user.streetAddress} />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileTab;
