import { getReleases } from "@/app/actions";
import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import { Tag, Clock, Rocket, CheckCircle2, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

export const dynamic = 'force-dynamic';

const ENVS = [
  { name: 'Production', version: 'v1.4.2', status: 'Healthy', lastDeploy: '3d ago', health: 100, accent: '#10b981' },
  { name: 'Staging', version: 'v1.4.3-rc.1', status: 'Testing', lastDeploy: '5h ago', health: 92, accent: '#f59e0b' },
  { name: 'Development', version: 'v1.4.3-dev', status: 'Building', lastDeploy: '12m ago', health: 85, accent: '#3b82f6' },
];

export default async function MobileReleasesPage() {
  const releases = await getReleases();

  return (
    <div className="space-y-6 pb-24">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">Releases</h2>
          <p className="text-xs text-zinc-500 mt-1">Pipeline & history</p>
        </div>
      </div>

      {/* Environment Status Cards */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Live Environments</h3>
        <div className="space-y-3">
          {ENVS.map((env) => (
            <MobileCard key={env.name} accentColor={env.accent} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${env.accent}20`, border: `1px solid ${env.accent}30` }}
                >
                  <Activity className="h-5 w-5" style={{ color: env.accent }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{env.name}</p>
                  <code className="text-[10px] font-mono text-zinc-500">{env.version}</code>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span
                  className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full"
                  style={{ color: env.accent, backgroundColor: `${env.accent}15` }}
                >
                  {env.status}
                </span>
                <p className="text-[10px] text-zinc-400 mt-1 uppercase">{env.health}% healthy</p>
              </div>
            </MobileCard>
          ))}
        </div>
      </section>

      {/* Release History */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Release History</h3>
        <div className="space-y-3">
          {releases.map((rel: any) => (
            <MobileCard key={rel.id} className="space-y-3">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-zinc-400" />
                  <span className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">{rel.version}</span>
                </div>
                <span className={cn(
                  "text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border",
                  rel.status === 'Live'
                    ? 'text-emerald-600 bg-emerald-50 border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-900/30 dark:text-emerald-400'
                    : 'text-zinc-500 bg-zinc-100 border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700'
                )}>
                  {rel.status}
                </span>
              </div>
              {rel.notes && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">{rel.notes}</p>
              )}
              <div className="flex items-center gap-2 text-[10px] text-zinc-400 uppercase pt-1 border-t border-zinc-100 dark:border-zinc-800/50">
                <Clock className="h-3 w-3" />
                <span>{new Date(rel.releaseDate).toLocaleDateString()}</span>
              </div>
            </MobileCard>
          ))}

          {releases.length === 0 && (
            <div className="flex flex-col items-center justify-center pt-12 text-center">
              <Rocket className="h-12 w-12 text-zinc-200 dark:text-zinc-800 mb-3" />
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">No releases yet</p>
              <p className="text-xs text-zinc-500 mt-1">Push your first release from desktop.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
