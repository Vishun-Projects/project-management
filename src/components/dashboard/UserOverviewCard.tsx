import { useState, useEffect } from "react";
import { GraphUser } from "@/types/user";
import { Card, CardContent } from "@/components/ui/card";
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
    <Card className="border-border shadow-sm">
      <CardContent className="flex flex-col sm:flex-row items-center gap-6 p-6">
        <Avatar className="h-20 w-20 border-4 border-primary/20">
          <AvatarImage src={photoUrl || undefined} alt={user.displayName} className="object-cover" />
          <AvatarFallback className="bg-primary text-primary-foreground text-xl font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 text-center sm:text-left space-y-1">
          <div className="flex items-center gap-3 justify-center sm:justify-start">
            <h2 className="text-2xl font-bold text-card-foreground">{user.displayName}</h2>
            <Badge variant={user.accountEnabled ? "default" : "destructive"} className={user.accountEnabled ? "bg-success text-success-foreground" : ""}>
              {user.accountEnabled ? "Active" : "Disabled"}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm justify-center sm:justify-start mt-2">
            <span className="flex items-center gap-1"><Mail className="h-4 w-4" />{user.mail}</span>
            {user.jobTitle && <span className="flex items-center gap-1"><Briefcase className="h-4 w-4" />{user.jobTitle}</span>}
            {user.department && <span className="flex items-center gap-1"><Building2 className="h-4 w-4" />{user.department}</span>}
            {user.officeLocation && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{user.officeLocation}</span>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default UserOverviewCard;
