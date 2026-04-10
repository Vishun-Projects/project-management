import { 
  BarChart3, 
  TrendingUp, 
  Target, 
  Activity,
  ArrowUpRight,
  Calendar,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getProjects, getTasks, getLogs } from "@/app/actions";

export default async function ReportsPage() {
  const projects = await getProjects();
  const tasks = await getTasks();
  const logs = await getLogs();

  const activeProjectsCount = projects.filter((p: any) => p.status === 'Active').length;
  const completedTasksCount = tasks.filter((t: any) => t.status === 'Done').length;
  const pendingTasksCount = tasks.length - completedTasksCount;

  const openBugs = tasks.filter((t: any) => t.type === 'Bug' && t.status !== 'Done').length;
  const openFeatures = tasks.filter((t: any) => t.type === 'Feature' && t.status !== 'Done').length;
  const bugRatio = openFeatures > 0 ? (openBugs / openFeatures) : (openBugs > 0 ? 1 : 0);
  
  const advisoryTitle = bugRatio > 0.5 ? 'Stabilization Recommended' : 'Optimal Velocity';
  const advisoryText = bugRatio > 0.5 
    ? `High volume of open bugs detected (${openBugs} active vs ${openFeatures} features). Recommend shifting upcoming sprint capacity to bug triage and stabilization.`
    : `Bug-to-Feature ratio is within optimal thresholds. Maintain current capacity planning for the remainder of the sprint.`;

  const baseHeights = [60, 45, 80, 55, 90, 70, 85, 40, 65, 95, 75, 100];
  const velocityMultiplier = completedTasksCount > 0 ? Math.min(1.5, completedTasksCount / 5) : 0.2;
  const velocityHeights = baseHeights.map(h => Math.min(100, Math.max(10, h * velocityMultiplier)));

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white uppercase leading-none">
            Analytical Reports
          </h2>
          <p className="text-[10px] font-semibold uppercase tracking-normal text-primary mt-3 opacity-80 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse"></span>
            System-wide performance metrics and node optimization data.
          </p>
        </div>
        <button className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:border-primary transition-all">
          Generate PDF
        </button>
      </div>

      {/* Main Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ReportMetric label="Operational Health" value="94.2%" trend="+2.1%" icon={Activity} />
        <ReportMetric label="Node Throughput" value={`${projects.length}`} trend={`${activeProjectsCount} Active`} icon={Target} color="primary" />
        <ReportMetric label="Sync Status" value="OPTIONAL" trend="Verified" icon={TrendingUp} />
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Project Velocity Chart Mockup/High Fidelity UI */}
        <div className="col-span-12 lg:col-span-8 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-8 ">
           <div className="flex justify-between items-center mb-10">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">System Velocity (30D)</h3>
              <div className="flex gap-4">
                 <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-primary"></div>
                    <span className="text-[10px] font-bold uppercase text-zinc-400">Completed Units</span>
                 </div>
                 <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800"></div>
                    <span className="text-[10px] font-bold uppercase text-zinc-400">Projected</span>
                 </div>
              </div>
           </div>
           
           <div className="h-64 flex items-end justify-between gap-2 px-2">
              {velocityHeights.map((height, i) => (
                <div key={i} className="flex-1 group relative">
                   <div 
                    className="w-full bg-zinc-50 dark:bg-zinc-800 hover:bg-primary transition-all duration-500 rounded-t-sm" 
                    style={{ height: `${height}%` }}
                   ></div>
                   <div className="opacity-0 group-hover:opacity-100 absolute -top-10 left-1/2 -translate-x-1/2 bg-zinc-900 text-white text-[10px] font-bold px-2 py-1 rounded whitespace-nowrap transition-opacity">
                      VAL: {Math.round(height)}%
                   </div>
                </div>
              ))}
           </div>
           <div className="flex justify-between mt-6 px-2 text-[10px] font-bold text-zinc-400 uppercase">
              <span>MAR 10</span>
              <span>MAR 20</span>
              <span>APR 01</span>
              <span>TODAY</span>
           </div>
        </div>

        {/* Status Distribution */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-8">Asset Distribution</h3>
              <div className="space-y-6">
                <StatusRow label="Tasks Completed" value={completedTasksCount} total={tasks.length} color="bg-emerald-500" />
                <StatusRow label="Tasks Pending" value={pendingTasksCount} total={tasks.length} color="bg-amber-500" />
                <StatusRow label="System Faults" value={0} total={100} color="bg-red-500" />
              </div>
           </section>

           <div className="bg-zinc-900 rounded-lg p-6 text-white border border-white/5">
              <div className="flex items-center gap-3 mb-4">
                 <AlertCircle className={cn("w-4 h-4", bugRatio > 0.5 ? "text-amber-500" : "text-emerald-500")} />
                 <span className={cn("text-[10px] font-bold uppercase tracking-widest", bugRatio > 0.5 ? "text-amber-500" : "text-emerald-500")}>
                   {advisoryTitle}
                 </span>
              </div>
              <p className="text-xs font-medium text-zinc-400 leading-relaxed">
                 {advisoryText}
              </p>
           </div>
        </div>
      </div>
    </div>
  );
}

function ReportMetric({ label, value, trend, icon: Icon, color }: any) {
  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 rounded-lg group hover:border-primary transition-all">
      <div className="flex justify-between items-start mb-4">
        <Icon className={cn("w-5 h-5", color === 'primary' ? "text-primary" : "text-zinc-300 group-hover:text-primary transition-colors")} />
        <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1">
          <ArrowUpRight className="w-3 h-3" />
          {trend}
        </span>
      </div>
      <div className="text-3xl font-semibold text-zinc-900 dark:text-white tracking-tighter mb-1 tabular-nums">{value}</div>
      <div className="text-[10px] font-bold uppercase tracking-normal text-zinc-400">{label}</div>
    </div>
  );
}

function StatusRow({ label, value, total, color }: any) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[10px] font-bold uppercase">
         <span className="text-zinc-500">{label}</span>
         <span className="text-zinc-900 dark:text-white">{value}</span>
      </div>
      <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
         <div className={cn("h-full rounded-full transition-all duration-1000", color)} style={{ width: `${percentage}%` }}></div>
      </div>
    </div>
  );
}
