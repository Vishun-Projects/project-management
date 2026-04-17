"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function ActiveCycles({ projects }: { projects: any[] }) {
  const activeProjects = projects.filter((p: any) => p.status === 'Active').slice(0, 3);

  return (
    <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-5 h-full">
      <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400 mb-6 font-mono">Active Cycles</h3>
      <div className="space-y-2">
        {activeProjects.length > 0 ? activeProjects.map((p: any) => (
          <ProjectRow
            key={p.id}
            name={p.name}
            resources={`${p.priority} Priority`}
            progress={p.progress || 0}
            status={p.progress === 100 ? 'emerald' : p.priority === 'Critical' ? 'red' : 'amber'}
            href={`/projects/${p.short_id.toLowerCase()}`}
          />
        ) ) : (
          <p className="text-xs text-zinc-500 p-2">No active cycles found.</p>
        )}
      </div>
    </section>
  );
}

function ProjectRow({ name, resources, progress, status, href }: { name: string, resources: string, progress: number, status: string, href: string }) {
  const statusColors: Record<string, string> = {
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    red: "bg-red-500"
  };

  return (
    <Link 
      href={href} 
      className="flex items-center justify-between p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-md transition-all group border border-transparent hover:border-zinc-100 dark:hover:border-zinc-700"
    >
      <div className="flex items-center space-x-4">
        <div className={cn("w-2.5 h-2.5 rounded-full shadow-sm", statusColors[status])}></div>
        <div>
          <p className="text-sm font-bold text-zinc-900 dark:text-white tracking-tight">{name}</p>
          <p className="text-[10px] text-zinc-500 font-semibold uppercase">{resources}</p>
        </div>
      </div>
      <div className="flex items-center space-x-6">
        <div className="w-24 bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden hidden sm:block">
          <div 
            className={cn("h-full transition-all duration-1000", status === 'red' ? 'bg-red-500' : 'bg-primary')} 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <ChevronRight className="w-4 h-4 text-zinc-300 group-hover:text-primary transition-colors" />
      </div>
    </Link>
  );
}
