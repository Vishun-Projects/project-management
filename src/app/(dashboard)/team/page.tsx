import { 
  FileDown, 
  Edit3, 
  MoreVertical, 
  Search
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getTeamMembers } from "@/app/actions";
import ProvisionUserModal from "./ProvisionUserModal";
import EditUserModal from "./EditUserModal";
import DeleteUserButton from "./DeleteUserButton";

export default async function TeamPage() {
  const users = await getTeamMembers();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white uppercase leading-none">
            System Access Management
          </h2>
          <p className="text-[10px] font-semibold uppercase tracking-normal text-primary mt-3 opacity-80 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse"></span>
            Configure user permissions, role hierarchies, and authentication status.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-4 py-2 rounded-lg text-[10px] font-semibold uppercase tracking-normal hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all flex items-center gap-2">
            <FileDown className="w-3.5 h-3.5" />
            Export Manifest
          </button>
          <ProvisionUserModal />
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 flex justify-between items-center">
          <div className="flex gap-6 items-center">
            <span className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400">Filter by Role:</span>
            <div className="flex gap-2">
              <RoleFilter label="ALL" active />
              <RoleFilter label="ADMIN" />
              <RoleFilter label="ENGINEER" />
              <RoleFilter label="VIEWER" />
            </div>
          </div>
          <div className="flex items-center gap-3 relative">
             <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-0" />
             <input 
               type="text" 
               placeholder="SEARCH USERS..." 
               className="bg-transparent border-none pl-6 text-[10px] font-semibold uppercase tracking-normal focus:ring-0 text-zinc-600 dark:text-zinc-300 placeholder:text-zinc-400 w-40"
             />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-400 uppercase text-[10px] font-semibold tracking-[0.2em] border-b border-zinc-100 dark:border-zinc-800">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Email Address</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {users.map((user: any) => (
                <tr key={user.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all group">
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-md bg-zinc-100 dark:bg-zinc-800 border-2 border-transparent group-hover:border-primary transition-all overflow-hidden flex items-center justify-center">
                        {user.img_url ? (
                          <img src={user.img_url} className="w-full h-full object-cover" alt="" />
                        ) : (
                          <div className="text-zinc-400 font-bold uppercase text-xs">{user.name.charAt(0)}</div>
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-zinc-900 dark:text-white leading-none group-hover:text-primary transition-colors">
                          {user.name}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-normal mt-1.5 opacity-70 tabular-nums">
                          ID: {user.short_id || user.id.slice(0,8)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 lowercase tracking-tight">
                      {user.email}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <span className={cn(
                      "px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-normal ring-1 ring-inset ring-black/5",
                      user.role === "Owner" ? "bg-primary text-primary-foreground" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                    )}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-2 h-2 rounded-full",
                        user.status === 'Active' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                      )}></span>
                      <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 tracking-tight lowercase">
                        {user.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-right flex justify-end gap-1">
                    <EditUserModal user={user} />
                    <DeleteUserButton userId={user.id} userName={user.name} />
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest">No system nodes found. Provision a user to begin.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function RoleFilter({ label, active }: { label: string; active?: boolean }) {
  return (
    <button className={cn(
      "px-3 py-1.5 border rounded-lg text-[10px] font-semibold tracking-normal transition-all",
      active 
        ? "bg-primary border-primary text-white shadow-sm active:scale-95" 
        : "bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-primary hover:text-primary "
    )}>
      {label}
    </button>
  );
}
