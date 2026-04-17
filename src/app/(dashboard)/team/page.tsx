import { 
  FileDown, 
  RefreshCcw, 
  Mail,
  Users 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getTeamMembers, getPendingInvitations, migrateLegacyUsers, revokeInvitation } from "@/app/actions";
import InviteUserModal from "./InviteUserModal";
import TeamMemberTable from "./TeamMemberTable";

export default async function TeamPage() {
  const users = await getTeamMembers();
  const pendingInvitations = await getPendingInvitations();
  const hasLegacyUsers = users.some((u: any) => !u.roleId);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
            Workspace Directory
          </h2>
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mt-4 flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-primary" />
            Global Member Registry • Management of System-Wide Access
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {hasLegacyUsers && (
            <form action={migrateLegacyUsers}>
              <button 
                type="submit"
                className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-tight text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/20 transition-all flex items-center gap-2 shadow-sm"
              >
                <RefreshCcw className="w-3.5 h-3.5" />
                Sync Legacy Data
              </button>
            </form>
          )}
          <button className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-tight text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all flex items-center gap-2 shadow-sm">
            <FileDown className="w-3.5 h-3.5" />
            Export List
          </button>
          <InviteUserModal />
        </div>
      </div>

      {/* Main Member Table */}
      <TeamMemberTable users={users} />

      {/* Pending Invitations Section */}
      {pendingInvitations.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-zinc-400" />
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-900 dark:text-white">Pending Invitations</h3>
            <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold tabular-nums">
              {pendingInvitations.length}
            </span>
          </div>
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-400 uppercase text-[10px] font-bold tracking-widest border-b border-zinc-100 dark:border-zinc-800">
                <tr>
                  <th className="px-6 py-4">Email Address</th>
                  <th className="px-6 py-4">Assigned Role</th>
                  <th className="px-6 py-4">Expires In</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {pendingInvitations.map((invite: any) => (
                  <tr key={invite.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all group">
                    <td className="px-6 py-5 text-xs font-bold text-zinc-600 dark:text-zinc-300 tabular-nums lowercase">{invite.email}</td>
                    <td className="px-6 py-5">
                      <span className="px-2.5 py-1 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-bold uppercase text-zinc-500 border border-zinc-200 dark:border-zinc-700">
                        {invite.role?.name || 'MEMBER'}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-[10px] font-bold text-zinc-400 uppercase tabular-nums">
                      {new Date(invite.expiresAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "w-2 h-2 rounded-full",
                          invite.status === 'Revoked' ? "bg-zinc-400" : "bg-blue-400 animate-pulse"
                        )} />
                        <span className={cn(
                          "text-[10px] font-bold uppercase tracking-tight",
                          invite.status === 'Revoked' ? "text-zinc-500" : "text-blue-500"
                        )}>
                          {invite.status === 'Revoked' ? 'Access Revoked' : 'Email Sent'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      {invite.status !== 'Revoked' && (
                        <form action={revokeInvitation.bind(null, invite.id)}>
                          <button 
                            type="submit"
                            className="text-[10px] font-bold uppercase text-rose-500 hover:text-rose-600 transition-colors"
                          >
                            Revoke Invite
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
