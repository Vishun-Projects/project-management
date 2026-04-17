"use client";

import { useState } from "react";
import { Sparkles, Loader2, BrainCircuit, RefreshCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { generateAIDiagnostics } from "@/app/actions";

export function AIInsightCard({ projectId }: { projectId?: string }) {
  const [insight, setInsight] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    try {
      const res = await generateAIDiagnostics(projectId);
      setInsight(res);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="col-span-12 lg:col-span-12 bg-zinc-900 border border-white/10 rounded-2xl p-8 shadow-2xl relative overflow-hidden group">
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 blur-[100px] -mr-32 -mt-32 rounded-full pointer-events-none" />
      
      <div className="relative z-10 flex flex-col md:flex-row justify-between gap-10">
        <div className="flex-1 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary animate-pulse" />
            </div>
            <div>
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Gemini 3.1 Pro Engine</h3>
              <p className="text-xl font-bold text-white tracking-tight leading-none mt-1">Intelligent Workspace Diagnostic</p>
            </div>
          </div>

          {!insight && !loading ? (
            <div className="space-y-4">
              <p className="text-xs text-zinc-400 font-medium leading-relaxed uppercase tracking-wide">
                Run a deep-learning analysis on your current sprint, bug volume, and deployment pipeline 
                to identify hidden risks and generate an automated standup summary.
              </p>
              <button 
                onClick={handleGenerate}
                className="flex items-center gap-3 bg-white text-zinc-900 px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-xl shadow-white/5 active:scale-95"
              >
                <BrainCircuit className="w-4 h-4" />
                Generate Insights
              </button>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-500">
               {loading ? (
                  <div className="flex flex-col gap-3 py-4">
                    <div className="h-4 w-3/4 bg-zinc-800 animate-pulse rounded" />
                    <div className="h-4 w-full bg-zinc-800 animate-pulse rounded" />
                    <div className="h-4 w-5/6 bg-zinc-800 animate-pulse rounded" />
                  </div>
               ) : (
                  <div className="space-y-6">
                    <div className="p-5 bg-primary/5 border border-primary/20 rounded-2xl">
                      <p className="text-sm font-medium text-zinc-100 leading-relaxed italic">
                         "{insight.healthSummary}"
                      </p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                       <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                          <p className="text-[8px] font-black text-zinc-500 uppercase mb-1">Bug Ratio</p>
                          <p className="text-lg font-bold text-white">{insight.ratio}</p>
                       </div>
                       <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                          <p className="text-[8px] font-black text-zinc-500 uppercase mb-1">Bottleneck</p>
                          <p className="text-lg font-bold text-primary uppercase">{insight.bottleneck}</p>
                       </div>
                       <div className="col-span-2 p-3 bg-white/5 rounded-xl border border-white/5">
                          <p className="text-[8px] font-black text-zinc-500 uppercase mb-1">Critical Risks</p>
                          <div className="flex gap-2">
                            {insight.risks.length > 0 ? insight.risks.map((r: any) => (
                              <span key={r.id} className="text-[10px] font-bold text-red-400 bg-red-400/10 px-2 py-0.5 rounded border border-red-400/20 truncate">
                                {r.shortId}
                              </span>
                            )) : <span className="text-[10px] text-zinc-600 uppercase font-black">Zero Risks Detected</span>}
                          </div>
                       </div>
                    </div>
                  </div>
               )}
              
              {!loading && (
                <button 
                  onClick={handleGenerate}
                  className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white transition-colors"
                >
                  <RefreshCcw className="w-3 h-3" />
                  Regenerate Analysis
                </button>
              )}
            </div>
          )}
        </div>

        <div className="w-full md:w-64 space-y-4 shrink-0">
           <div className="p-4 bg-white/5 border border-white/5 rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                 <span className="text-[9px] font-black text-zinc-500 uppercase">Context Coverage</span>
                 <span className="text-[9px] font-black text-primary uppercase text-right">98%</span>
              </div>
              <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                 <div className="h-full bg-primary w-[98%] shadow-[0_0_8px_rgba(var(--primary-rgb),0.5)]" />
              </div>
              <p className="text-[8px] font-bold text-zinc-600 uppercase italic">
                Scanning: Sprints, Tasks, Bugs, Releases, LDAP Data
              </p>
           </div>

           {loading && (
             <div className="flex items-center justify-center py-6">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
             </div>
           )}
        </div>
      </div>
    </div>
  );
}
