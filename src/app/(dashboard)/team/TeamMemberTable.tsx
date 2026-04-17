'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { cn } from "@/lib/utils";
import EditUserModal from "./EditUserModal";
import DeleteUserButton from "./DeleteUserButton";

export default function TeamMemberTable({ users }: { users: any[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      user.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = 
      activeFilter === "ALL" || 
      (user.role?.name && user.role.name.toUpperCase() === activeFilter);

    return matchesSearch && matchesRole;
  });

  const roles = ["ALL", "SUPERUSER", "ADMINISTRATOR", "TEAM MANAGER", "DEVELOPER", "QA ENGINEER", "MEMBER", "VIEWER"];

  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[10px] font-bold uppercase tracking-tight text-zinc-400 mr-2">Filter By Role:</span>
          <div className="flex flex-wrap gap-1.5">
            {roles.map(role => (
              <button 
                key={role}
                onClick={() => setActiveFilter(role)}
                className={cn(
                  "px-3 py-1.5 border rounded-lg text-[10px] font-bold tracking-tight transition-all uppercase",
                  activeFilter === role
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-900 border-zinc-950 dark:border-white shadow-sm"
                    : "bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-primary/50 hover:text-primary"
                )}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 relative w-full sm:w-64">
           <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3" />
           <input 
             type="text" 
             value={searchQuery}
             onChange={(e) => setSearchQuery(e.target.value)}
             placeholder="Search members..." 
             className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 pl-9 pr-4 py-2 rounded-lg text-xs font-bold text-zinc-600 dark:text-zinc-300 placeholder:text-zinc-400 w-full focus:ring-1 focus:ring-primary focus:border-primary transition-all shadow-sm"
           />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-400 uppercase text-[10px] font-bold tracking-widest border-b border-zinc-100 dark:border-zinc-800">
            <tr>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Email</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filteredUsers.map((user: any) => (
              <tr key={user.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all group">
                <td className="px-6 py-5">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 group-hover:border-primary transition-all overflow-hidden flex items-center justify-center">
                      {user.imgUrl ? (
                        <img src={user.imgUrl} className="w-full h-full object-cover" alt="" />
                      ) : (
                        <div className="text-zinc-400 font-bold uppercase text-xs">{user.name.charAt(0)}</div>
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-zinc-900 dark:text-white leading-none group-hover:text-primary transition-colors">
                        {user.name}
                      </div>
                      <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-tight mt-1.5 opacity-70">
                        ID: {user.shortId}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-5">
                  <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {user.email}
                  </span>
                </td>
                <td className="px-6 py-5">
                  <span className={cn(
                    "px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-tight shadow-sm",
                    user.role?.name === "Superuser" || user.role?.name === "Administrator" 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border border-zinc-200 dark:border-zinc-700"
                  )}>
                    {user.role?.name || 'MEMBER'}
                  </span>
                </td>
                <td className="px-6 py-5">
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "w-2 h-2 rounded-full",
                      user.status === 'Active' ? 'bg-emerald-500' : 'bg-amber-500'
                    )}></span>
                    <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-300 uppercase">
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
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-20 text-center">
                  <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest">No members found matching your search.</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
