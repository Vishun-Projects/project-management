import { GroupMembership } from "@/types/user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Users, Key } from "lucide-react";

interface Props {
  memberships: GroupMembership[];
}

const PermissionsTab = ({ memberships }: Props) => {
  const roles = memberships.filter((m) => m["@odata.type"] === "#microsoft.graph.directoryRole");
  const groups = memberships.filter((m) => m["@odata.type"] !== "#microsoft.graph.directoryRole");

  return (
    <div className="space-y-4">
      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Key className="h-5 w-5 text-warning" /> Assigned Roles
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {roles.length > 0 ? roles.map((r) => (
            <Badge key={r.id} variant="default">{r.displayName}</Badge>
          )) : <p className="text-sm text-muted-foreground">No directory roles assigned</p>}
        </CardContent>
      </Card>
      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" /> Group Memberships
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {groups.map((g) => (
            <div key={g.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-card-foreground">{g.displayName}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default PermissionsTab;
