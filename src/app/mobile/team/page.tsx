import { getTeamMembers, getPendingInvitations } from "@/app/actions";
import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import { Mail, CheckCircle2, MoreHorizontal, UserPlus } from "lucide-react";
import Link from "next/link";

export const dynamic = 'force-dynamic';

export default async function MobileTeamPage() {
  const users = await getTeamMembers();
  const pendingInvitations = await getPendingInvitations();

  const getRoleBadgeVariant = (role: string) => {
    const roleLower = role.toLowerCase();
    if (roleLower.includes('super')) return 'danger';
    if (roleLower.includes('admin')) return 'info';
    if (roleLower.includes('dev')) return 'success';
    return 'warning';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-2">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
             Team
           </h2>
           <p className="text-xs text-zinc-500 mt-1">{users.length} Active Members</p>
        </div>
        <button className="h-10 w-10 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
           <UserPlus className="h-5 w-5" />
        </button>
      </div>

      {pendingInvitations.length > 0 && (
        <section>
          <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-2">
             <Mail className="h-3 w-3" />
             Pending Invites ({pendingInvitations.length})
          </h3>
          <div className="space-y-3">
             {pendingInvitations.map((invite: any) => (
                <MobileCard key={invite.id} className="flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900/50">
                   <div>
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 line-clamp-1">{invite.email}</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5 uppercase tracking-wide border border-zinc-200 dark:border-zinc-800 rounded px-1.5 py-0.5 inline-block">{invite.role?.name || 'Member'}</p>
                   </div>
                   <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-blue-400 animate-pulse border border-white dark:border-zinc-900"></div>
                      <span className="text-[9px] font-bold text-blue-500 uppercase tracking-wider hidden sm:inline-block">Sent</span>
                   </div>
                </MobileCard>
             ))}
          </div>
        </section>
      )}

      <section>
         <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Active Directory</h3>
         <div className="space-y-3 pb-24">
            {users.map((member: any) => (
               <Link href={`/team/${member.id}`} key={member.id} className="block">
                  <MobileCard className="flex items-center gap-4 group">
                     {/* Avatar */}
                     <div className="h-12 w-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 font-bold border border-zinc-200 dark:border-zinc-700 group-active:scale-95 transition-transform shrink-0">
                        {member.name?.charAt(0).toUpperCase() || member.email.charAt(0).toUpperCase()}
                     </div>

                     {/* Info */}
                     <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                           <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate pr-2">{member.name || member.email.split('@')[0]}</h4>
                           <div className="h-4 w-4 shrink-0 rounded-full bg-emerald-500/10 flex items-center justify-center">
                              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                           </div>
                        </div>
                        <div className="flex items-center justify-between mt-1.5">
                           <MobileBadge variant={getRoleBadgeVariant(member.role?.name || 'Member')}>
                              {member.role?.name || 'Member'}
                           </MobileBadge>
                           <MoreHorizontal className="h-4 w-4 text-zinc-300 dark:text-zinc-600" />
                        </div>
                     </div>
                  </MobileCard>
               </Link>
            ))}
         </div>
      </section>
    </div>
  );
}
