import { Shield, Lock, Info, Save } from "lucide-react";
import { getRoles, getPermissions, updateRolePermissions } from "@/app/actions";
import { cn } from "@/lib/utils";
import { Role, Permission } from "@/types";
import PermissionToggle from "./PermissionToggle";

export default async function RolesPage() {
  const roles = await getRoles();
  const permissions = await getPermissions();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white uppercase leading-none">
            Role Architecture
          </h2>
          <p className="text-[10px] font-semibold uppercase tracking-normal text-primary mt-3 opacity-80 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse"></span>
            Define secure access boundaries and permission hierarchies.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Permission List / Matrix */}
        <div className="xl:col-span-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden flex flex-col shadow-sm">
          <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-900 dark:text-white">Permission Matrix</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-50/50 dark:bg-zinc-900/50 text-[10px] font-bold uppercase tracking-widest text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                <tr>
                  <th className="px-6 py-4 min-w-[200px]">Permission Node</th>
                  {roles.map(role => (
                    <th key={role.id} className="px-6 py-4 text-center min-w-[120px]">
                      {role.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {permissions.map(perm => (
                  <tr key={perm.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 transition-all group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-tight group-hover:text-primary transition-colors">
                          {perm.name}
                        </span>
                        <code className="text-[9px] text-zinc-400 font-mono mt-1 opacity-70">
                          {perm.key}
                        </code>
                      </div>
                    </td>
                    {roles.map(role => {
                      const hasPerm = role.permissions?.some(p => p.id === perm.id);
                      return (
                        <td key={`${role.id}-${perm.id}`} className="px-6 py-4 text-center">
                          <PermissionToggle 
                            roleId={role.id} 
                            permissionId={perm.id} 
                            initialValue={!!hasPerm}
                            isSuperuser={role.name === 'Superuser'}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Info Sidebar */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-900 dark:text-white">Security Insights</span>
            </div>
            <div className="space-y-4">
              {roles.map(role => (
                <div key={role.id} className="space-y-1.5">
                  <div className="flex justify-between items-end">
                    <span className="text-[10px] font-bold uppercase text-zinc-500">{role.name}</span>
                    <span className="text-[9px] font-bold text-zinc-400">
                      {role.permissions?.length || 0} PERMISSIONS
                    </span>
                  </div>
                  <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-900 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all duration-500"
                      style={{ width: `${((role.permissions?.length || 0) / permissions.length) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-primary/5 border border-primary/20 rounded-lg p-6">
            <div className="flex items-center gap-2 mb-3">
              <Lock className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary">Access Policy</span>
            </div>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed font-medium">
              Changes to permissions take effect immediately for all active sessions. 
              The <span className="text-primary font-bold">SUPERUSER</span> role is immutable and possesses all current and future authorization nodes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
