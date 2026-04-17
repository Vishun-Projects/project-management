"use client";

import { useState, use } from "react";
import { 
  Rocket, 
  GitBranch, 
  Globe, 
  Server, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  ChevronRight, 
  ExternalLink,
  Plus,
  ArrowRight,
  ShieldCheck,
  Zap,
  Tag,
  History,
  Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getReleases, generateReleaseNotes, getBugs } from "@/app/actions";
import { toast } from "sonner";
import { ReleaseForm } from "@/components/bugs/ReleaseForm";

const ENVS = [
  { name: 'Production', version: 'v1.4.2', status: 'Healthy', lastDeploy: '3d ago', health: 100, color: 'emerald' },
  { name: 'Staging', version: 'v1.4.3-rc.1', status: 'Testing', lastDeploy: '5h ago', health: 92, color: 'amber' },
  { name: 'Development', version: 'v1.4.3-dev', status: 'Building', lastDeploy: '12m ago', health: 85, color: 'blue' },
];

export default function ProjectReleasesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: releases = [], isLoading } = useQuery({
    queryKey: ["releases", id],
    queryFn: () => getReleases(id),
    staleTime: 1000 * 60 * 5,
  });

  const { data: bugs = [] } = useQuery({
    queryKey: ["bugs", id],
    queryFn: () => getBugs(id),
  });

  const openBugsCount = bugs.filter((b: any) => b.status !== 'Done').length;

  const notesMutation = useMutation({
    mutationFn: (releaseId: string) => generateReleaseNotes(releaseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["releases", id] });
      toast.success("AI-powered release notes generated!");
    }
  });

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <ReleaseForm isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} projectId={id} />

      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
            Project Release Pipeline
          </h1>
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-4 flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-primary" />
            Managing {ENVS.length} Clusters • {openBugsCount} Active Blockers
          </p>
        </div>
        <button 
          onClick={() => setIsFormOpen(true)}
          className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:shadow-2xl transition-all flex items-center gap-2.5 active:scale-95 shadow-xl shadow-zinc-900/10"
        >
          <Rocket className="w-4 h-4" />
          Authorize New Release
        </button>
      </div>

      {/* Pipeline Visualization */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
        {ENVS.map((env, i) => (
          <div key={env.name} className="relative group">
            <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 shadow-sm group-hover:border-primary transition-all relative z-10 overflow-hidden">
               {/* Decorative background icon */}
               <Server className="absolute -bottom-4 -right-4 w-24 h-24 text-zinc-100 dark:text-zinc-900/50 -rotate-12 pointer-events-none" />
               
               <div className="flex justify-between items-start mb-8">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shadow-lg relative overflow-hidden",
                    env.color === 'emerald' ? 'bg-emerald-500 shadow-emerald-500/20' : 
                    env.color === 'amber' ? 'bg-amber-500 shadow-amber-500/20' : 
                    'bg-blue-500 shadow-blue-500/20'
                  )}>
                     <div className={cn(
                       "absolute inset-0 rounded-xl animate-ping opacity-25",
                       env.color === 'emerald' ? 'bg-emerald-400' : 
                       env.color === 'amber' ? 'bg-amber-400' : 
                       'bg-blue-400'
                     )} />
                     {env.name === 'Production' ? <ShieldCheck className="w-5 h-5 text-white relative z-10" /> : 
                      env.name === 'Staging' ? <Activity className="w-5 h-5 text-white relative z-10" /> : 
                      <Zap className="w-5 h-5 text-white relative z-10" />}
                  </div>
                  <div className="text-right">
                     <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest block mb-1">Status</span>
                     <span className={cn(
                       "text-[10px] font-black uppercase px-2 py-0.5 rounded-md border",
                       env.color === 'emerald' ? 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-900' :
                       env.color === 'amber' ? 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/30 dark:border-amber-900' :
                       'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/30 dark:border-blue-900'
                     )}>
                       {env.status}
                     </span>
                  </div>
               </div>

               <div className="space-y-6 relative z-10">
                  <div>
                    <h3 className="text-lg font-bold text-zinc-900 dark:text-white leading-none mb-1">{env.name}</h3>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Active Cluster</p>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                     <div className="flex items-center gap-3">
                        <Tag className="w-4 h-4 text-primary" />
                        <span className="text-sm font-black tracking-tight text-zinc-800 dark:text-zinc-200">{env.version}</span>
                     </div>
                     <button className="p-1 px-2 hover:bg-white dark:hover:bg-zinc-800 rounded-md transition-all">
                        <ArrowRight className="w-3.5 h-3.5 text-zinc-500" />
                     </button>
                  </div>

                  <div className="space-y-2">
                     <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
                        <span className="text-zinc-400">Environment Health</span>
                        <span className={env.health === 100 ? 'text-emerald-500' : 'text-amber-500'}>{env.health}%</span>
                     </div>
                     <div className="h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div 
                          className={cn("h-full transition-all duration-1000", env.color === 'emerald' ? 'bg-emerald-500' : env.color === 'amber' ? 'bg-amber-500' : 'bg-blue-500')} 
                          style={{ width: `${env.health}%` }}
                        />
                     </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                     <Clock className="w-3.5 h-3.5 text-zinc-400" />
                     <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Deployed {env.lastDeploy}</span>
                  </div>
               </div>
            </div>
          </div>
        ))}
      </div>

      {/* Release History */}
      <div className="space-y-4">
         <div className="flex items-center gap-2 mb-6">
            <History className="w-4 h-4 text-zinc-400" />
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Project Release History</h2>
         </div>

          <div className="space-y-3">
            {releases.map((rel: any) => (
              <div key={rel.id} className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 hover:border-primary transition-all shadow-sm group">
                 <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="flex items-center gap-4">
                       <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center shrink-0 border border-zinc-200 dark:border-zinc-800">
                         <Tag className="w-5 h-5 text-zinc-400 group-hover:text-primary transition-colors" />
                       </div>
                       <div>
                          <h4 className="text-sm font-bold text-zinc-900 dark:text-white leading-none mb-1">{rel.version}</h4>
                          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                            {new Date(rel.releaseDate).toLocaleDateString()}
                          </p>
                       </div>
                    </div>
 
                    <div className="flex-1 px-0 md:px-8">
                       <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{rel.notes}</p>
                    </div>
 
                    <div className="flex items-center gap-3">
                       <button 
                         onClick={() => notesMutation.mutate(rel.id)}
                         disabled={notesMutation.isPending}
                         className="bg-primary/10 text-primary hover:bg-primary hover:text-white px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
                       >
                         {notesMutation.isPending ? "Generating..." : rel.notes ? "Regenerate" : "Auto-Generate Notes"}
                       </button>
                       <div className={cn(
                         "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                         rel.status === 'Live' ? 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/30' : 'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-900'
                       )}>
                         {rel.status}
                       </div>
                       <button className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-lg transition-colors border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 opacity-0 group-hover:opacity-100">
                          <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                       </button>
                    </div>
                 </div>
              </div>
            ))}
            {releases.length === 0 && (
              <div className="py-20 text-center opacity-50 shrink-0">
                 <Rocket className="w-8 h-8 text-zinc-300 mx-auto mb-4" />
                 <p className="text-[10px] font-black uppercase tracking-widest">No releases documented for this project</p>
              </div>
            )}
          </div>
      </div>
    </div>
  );
}
