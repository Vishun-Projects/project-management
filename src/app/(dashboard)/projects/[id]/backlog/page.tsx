import { getTasks, getProject } from "@/app/actions";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import { Bug, Sparkles, Wrench, FileText, MoreVertical, Search, FilterX } from "lucide-react";
import Link from "next/link";

export const dynamic = 'force-dynamic';

export default async function ProjectBacklogPage({ 
  params,
  searchParams
}: { 
  params: Promise<{ id: string }>,
  searchParams: Promise<{ q?: string }>
}) {
  const { id } = await params;
  const { q } = await searchParams;
  
  const project = await getProject(id);
  if (!project) notFound();

  const allTasks = await getTasks(project.id);
  const query = (q || '').toLowerCase();
  
  const tasks = allTasks.filter((t: any) => 
    t.title.toLowerCase().includes(query) || 
    t.short_id.toLowerCase().includes(query)
  );

  const getIconForType = (type: string) => {
    switch (type) {
      case 'Bug': return <Bug className="w-3.5 h-3.5 text-red-600" />;
      case 'Feature': return <Sparkles className="w-3.5 h-3.5 text-purple-600" />;
      case 'Chore': return <Wrench className="w-3.5 h-3.5 text-zinc-600" />;
      default: return <FileText className="w-3.5 h-3.5 text-blue-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Backlog Filters */}
      <div className="flex items-center justify-between pb-2">
        <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-900 dark:text-white">
          Project Issues <span className="text-zinc-400 ml-2 font-mono text-xs">({tasks.length})</span>
        </h3>
        <form className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
            <input 
              name="q"
              defaultValue={q || ''}
              placeholder="Filter issues..." 
              className="pl-9 pr-4 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-[10px] font-bold uppercase tracking-normal focus:ring-primary focus:border-primary w-48 transition-all"
            />
          </div>
          {q && (
            <Link href="?" className="text-[10px] font-bold text-zinc-400 hover:text-zinc-600 flex items-center gap-1">
              <FilterX className="w-3 h-3" /> Clear
            </Link>
          )}
        </form>
      </div>

      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800">
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Type</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Key</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Summary</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Priority</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Status</th>
                <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-zinc-500 italic">
                    No issues found in this project.
                  </td>
                </tr>
              ) : (
                tasks.map((task: any) => (
                  <tr key={task.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors group cursor-pointer">
                    <td className="px-6 py-4">
                      {getIconForType(task.type)}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] font-bold text-zinc-400 tabular-nums uppercase whitespace-nowrap">
                        {task.short_id}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-primary transition-colors">
                        {task.title}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          task.priority === 'Critical' ? 'bg-red-500' :
                          task.priority === 'High' ? 'bg-amber-500' : 'bg-zinc-300'
                        )} />
                        <span className="text-[10px] font-bold text-zinc-500 uppercase">{task.priority}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[10px]">
                      <span className={cn(
                        "px-2 py-0.5 rounded-md font-bold uppercase tracking-tight",
                        task.status === 'Done' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' :
                        task.status === 'In Progress' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                        'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                      )}>
                        {task.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-xs font-bold text-zinc-400 tabular-nums">
                        {task.story_points || 0}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
