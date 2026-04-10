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

export default async function DashboardPage() {
  const user = await getUser();
  const projects = await getProjects() || [];
  const tasks = await getTasks() || [];
  const logs = await getLogs() || [];

  const myTasks = tasks.filter((t: Task) => t.assignee === user?.email);
  const overdueTasks = myTasks.filter((t: Task) => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'Done');
  const todayTasks = myTasks.filter((t: Task) => {
    if (!t.due_date) return false;
    const d = new Date(t.due_date);
    const today = new Date();
    return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear() && t.status !== 'Done';
  });

  const activeProjects = projects.filter((p: any) => p.status === 'Active').slice(0, 3);
  const recentLogs = logs.slice(0, 4);
  return (
    <div className="space-y-6">
      {/* Header & KPI Bar */}
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Dashboard Overview
          </h2>
          <p className="text-sm text-zinc-500">
            Sprint Status: <span className="text-primary font-medium">Active</span> • Last commit 2m ago
          </p>
        </div>
        <div className="flex space-x-2">
          <button className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm font-semibold rounded hover:bg-white dark:hover:bg-zinc-900 transition-colors ">
            Export Report
          </button>
          <button className="px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded hover:opacity-90 transition-opacity shadow-sm">
            New Ticket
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
                {overdueTasks.length} ACTION ITEMS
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
        <div className="col-span-12 lg:col-span-5 space-y-6">
          <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-5 ">
            <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400 mb-6">Active Sprints</h3>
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
              )) : (
                <p className="text-xs text-zinc-500 p-2">No active sprints found.</p>
              )}
            </div>
          </section>

          {/* AI Insight Panel */}
          <section className="bg-zinc-900 dark:bg-zinc-800 border border-zinc-800 dark:border-zinc-700 text-white rounded-md p-6 relative overflow-hidden shadow-sm">
            <div className="relative z-10">
              <div className="flex items-center space-x-2 mb-4">
                <Sparkles className="w-5 h-5 text-white animate-pulse" />
                <h3 className="text-xs font-bold uppercase tracking-normal text-white/80">Velocity Insight</h3>
              </div>
              <p className="text-sm font-bold leading-relaxed mb-6">
                Code review bottleneck detected in <span className="underline decoration-white/30 underline-offset-4">Frontend Auth Module</span>. PRs are waiting 3 days on average.
              </p>
              <button className="w-full bg-white text-zinc-900 py-2.5 rounded-md font-semibold text-[10px] uppercase tracking-normal hover:bg-zinc-200 transition-all shadow-sm active:scale-95">
                Execute Optimization Plan
              </button>
            </div>
            <Brain className="absolute -right-6 -bottom-6 w-32 h-32 text-white/5 pointer-events-none" />
          </section>
        </div>

        {/* Column 3: Activity Feed */}
        <div className="col-span-12 lg:col-span-3">
          <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-5 flex flex-col h-full ">
            <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400 mb-6">Activity Stream</h3>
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

        {/* Resource Heatmap */}
        <div className="col-span-12">
          <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-6 ">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xs font-bold uppercase tracking-normal text-zinc-400">Team Velocity Matrix</h3>
              <div className="flex space-x-6 text-[10px] font-bold text-zinc-400 uppercase tracking-normal">
                <div className="flex items-center"><span className="w-3 h-3 bg-zinc-100 dark:bg-zinc-800 rounded-sm mr-2 border border-zinc-200 dark:border-zinc-700"></span>Idle</div>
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
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 py-8 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-center text-zinc-400">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] font-bold uppercase tracking-normal">Node Alpha: Stable</span>
          </div>
        </div>
        <p className="text-[10px] font-bold uppercase tracking-normal">© 2024 Jira-Lite Agile Teams</p>
      </footer>
    </div>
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
