"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSprints, getProjects } from "@/app/actions";
import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import { Zap, ChevronRight, BarChart2, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileSprintView() {
  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects(),
  });

  return (
    <div className="space-y-6 pb-8">
      {/* Active Sprint Card — Mock since sprints are project-scoped */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Active Sprint</h3>
        <div className="bg-zinc-900 dark:bg-zinc-800 rounded-2xl p-5 border border-zinc-800">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Sprint</p>
              <p className="text-lg font-bold text-white mt-0.5">Sprint 7</p>
            </div>
            <MobileBadge variant="success">Active</MobileBadge>
          </div>

          {/* Days remaining + progress */}
          <div className="flex items-center gap-4 mb-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-white leading-none">5</p>
              <p className="text-[10px] font-bold text-zinc-400 uppercase mt-1">Days Left</p>
            </div>
            <div className="flex-1">
              <div className="flex justify-between text-[10px] font-bold text-zinc-400 uppercase mb-2">
                <span>Progress</span>
                <span>62%</span>
              </div>
              <div className="h-2 bg-zinc-700 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: '62%' }} />
              </div>
            </div>
          </div>

          {/* Stat Pills */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-zinc-800/80 dark:bg-zinc-700/50 rounded-xl p-2.5 text-center">
              <p className="text-base font-bold text-white">24</p>
              <p className="text-[9px] font-bold text-zinc-400 uppercase">Done</p>
            </div>
            <div className="bg-zinc-800/80 dark:bg-zinc-700/50 rounded-xl p-2.5 text-center">
              <p className="text-base font-bold text-white">15</p>
              <p className="text-[9px] font-bold text-zinc-400 uppercase">In Progress</p>
            </div>
            <div className="bg-zinc-800/80 dark:bg-zinc-700/50 rounded-xl p-2.5 text-center">
              <p className="text-base font-bold text-amber-400">3</p>
              <p className="text-[9px] font-bold text-zinc-400 uppercase">Blocked</p>
            </div>
          </div>
        </div>
      </section>

      {/* Velocity History */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Velocity Trend</h3>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          {[
            { sprint: 'Sprint 4', points: 38, trend: 'up' },
            { sprint: 'Sprint 5', points: 42, trend: 'up' },
            { sprint: 'Sprint 6', points: 35, trend: 'down' },
            { sprint: 'Sprint 7', points: null, trend: null },
          ].map((s, i, arr) => (
            <div key={s.sprint} className={cn(
              "flex items-center justify-between p-4",
              i !== arr.length - 1 && "border-b border-zinc-100 dark:border-zinc-800/50"
            )}>
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                  <BarChart2 className="h-4 w-4 text-zinc-400" />
                </div>
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{s.sprint}</span>
              </div>
              <div className="flex items-center gap-2">
                {s.points !== null ? (
                  <>
                    <span className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100">{s.points} pts</span>
                    {s.trend === 'up' ? (
                      <TrendingUp className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500" />
                    )}
                  </>
                ) : (
                  <span className="text-xs text-zinc-400 font-medium italic">In Progress</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Project Sprints */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Projects</h3>
        <div className="space-y-3">
          {projects.map((project: any) => (
            <MobileCard key={project.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="h-9 w-9 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                  style={{ backgroundColor: project.color || '#3b82f6' }}
                >
                  {project.name?.charAt(0) || 'P'}
                </div>
                <div>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{project.name}</p>
                  <p className="text-[10px] text-zinc-400 uppercase mt-0.5">{project.status}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-300" />
            </MobileCard>
          ))}
        </div>
      </section>
    </div>
  );
}
