"use client";

import { cn } from "@/lib/utils";

export function WorkloadMap() {
  return (
    <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-6">
      <div className="flex justify-between items-center mb-8">
        <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400 font-mono">Team Workload Map</h3>
        <div className="flex space-x-6 text-[10px] font-bold text-zinc-400 uppercase tracking-normal">
          <div className="flex items-center"><span className="w-3 h-3 bg-zinc-100 dark:bg-zinc-800 rounded-sm mr-2 border border-zinc-200 dark:border-zinc-800/20"></span>Idle</div>
          <div className="flex items-center"><span className="w-3 h-3 bg-zinc-300 dark:bg-zinc-600 rounded-sm mr-2"></span>Optimal</div>
          <div className="flex items-center"><span className="w-3 h-3 bg-zinc-900 dark:bg-zinc-300 rounded-sm mr-2"></span>Peak</div>
        </div>
      </div>
      <div className="grid grid-cols-12 md:grid-cols-24 gap-1.5 h-32">
        {Array.from({ length: 48 }).map((_, i) => (
          <div 
            key={i} 
            className={cn(
              "rounded-sm transition-colors cursor-help hover:ring-2 hover:ring-zinc-400 dark:hover:ring-zinc-500",
              i % 7 === 0 ? "bg-zinc-900 dark:bg-zinc-300" : i % 3 === 0 ? "bg-zinc-300 dark:bg-zinc-600" : "bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-800/10"
            )} 
          />
        ))}
      </div>
    </section>
  );
}
