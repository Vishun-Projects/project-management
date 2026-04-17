import { 
  BarChart3, 
  TrendingUp, 
  Target, 
  Activity,
  ArrowUpRight,
  Calendar,
  AlertCircle,
  Users,
  Clock,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getProjects, getTasks, generateAIDiagnostics, getVelocityHistory, getBurndownData, getSprints } from "@/app/actions";
import { AIInsightCard } from "@/components/dashboard/AIInsightCard";

export default async function ProjectReportsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  // Fetch all required data in parallel for massive speed gains
  const [projects, tasks, diagnostics, sprints, velocityData] = await Promise.all([
    getProjects(),
    getTasks(id, true), // Use summary mode for smaller payload
    generateAIDiagnostics(id),
    getSprints(id),
    getVelocityHistory(id)
  ]);
  
  const currentProject = projects.find((p: any) => p.id === id);
  const activeSprint = sprints?.find((s: any) => s.status === 'Active');
  
  // Fetch burndown separately if we have an active sprint (or in parallel if we restructure)
  const burndownData = activeSprint ? await getBurndownData(activeSprint.id) : [];

  // 1. Basic Stats (Scoped to project)
  const completedTasks = tasks.filter((t: any) => t.status === 'Done');
  const pendingTasks = tasks.filter((t: any) => t.status !== 'Done' && t.status !== 'Archive');

  // 2. Bug-to-Feature Ratio
  const bugs = tasks.filter((t: any) => t.type === 'Bug');
  const features = tasks.filter((t: any) => t.type === 'Feature');
  const openBugs = bugs.filter((t: any) => t.status !== 'Done').length;
  const openFeatures = features.filter((t: any) => t.status !== 'Done').length;
  const bugRatio = openFeatures > 0 ? (openBugs / openFeatures).toFixed(2) : (openBugs > 0 ? "1.00" : "0.00");

  // 3. Bottleneck Detection
  const columns = ['backlog', 'todo', 'inprogress', 'review', 'qatesting', 'done'];
  const columnCounts = columns.map(colId => ({
    id: colId,
    count: tasks.filter((t: any) => t.columnId === colId).length
  }));
  const maxColumn = columnCounts.reduce((prev: any, current: any) => (prev.count > current.count) ? prev : current);
  
  // 4. Team Workload
  const assignees = Array.from(new Set(tasks.map((t: any) => t.assignee).filter(Boolean)));
  const workload = assignees.map(name => {
    const assignedTasks = tasks.filter((t: any) => t.assignee === name && t.status !== 'Done');
    const totalPoints = assignedTasks.reduce((acc: number, t: any) => acc + (t.storyPoints || 0), 0);
    return {
      name: name as string,
      count: assignedTasks.length,
      points: totalPoints,
      isOverallocated: totalPoints > 20 
    };
  }).sort((a: any, b: any) => b.count - a.count);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
            Project Health & Metrics
          </h2>
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-4 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            Analyzing {currentProject?.name || 'Project'} performance and workflow stability.
          </p>
        </div>
        <button className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:border-primary transition-all shadow-sm">
          Generate Full Artifact
        </button>
      </div>

      <AIInsightCard projectId={id} />

      {/* High Level Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ReportMetric label="Total Project Scope" value={tasks.length} trend="Tasks" icon={Activity} color="primary" />
        <ReportMetric label="Active Work Items" value={pendingTasks.length} trend={`${((pendingTasks.length/tasks.length)*100).toFixed(0)}% of total`} icon={Target} />
        <ReportMetric label="Defect Density" value={bugRatio} trend={parseFloat(bugRatio) > 0.5 ? "Attention" : "Optimized"} icon={Zap} />
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Workload Distribution */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-8">
                <Users className="w-4 h-4 text-zinc-400" />
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Resource Allocation</h3>
              </div>
              <div className="space-y-6">
                {workload.slice(0, 5).map((item, i) => (
                  <StatusRow key={i} label={item.name} value={item.count} total={pendingTasks.length} color="bg-primary" />
                ))}
                {workload.length === 0 && <div className="text-[10px] text-zinc-400 font-bold uppercase italic text-center py-4">No active assignments in this project</div>}
              </div>
           </section>

           <div className="bg-zinc-900 rounded-lg p-6 text-white border border-white/5 shadow-xl">
              <div className="flex items-center gap-3 mb-4">
                 <AlertCircle className={cn("w-4 h-4", parseFloat(bugRatio) > 0.5 ? "text-amber-500" : "text-emerald-500")} />
                 <span className={cn("text-[10px] font-bold uppercase tracking-widest", parseFloat(bugRatio) > 0.5 ? "text-amber-500" : "text-emerald-500")}>
                   {parseFloat(bugRatio) > 0.5 ? 'Stabilization Recommended' : 'Velocity Health: High'}
                 </span>
              </div>
              <p className="text-xs font-bold text-zinc-400 leading-relaxed uppercase">
                 {parseFloat(bugRatio) > 0.5 
                    ? `Project has high defect density (${openBugs} active bugs). Priority should shift to stabilization.` 
                    : `Project velocity is healthy. Defect density is within acceptable range.`}
              </p>
           </div>
        </div>

        {/* Bottleneck Heatmap */}
        <div className="col-span-12 lg:col-span-8 space-y-8">
           <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-8 shadow-sm">
              <div className="flex justify-between items-center mb-10">
                 <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-zinc-400" />
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Workflow Pipeline</h3>
                 </div>
                 <div className="text-[10px] font-bold uppercase text-zinc-400">
                   Active Stage: <span className="text-primary">{maxColumn.id}</span>
                 </div>
              </div>
              
              <div className="h-64 flex items-end justify-between gap-4 px-2">
                 {columnCounts.map((col, i) => (
                   <div key={i} className="flex-1 group relative">
                      <div 
                       className={cn(
                         "w-full transition-all duration-500 rounded-md shadow-sm",
                         col.count === maxColumn.count && col.count > 0 ? "bg-primary" : "bg-zinc-100 dark:bg-zinc-800 group-hover:bg-zinc-200 dark:group-hover:bg-zinc-700"
                       )} 
                       style={{ height: `${tasks.length > 0 ? (col.count/tasks.length)*100 : 5}%`, minHeight: '8px' }}
                      ></div>
                      <div className="opacity-0 group-hover:opacity-100 absolute -top-10 left-1/2 -translate-x-1/2 bg-zinc-900 border border-white/10 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap transition-all z-10 shadow-xl uppercase">
                         {col.id}: {col.count} items
                      </div>
                      <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-tighter mt-4 text-center">
                       {col.id}
                      </div>
                   </div>
                 ))}
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Burndown */}
              <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
                 <div className="flex justify-between items-center mb-6">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Current Sprint</h3>
                    <span className="text-[10px] text-emerald-500 font-bold uppercase">{activeSprint ? 'Live Data' : 'Estimated'}</span>
                 </div>
                 <div className="h-40 flex items-center justify-center relative">
                    <svg className="w-full h-full" viewBox="0 0 100 40">
                       <path d="M0 5 L20 12 L40 18 L60 25 L80 32 L100 40" fill="none" stroke="currentColor" strokeWidth="1" className="text-zinc-200 dark:text-zinc-800" strokeDasharray="2,2" />
                       <path d="M0 5 L10 8 L25 22 L45 28 L70 32 L100 40" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary" />
                    </svg>
                    <div className="absolute inset-x-0 bottom-0 flex justify-between px-1 text-[8px] text-zinc-400 font-bold uppercase tracking-tighter">
                       <span>Day 1</span>
                       <span>Mid</span>
                       <span>End</span>
                    </div>
                 </div>
              </div>

              {/* Velocity Bar Chart */}
              <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
                 <div className="flex justify-between items-center mb-6">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Project Velocity</h3>
                    <span className="text-[10px] text-zinc-400 font-bold uppercase">Last {velocityData.length} Sprints</span>
                 </div>
                 <div className="h-40 flex items-end justify-between gap-1">
                    {velocityData.length > 0 ? velocityData.map((v: any, i: number) => (
                      <div key={i} className="flex-1 bg-zinc-100 dark:bg-zinc-800 rounded-t-sm relative group hover:bg-primary transition-colors" style={{ height: `${(v.completed/Math.max(v.total, 1))*100}%` }}>
                         <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 -translate-x-1/2 bg-zinc-900 text-white text-[8px] px-2 py-1 rounded font-bold">{v.completed}pts</div>
                      </div>
                    )) : (
                      <div className="w-full h-full flex items-center justify-center text-[8px] text-zinc-400 uppercase font-black">Insufficient Data</div>
                    )}
                 </div>
                 <div className="mt-2 text-[8px] text-zinc-400 font-bold uppercase text-center">{currentProject?.name} Velocity</div>
              </div>
           </div>
           
           <div className="p-4 border border-zinc-100 dark:border-zinc-800 rounded-lg bg-zinc-50 dark:bg-zinc-900/50">
             <div className="flex items-center gap-3">
               <TrendingUp className="w-4 h-4 text-primary" />
               <div className="text-[10px] font-bold text-zinc-900 dark:text-white uppercase tracking-widest">
                 Health Analysis: <span className="text-zinc-500 font-medium">{diagnostics.healthSummary}</span>
               </div>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function ReportMetric({ label, value, trend, icon: Icon, color }: any) {
  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 rounded-lg group hover:border-primary transition-all shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <Icon className={cn("w-5 h-5", color === 'primary' ? "text-primary" : "text-zinc-300 group-hover:text-primary transition-colors")} />
        <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1">
          <ArrowUpRight className="w-3 h-3" />
          {trend}
        </span>
      </div>
      <div className="text-4xl font-bold text-zinc-900 dark:text-white tracking-tighter mb-1 tabular-nums">{value}</div>
      <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">{label}</div>
    </div>
  );
}

function StatusRow({ label, value, total, color }: any) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[10px] font-bold uppercase tracking-tight">
         <span className="text-zinc-500 truncate max-w-[150px]">{label || 'Unassigned'}</span>
         <span className="text-zinc-900 dark:text-white">{value} items</span>
      </div>
      <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
         <div className={cn("h-full rounded-full transition-all duration-1000", color)} style={{ width: `${percentage}%` }}></div>
      </div>
    </div>
  );
}
