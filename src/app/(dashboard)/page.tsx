import { 
  ArrowRight, 
  AlertTriangle, 
  Calendar, 
  ChevronRight, 
  Sparkles, 
  Brain, 
  FileText, 
  Bug, 
  CheckCircle2 
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getUser, getProjects, getTasks, getLogs } from "@/app/actions";
import { Task, Project } from "@/types";
import prisma from "@/lib/prisma";
import dynamic from "next/dynamic";

const ActiveCycles = dynamic(() => import("@/components/dashboard/ActiveCycles").then(mod => mod.ActiveCycles), {
  loading: () => <div className="h-48 bg-muted/20 animate-pulse rounded-md" />
});

const WorkloadMap = dynamic(() => import("@/components/dashboard/WorkloadMap").then(mod => mod.WorkloadMap), {
  loading: () => <div className="h-32 bg-muted/20 animate-pulse rounded-md" />
});

export default async function DashboardPage() {
  const user = await getUser();
  const projects = await getProjects() || [];
  const tasks = await getTasks() || [];
  const logs = await getLogs() || [];

  const activeProjects = projects.filter((p: any) => p.status === 'Active');
  const criticalBugs = tasks.filter((t: Task) => t.type === 'Bug' && t.priority === 'Critical' && t.status !== 'Done');
  const upcomingReleases = (await (prisma as any).release.findMany({ 
    where: { status: 'RC' }, 
    take: 3, 
    orderBy: { releaseDate: 'asc' } 
  })) || [];

  const recentLogs = logs.slice(0, 4);

  // New overdue/today logic
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  const overdueTasks = tasks.filter((t: any) => 
    t.due_date && new Date(t.due_date) < startOfToday && t.status !== 'Done'
  );
  const todayTasks = tasks.filter((t: any) => 
    t.due_date && 
    new Date(t.due_date).toDateString() === startOfToday.toDateString() && 
    t.status !== 'Done'
  );

  // Mock PRs and Mentions for high-fidelity feel
  const myPRs = [
    { id: 1, title: 'feat: add ai diagnostics', status: 'In Review', repo: 'jira-lite' },
    { id: 2, title: 'fix: auth lockout logic', status: 'Changes Requested', repo: 'jira-lite-api' }
  ];

  const myMentions = [
    { id: 1, from: 'sarah@example.com', text: 'Can you check the PR #123?', time: '2h ago' },
    { id: 2, from: 'mike@example.com', text: 'Blocked by backend schema change', time: '5h ago' }
  ];

  return (
    <div className="space-y-6">
      {/* Header & KPI Bar */}
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
            Command Center
          </h2>
          <div className="flex items-center gap-3 mt-4 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> {activeProjects.length} Active Workspaces</span>
            <span className="text-zinc-300">|</span>
            <span className="flex items-center gap-1.5 text-red-500"><AlertTriangle className="w-3 h-3" /> {criticalBugs.length} Critical Bugs</span>
          </div>
        </div>
        <div className="flex space-x-3">
          <Link href="/reports" className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-white dark:hover:bg-zinc-900 transition-all shadow-sm">
            View Analytics
          </Link>
          <button className="px-4 py-2 bg-primary text-white text-[10px] font-bold uppercase tracking-widest rounded-lg hover:opacity-90 transition-all shadow-xl shadow-primary/10">
            System Overdrive
          </button>
        </div>
      </div>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-12 gap-6">
        {/* Column 1: Personal Summary */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-5 flex flex-col h-full ">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400">
                Personal Summary
              </h3>
              <span className="text-[10px] bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-0.5 rounded-full font-bold">
                {overdueTasks.length} TASKS
              </span>
            </div>
            <div className="space-y-6">
              <div>
                <p className="text-[10px] font-bold text-red-500 uppercase mb-3 tracking-normal">Overdue</p>
                <div className="space-y-3">
                  {overdueTasks.length > 0 ? overdueTasks.map((t: any) => (
                    <div key={t.id} className="p-3 bg-red-50 dark:bg-red-950/20 border-l-4 border-red-500 rounded-r-lg flex justify-between items-start transition-all hover:translate-x-1">
                      <div>
                        <h4 className="text-sm font-bold text-zinc-900 dark:text-white">{t.title}</h4>
                        <p className="text-xs text-red-600 dark:text-red-400 font-medium">Due: {new Date(t.due_date).toLocaleDateString()}</p>
                      </div>
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                    </div>
                  )) : (
                    <p className="text-xs text-zinc-500">No overdue tasks.</p>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-zinc-400 uppercase mb-3 tracking-normal">Today</p>
                <div className="space-y-3">
                  {todayTasks.length > 0 ? todayTasks.map((t: any) => (
                    <div key={t.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/50 border-l-4 border-primary rounded-r-lg flex justify-between items-start transition-all hover:translate-x-1">
                      <div>
                        <h4 className="text-sm font-bold text-zinc-900 dark:text-white">{t.title}</h4>
                        <p className="text-xs text-zinc-500 font-medium">Due Today</p>
                      </div>
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                  )) : (
                    <p className="text-xs text-zinc-500">No tasks due today.</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Column 2: Project Health */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
          <ActiveCycles projects={projects} />

          {/* AI Insight Panel */}
          <section className="bg-zinc-900 dark:bg-zinc-800 border border-zinc-800 dark:border-zinc-700 text-white rounded-md p-6 relative overflow-hidden shadow-sm flex-1">
            <div className="relative z-10 h-full flex flex-col">
              <div className="flex items-center space-x-2 mb-4">
                <Sparkles className="w-5 h-5 text-white animate-pulse" />
                <h3 className="text-xs font-bold uppercase tracking-normal text-white/80">Speed Insight</h3>
              </div>
              <p className="text-sm font-bold leading-relaxed mb-6 flex-1">
                Code review bottleneck detected in <span className="underline decoration-white/30 underline-offset-4">Frontend Auth Module</span>. PRs are waiting 3 days on average.
              </p>
              <button className="w-full bg-white text-zinc-900 py-2.5 rounded-md font-semibold text-[10px] uppercase tracking-normal hover:bg-zinc-200 transition-all shadow-sm active:scale-95 mt-auto">
                Fix Bottlenecks
              </button>
            </div>
            <Brain className="absolute -right-6 -bottom-6 w-32 h-32 text-white/5 pointer-events-none" />
          </section>
        </div>

        {/* Column 3: Activity Feed */}
        <div className="col-span-12 lg:col-span-3 h-full">
          <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-5 flex flex-col h-full ">
            <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400 mb-6 font-mono">Recent Activity</h3>
            <div className="space-y-6 flex-1">
              {recentLogs.length > 0 ? recentLogs.map((log: any) => (
                <ActivityItem
                  key={log.id}
                  title={log.message}
                  time={new Date(log.created_at).toLocaleString()}
                  icon={log.type === 'error' ? AlertTriangle : log.type === 'success' ? CheckCircle2 : FileText}
                  status={log.type === 'success' ? 'online' : null}
                />
              )) : (
                <p className="text-xs text-zinc-500">No recent activity.</p>
              )}
            </div>
            <button className="mt-8 text-[10px] font-bold text-primary uppercase text-center w-full border-t border-zinc-100 dark:border-zinc-800 pt-5 hover:underline tracking-normal">
              View All Activity
            </button>
          </section>
        </div>

        {/* New: PRs & Mentions Block */}
        <div className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-5">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400 font-mono">PRs to Review</h3>
                <span className="text-[10px] font-black text-primary uppercase">{myPRs.length} OPEN</span>
              </div>
              <div className="space-y-3">
                {myPRs.map(pr => (
                  <div key={pr.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 transition-all cursor-pointer group">
                    <div className="flex justify-between items-start">
                      <p className="text-sm font-bold text-zinc-900 dark:text-white leading-tight group-hover:text-primary transition-colors">{pr.title}</p>
                      <span className="text-[9px] font-black text-zinc-400 uppercase">{pr.repo}</span>
                    </div>
                    <p className="text-[10px] font-bold text-amber-500 uppercase mt-2">{pr.status}</p>
                  </div>
                ))}
              </div>
           </section>

           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-5">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400 font-mono">Mentions</h3>
                <span className="text-[10px] font-black text-primary uppercase">{myMentions.length} NEW</span>
              </div>
              <div className="space-y-3">
                {myMentions.map(m => (
                  <div key={m.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 transition-all cursor-pointer">
                    <div className="flex justify-between">
                      <p className="text-[10px] font-black text-zinc-900 dark:text-white uppercase">{m.from}</p>
                      <span className="text-[9px] font-bold text-zinc-400 uppercase">{m.time}</span>
                    </div>
                    <p className="text-xs text-zinc-500 font-medium mt-1 line-clamp-1">"{m.text}"</p>
                  </div>
                ))}
              </div>
           </section>
        </div>

        {/* Column 3: Upcoming Releases (to fill the space) */}
        <div className="col-span-12 lg:col-span-4">
           <section className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md p-5 h-full">
              <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400 mb-6 font-mono">Upcoming Releases</h3>
              <div className="space-y-4">
                {upcomingReleases.map((r: any) => (
                  <div key={r.id} className="flex items-center gap-4">
                    <div className="h-10 w-10 shrink-0 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 flex items-center justify-center font-bold text-zinc-400 text-xs">
                      {r.version.split('.')[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-zinc-900 dark:text-white truncate uppercase tracking-tight">v{r.version}</p>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase">{new Date(r.releaseDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
                {upcomingReleases.length === 0 && <p className="text-xs text-zinc-500 italic">No pending releases.</p>}
              </div>
           </section>
        </div>

        {/* Resource Heatmap */}
        <div className="col-span-12">
          <WorkloadMap />
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 py-8 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-center text-zinc-400">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] font-bold uppercase tracking-normal">System: Stable</span>
          </div>
        </div>
        <p className="text-[10px] font-bold uppercase tracking-normal">© 2024 Jira-Lite</p>
      </footer>
    </div>
  );
}

function ActivityItem({ title, time, icon: Icon, status }: { title: string, time: string, icon: any, status?: string | null }) {
  return (
    <div className="flex space-x-4 items-start group">
      <div className="relative shrink-0">
        <div className="h-10 w-10 rounded-md bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center transition-colors group-hover:border-primary">
          <Icon className="w-4 h-4 text-zinc-500 group-hover:text-primary" />
        </div>
        {status === 'online' && (
          <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-zinc-900 rounded-full"></div>
        )}
      </div>
      <div>
        <p className="text-xs text-zinc-900 dark:text-white font-bold leading-tight group-hover:text-primary transition-colors">
          {title}
        </p>
        <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-tighter mt-1">{time}</p>
      </div>
    </div>
  );
}
