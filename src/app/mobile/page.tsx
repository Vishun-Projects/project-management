import { getUser, getProjects, getTasks, getLogs } from "@/app/actions";
import { Task } from "@/types";
import { AlertTriangle, Clock, CheckCircle2, FileText, ChevronRight } from "lucide-react";
import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import Link from "next/link";

export default async function MobileDashboardPage() {
  const user = await getUser();
  const projects = await getProjects() || [];
  const tasks = await getTasks() || [];
  const logs = await getLogs() || [];

  const criticalBugs = tasks.filter((t: Task) => t.type === 'Bug' && t.priority === 'Critical' && t.status !== 'Done');
  const myTasks = tasks.filter((t: any) => t.assignee_id === user?.id && t.status !== 'Done').slice(0, 3);
  
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const overdueCount = tasks.filter((t: any) => t.due_date && new Date(t.due_date) < startOfToday && t.status !== 'Done').length;
  const activeSprintsCount = projects.length; // Placeholder for actual sprint logic

  const recentLogs = logs.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* 1. Alert Banner */}
      {criticalBugs.length > 0 && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl p-4 flex items-center gap-3 animate-pulse">
          <div className="bg-red-500 p-2 rounded-full">
            <AlertTriangle className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-red-900 dark:text-red-100">System Alert</p>
            <p className="text-xs text-red-700 dark:text-red-400">{criticalBugs.length} Critical blockers detected</p>
          </div>
          <ChevronRight className="h-5 w-5 ml-auto text-red-300" />
        </div>
      )}

      {/* 2. My Focus Today */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">My Focus Today</h3>
        <div className="flex flex-wrap gap-2">
          {myTasks.length > 0 ? myTasks.map(task => (
            <div key={task.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-full flex items-center gap-2 shadow-sm">
              <div className={task.type === 'Bug' ? 'w-2 h-2 rounded-full bg-red-500' : 'w-2 h-2 rounded-full bg-blue-500'} />
              <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate max-w-[120px]">{task.title}</span>
            </div>
          )) : (
            <p className="text-xs text-zinc-500 italic">No tasks assigned to you today.</p>
          )}
        </div>
      </section>

      {/* 3. KPI Stat Pills */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-zinc-100 dark:bg-zinc-900 p-3 rounded-2xl text-center">
          <p className="text-[10px] font-bold text-zinc-500 uppercase">Open</p>
          <p className="text-lg font-bold text-zinc-900 dark:text-white">{tasks.filter(t => t.status !== 'Done').length}</p>
        </div>
        <div className="bg-zinc-100 dark:bg-zinc-900 p-3 rounded-2xl text-center">
          <p className="text-[10px] font-bold text-zinc-500 uppercase">Overdue</p>
          <p className="text-lg font-bold text-red-500">{overdueCount}</p>
        </div>
        <div className="bg-zinc-100 dark:bg-zinc-900 p-3 rounded-2xl text-center">
          <p className="text-[10px] font-bold text-zinc-500 uppercase">Sprints</p>
          <p className="text-lg font-bold text-emerald-500">{activeSprintsCount}</p>
        </div>
      </div>

      {/* 4. Critical Bugs Feed */}
      <section>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Critical Bugs</h3>
          <Link href="/tasks?type=Bug&priority=Critical" className="text-[10px] font-bold text-blue-600 uppercase">View All</Link>
        </div>
        <div className="space-y-3">
          {criticalBugs.slice(0, 4).map(bug => (
            <MobileCard key={bug.id} accentColor="#ef4444" className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono text-zinc-400 mb-1">{bug.id}</p>
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 line-clamp-1">{bug.title}</p>
              </div>
              <MobileBadge variant="danger">Critical</MobileBadge>
            </MobileCard>
          ))}
          {criticalBugs.length === 0 && (
            <MobileCard className="text-center py-6">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-50" />
              <p className="text-xs text-zinc-500">No critical bugs. Great job!</p>
            </MobileCard>
          )}
        </div>
      </section>

      {/* 5. Activity Stream */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Recent Activity</h3>
        <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
          {recentLogs.map((log, index) => (
            <div key={log.id} className={cn(
              "p-4 flex gap-3 items-start",
              index !== recentLogs.length - 1 && "border-bottom border-zinc-100 dark:border-zinc-900"
            )}>
              <div className="mt-0.5">
                {log.type === 'error' ? <AlertTriangle className="h-4 w-4 text-red-500" /> : 
                 log.type === 'success' ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : 
                 <FileText className="h-4 w-4 text-zinc-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 line-clamp-2">{log.message}</p>
                <p className="text-[9px] text-zinc-500 mt-1 uppercase">{new Date(log.created_at).toLocaleTimeString()}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
