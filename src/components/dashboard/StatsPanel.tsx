import { Card, CardContent } from "@/components/ui/card";
import { Mail, Calendar, Users, FolderOpen } from "lucide-react";
import { UserData } from "@/types/user";

interface Props {
  data: UserData;
}

const stats = [
  { key: "emails", label: "Emails", icon: Mail, color: "text-primary" },
  { key: "meetings", label: "Meetings", icon: Calendar, color: "text-warning" },
  { key: "teams", label: "Teams", icon: Users, color: "text-success" },
  { key: "files", label: "Files", icon: FolderOpen, color: "text-info" },
] as const;

const StatsPanel = ({ data }: Props) => {
  const values = {
    emails: data.totalEmails || 0,
    meetings: data.events?.length || 0,
    teams: data.teams?.length || 0,
    files: data.files?.length || 0,
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
      {stats.map(({ key, label, icon: Icon, color }) => (
        <Card key={key} className="border-border shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className={`p-2.5 rounded-lg bg-muted ${color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-card-foreground">{values[key].toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default StatsPanel;
