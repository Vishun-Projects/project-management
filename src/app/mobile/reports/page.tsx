import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import { BarChart2, TrendingUp, Bug, Activity, ChevronDown } from "lucide-react";

export const dynamic = 'force-dynamic';

export default function MobileReportsPage() {
  return (
    <div className="space-y-6 pb-24">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">Reports</h2>
          <p className="text-xs text-zinc-500 mt-1">Analytics & insights</p>
        </div>
      </div>

      {/* Chip row for report type */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {["Velocity", "Burndown", "Workload", "Bug Ratio"].map((tab, i) => (
          <button
            key={tab}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              i === 0
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-white dark:bg-zinc-900 text-zinc-500 border border-zinc-200 dark:border-zinc-800"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Velocity — compact chart placeholder */}
      <section>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Velocity</h3>
          <button className="text-[10px] font-bold text-blue-600 flex items-center gap-1 uppercase">
            Full View <BarChart2 className="h-3 w-3" />
          </button>
        </div>
        <MobileCard className="space-y-4">
          {/* Sparkline bars */}
          <div className="flex items-end gap-1.5 h-16">
            {[38, 42, 35, 49, 30, 42, 38, 45].map((val, i) => (
              <div
                key={i}
                className={`flex-1 rounded-sm transition-all ${i === 7 ? "bg-blue-500" : "bg-zinc-200 dark:bg-zinc-700"}`}
                style={{ height: `${(val / 49) * 100}%` }}
              />
            ))}
          </div>
          <div className="flex justify-between items-center">
            <div>
              <span className="text-xl font-bold text-zinc-900 dark:text-white">38</span>
              <span className="text-xs text-zinc-400 ml-1 font-medium">pts this sprint</span>
            </div>
            <div className="flex items-center gap-1 text-emerald-500">
              <TrendingUp className="h-4 w-4" />
              <span className="text-xs font-bold">+8% avg</span>
            </div>
          </div>
        </MobileCard>
      </section>

      {/* Bug Ratio */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Bug Ratio</h3>
        <MobileCard className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bug className="h-4 w-4 text-red-500" />
              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Health Score</span>
            </div>
            <span className="text-lg font-bold text-emerald-500">82</span>
          </div>
          <div className="h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: '82%' }} />
          </div>
          <p className="text-[10px] text-zinc-500 uppercase tracking-wide">1 bug per 12 completed tickets</p>
        </MobileCard>
      </section>

      {/* Workload Map */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Workload Map</h3>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          {[
            { name: "Alice K.", features: 8, bugs: 3, chores: 2 },
            { name: "Bob M.", features: 5, bugs: 5, chores: 4 },
            { name: "Carla D.", features: 10, bugs: 1, chores: 1 },
          ].map((member, i, arr) => (
            <div
              key={member.name}
              className={`p-4 ${i !== arr.length - 1 ? "border-b border-zinc-100 dark:border-zinc-800/50" : ""}`}
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{member.name}</span>
                <span className="text-xs font-bold text-zinc-500">{member.features + member.bugs + member.chores} total</span>
              </div>
              <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
                <div
                  className="bg-blue-500 rounded-l-full"
                  style={{ width: `${(member.features / (member.features + member.bugs + member.chores)) * 100}%` }}
                />
                <div
                  className="bg-red-400"
                  style={{ width: `${(member.bugs / (member.features + member.bugs + member.chores)) * 100}%` }}
                />
                <div
                  className="bg-zinc-300 dark:bg-zinc-600 rounded-r-full flex-1"
                />
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-4 mt-2 pl-1">
          <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-blue-500" /><span className="text-[10px] text-zinc-500">Features</span></div>
          <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-red-400" /><span className="text-[10px] text-zinc-500">Bugs</span></div>
          <div className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-full bg-zinc-300 dark:bg-zinc-600" /><span className="text-[10px] text-zinc-500">Chores</span></div>
        </div>
      </section>

      {/* AI Diagnostics */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">AI Diagnostics</h3>
        <div className="bg-zinc-900 dark:bg-zinc-800 border border-zinc-700 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="h-4 w-4 text-blue-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Insights</span>
          </div>
          {[
            { text: "Code Review has 7 tickets — possible bottleneck.", priority: "warning" },
            { text: "At current velocity, sprint completes in ~3 days.", priority: "info" },
            { text: "Bug ratio is below threshold. On track.", priority: "success" },
          ].map((insight, i) => (
            <div key={i} className="flex gap-3 items-start">
              <div className={`h-1.5 w-1.5 rounded-full mt-1.5 shrink-0 ${
                insight.priority === "warning" ? "bg-amber-400" :
                insight.priority === "info" ? "bg-blue-400" : "bg-emerald-400"
              }`} />
              <p className="text-xs text-zinc-300 leading-relaxed">{insight.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
