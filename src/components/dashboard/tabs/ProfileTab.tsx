import { GraphUser } from "@/types/user";
import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";

interface Props {
  user: GraphUser;
}

const InfoRow = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <div className="flex justify-between py-3 border-b border-border last:border-0">
    <span className="text-muted-foreground text-sm">{label}</span>
    <span className="text-sm font-medium text-card-foreground text-right max-w-[60%]">{value || "N/A"}</span>
  </div>
);

const ProfileTab = ({ user }: Props) => {
  const safeFormat = (dateStr: string | undefined | null, formatStr: string) => {
    if (!dateStr) return "N/A";
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return "N/A";
      return format(date, formatStr);
    } catch (e) {
      return "N/A";
    }
  };

  return (
    <Card className="border-border shadow-sm">
      <CardContent className="space-y-0 pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-0">
          <div>
            <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-2 mt-0">Basic Details</h3>
            <InfoRow label="Display Name" value={user.displayName} />
            <InfoRow label="User ID" value={user.id} />
            <InfoRow label="Email / UPN" value={user.userPrincipalName} />
            <InfoRow label="Mail Nickname" value={user.mailNickname} />
            <InfoRow label="Manager" value={user.manager?.displayName} />
            <InfoRow label="Created Date" value={safeFormat(user.createdDateTime, "MMM dd, yyyy")} />
            <InfoRow label="Last Sign-in" value={safeFormat(user.lastSignInDateTime, "MMM dd, yyyy 'at' h:mm a")} />
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-2 mt-6 md:mt-0">Contact & Location</h3>
            <InfoRow label="Department" value={user.department} />
            <InfoRow label="Mobile Number" value={user.mobilePhone} />
            <InfoRow label="Street Address" value={user.streetAddress} />
            <InfoRow label="City" value={user.city} />
            <InfoRow label="ZIP / Postal Code" value={user.postalCode} />
            <InfoRow label="Office Location" value={user.officeLocation} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileTab;
