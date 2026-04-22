import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import { Package, Lock, Server, RefreshCw, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";

export const dynamic = 'force-dynamic';

export default function MobileEnterprisePage() {
  const integrations = [
    {
      id: 'ldap',
      name: 'Identity Sync',
      description: 'LDAP / Microsoft Entra',
      status: 'Connected',
      lastSync: '15m ago',
      icon: Server,
      color: '#3b82f6',
      healthy: true,
    },
    {
      id: 'mail',
      name: 'Mail Integration',
      description: 'SMTP notifications',
      status: 'Connected',
      lastSync: '1h ago',
      icon: Package,
      color: '#10b981',
      healthy: true,
    },
    {
      id: 'storage',
      name: 'File Storage',
      description: 'Supabase Storage',
      status: 'Warning',
      lastSync: '3h ago',
      icon: Server,
      color: '#f59e0b',
      healthy: false,
    },
  ];

  return (
    <div className="space-y-6 pb-24">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">Enterprise Hub</h2>
          <p className="text-xs text-zinc-500 mt-1">Integrations & identity</p>
        </div>
        <Lock className="h-5 w-5 text-zinc-400" />
      </div>

      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Integrations</h3>
        <div className="space-y-3">
          {integrations.map((item) => (
            <MobileCard key={item.id} accentColor={item.color} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${item.color}20`, border: `1px solid ${item.color}30` }}
                  >
                    <item.icon className="h-5 w-5" style={{ color: item.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{item.name}</p>
                    <p className="text-[10px] text-zinc-500">{item.description}</p>
                  </div>
                </div>
                {item.healthy ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                )}
              </div>
              <div className="flex items-center justify-between text-[10px] text-zinc-400 uppercase border-t border-zinc-100 dark:border-zinc-800/50 pt-2">
                <span className="flex items-center gap-1.5">
                  <div className={`h-1.5 w-1.5 rounded-full ${item.healthy ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {item.status}
                </span>
                <span className="flex items-center gap-1">
                  <RefreshCw className="h-3 w-3" />
                  Last sync: {item.lastSync}
                </span>
              </div>
            </MobileCard>
          ))}
        </div>
      </section>

      {/* Read-only fields for mobile */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">LDAP Config</h3>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          {[
            { key: "Server URL", value: "ldap://dc.company.local" },
            { key: "Bind DN", value: "cn=admin,dc=company,dc=local" },
            { key: "Base DN", value: "dc=company,dc=local" },
            { key: "Users Found", value: "342" },
          ].map((row, i, arr) => (
            <div
              key={row.key}
              className={`p-4 ${i !== arr.length - 1 ? "border-b border-zinc-100 dark:border-zinc-800/50" : ""}`}
            >
              <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider mb-1">{row.key}</p>
              <p className="text-xs font-mono font-medium text-zinc-900 dark:text-zinc-100">{row.value}</p>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-zinc-400 mt-2 ml-1 italic">Config is read-only on mobile. Use desktop to edit.</p>
      </section>
    </div>
  );
}
