import { 
  ArrowLeft, 
  Settings, 
  MoreHorizontal, 
  Clock, 
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Link as LinkIcon,
  ChevronRight,
  FileText,
  GitBranch
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { getProject, getEpics, getProjectAssignments, getTeamMembers, getTasks } from "@/app/actions";
import { Project, Epic, User } from "@/types";
import { notFound } from "next/navigation";
import CreateEpicModal from "../CreateEpicModal";
import AssignMemberModal from "../AssignMemberModal";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProject(id);
  
  if (!project) {
    notFound();
  }

  // Blazing Fast: Fetch all independent data in parallel
  const [epics, assignments, allUsers, tasks] = await Promise.all([
    getEpics(project.id),
    getProjectAssignments(project.id),
    getTeamMembers(),
    getTasks(project.id, 'summary')
  ]);
  
  const projectId = project.short_id || id.toUpperCase();

  // Basic stats logic mapping to newly fetched summary tasks
  const completedTaskCount = tasks?.filter((t: any) => t.status === 'Done').length || 0;
  const totalTaskCount = tasks?.length || 0;
  const completionPercentage = totalTaskCount > 0 ? Math.round((completedTaskCount / totalTaskCount) * 100) : 0;

  const openBugs = tasks?.filter((t: any) => t.type === 'Bug' && t.status !== 'Done').length || 0;
  const openFeatures = tasks?.filter((t: any) => t.type === 'Feature' && t.status !== 'Done').length || 0;
  const openChores = tasks?.filter((t: any) => t.type === 'Chore' && t.status !== 'Done').length || 0;


  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Grid Layout */}
      <div className="grid grid-cols-12 gap-8">
        {/* Main Stats Column */}
        <div className="col-span-12 lg:col-span-8 space-y-8">
           <div className="grid grid-cols-3 gap-6">
              <StatCard label="Priority" value={project.priority || "MEDIUM"} sub="Allocation Level" color={project.priority_color} />
              <StatCard label="Resources" value={totalTaskCount.toString()} sub="Assigned Tasks" />
              <StatCard label="Timeline" value={`${completionPercentage}%`} sub="Units Completed" />
           </div>

           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-8 ">
              <div className="flex justify-between items-end mb-8 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                 <h3 className="text-xs font-semibold uppercase tracking-normal text-zinc-400 flex items-center gap-3">
                   <Clock className="w-4 h-4" />
                   Active Sprints & Epics
                 </h3>
                 <CreateEpicModal projectId={project.id} />
              </div>
              <div className="space-y-8">
                {epics.map((epic: Epic) => {
                  const epicTasks = epic.tasks || [];
                  const eTotal = epicTasks.length;
                  const eDone = epicTasks.filter((t: any) => t.status === 'Done').length;
                  const ePct = eTotal > 0 ? Math.round((eDone / eTotal) * 100) : 0;
                  return (
                    <div key={epic.id} className="relative group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                           <span className="text-[10px] font-bold text-zinc-400 tabular-nums uppercase border border-zinc-200 dark:border-zinc-800 px-2 flex items-center rounded h-5 group-hover:border-primary group-hover:text-primary transition-colors">{epic.short_id}</span>
                           <h4 className="text-xs font-semibold uppercase tracking-normal text-zinc-900 dark:text-white">{epic.title}</h4>
                        </div>
                        <span className="text-[10px] font-bold text-zinc-400 tabular-nums">{ePct}% Complete</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 font-medium mb-3">{epic.description}</p>
                      <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${ePct}%` }} />
                      </div>
                    </div>
                  );
                })}
                {epics.length === 0 && (
                  <div className="text-center py-10">
                     <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">No big features defined for this project.</p>
                  </div>
                )}
              </div>
           </section>

           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-8">
              <h3 className="text-xs font-semibold uppercase tracking-normal text-zinc-400 mb-8 border-b border-zinc-100 dark:border-zinc-800 pb-4 flex items-center gap-3">
                <FileText className="w-4 h-4" />
                Project Activity
              </h3>
              <div className="space-y-6">
                {(tasks || []).slice(0, 4).map((task: any) => (
                  <div key={task.id} className="flex gap-4 items-start group">
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-primary transition-colors">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {task.assignee || 'Unknown User'} updated ticket <span className="text-primary">{task.short_id}</span>
                      </p>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight mt-1">
                        Status changed to {task.status} • {new Date(task.created_at || Date.now()).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
                {!tasks?.length && (
                   <p className="text-xs text-zinc-500">No recent activity found.</p>
                )}
              </div>
           </section>
        </div>

        {/* Side Panel: Links & Meta */}
        <div className="col-span-12 lg:col-span-4 space-y-8">
           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400">Team Allocation</h3>
                 <AssignMemberModal projectId={project.id} users={allUsers} />
              </div>
              <div className="space-y-4">
                {assignments.map((assignment: any) => {
                  const u = assignment.users;
                  return (
                    <div key={u.id} className="flex items-center justify-between">
                       <div className="flex items-center gap-3">
                         {u.img_url ? (
                           <img src={u.img_url} alt={u.name} className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-800" />
                         ) : (
                           <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">
                             {u.name.substring(0, 2)}
                           </div>
                         )}
                         <div>
                           <p className="text-xs font-semibold text-zinc-900 dark:text-white">{u.name}</p>
                           <p className="text-[10px] text-zinc-500 font-medium">{assignment.role}</p>
                         </div>
                       </div>
                    </div>
                  );
                })}
                {assignments.length === 0 && (
                   <p className="text-xs text-zinc-500">No members provisioned.</p>
                )}
              </div>
           </section>

           <section className="bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6  ring-1 ring-inset ring-black/5">
              <h3 className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400 mb-6">Issue Distribution</h3>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase mb-2">
                    <span className="text-zinc-500">Open Bugs</span>
                    <span className="text-zinc-900 dark:text-zinc-100">{openBugs}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500" style={{ width: `${Math.min(100, (openBugs / (totalTaskCount || 1)) * 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase mb-2">
                    <span className="text-zinc-500">Features</span>
                    <span className="text-zinc-900 dark:text-zinc-100">{openFeatures}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${Math.min(100, (openFeatures / (totalTaskCount || 1)) * 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase mb-2">
                    <span className="text-zinc-500">Chores</span>
                    <span className="text-zinc-900 dark:text-zinc-100">{openChores}</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: `${Math.min(100, (openChores / (totalTaskCount || 1)) * 100)}%` }} />
                  </div>
                </div>
              </div>
           </section>

           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6">
              <h3 className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400 mb-6">Repository Sync</h3>
              <div className="space-y-4">
                 <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center justify-between mb-3">
                       <div className="flex items-center gap-2">
                          <LinkIcon className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 truncate max-w-[150px]">
                            {project.repository_url || "Not connected"}
                          </span>
                       </div>
                       <Badge variant="outline" className="text-[9px] font-bold bg-emerald-500/10 text-emerald-500 border-emerald-500/20 px-2 py-0">SYNCED</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Active Branch</p>
                          <div className="flex items-center gap-1.5">
                             <GitBranch className="w-3 h-3 text-zinc-400" />
                             <span className="text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">main</span>
                          </div>
                       </div>
                       <div>
                          <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Last Commit</p>
                          <p className="text-[10px] font-semibold text-zinc-700 dark:text-zinc-300 truncate">
                            {project.status === 'Completed' ? `Final sync for ${project.short_id}` : `Active dev session: ${project.short_id}`}
                          </p>
                       </div>
                    </div>
                 </div>
                 <button className="w-full py-2 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors">
                    Sync Repository
                 </button>
              </div>
           </section>

           <div className="bg-primary text-primary-foreground rounded-lg p-6 shadow-md relative overflow-hidden">
             <div className="relative z-10">
                <h4 className="text-[10px] font-semibold uppercase tracking-normal opacity-80 mb-2">Project Health</h4>
                <p className="text-sm font-bold leading-relaxed">
                  {completionPercentage === 100 
                    ? "Node optimization completed. All deployment parameters verified."
                    : completionPercentage > 50 
                    ? "Deployment is proceeding within expected tolerances. Maintain current trajectory."
                    : "Initial synchronization in progress. Monitor resource allocation closely."}
                </p>
             </div>
             <MoreHorizontal className="absolute -right-4 -bottom-4 w-24 h-24 opacity-10 pointer-events-none" />
           </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub }: any) {
  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 rounded-lg group hover:border-primary transition-all">
      <span className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400 group-hover:text-primary transition-colors">{label}</span>
      <div className="text-3xl font-semibold text-zinc-900 dark:text-white tracking-tighter mt-1">{value}</div>
      <p className="text-[10px] text-zinc-500 font-bold uppercase mt-1 tracking-tighter opacity-70">{sub}</p>
    </div>
  );
}

function TimelineItem({ title, time, desc, status }: any) {
  return (
    <div className="flex gap-4 relative">
      <div className="flex flex-col items-center">
        <div className={cn(
          "h-8 w-8 rounded-md border flex items-center justify-center transition-all z-10",
          status === 'completed' 
            ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-500" 
            : "bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-300"
        )}>
          {status === 'completed' ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
        </div>
        <div className="flex-1 w-px bg-zinc-100 dark:bg-zinc-800 my-2"></div>
      </div>
      <div className="pb-8">
        <div className="flex items-center gap-3">
          <h4 className={cn("text-xs font-semibold uppercase tracking-normal", status === 'completed' ? "text-zinc-900 dark:text-white" : "text-zinc-400")}>{title}</h4>
          <span className="text-[10px] font-bold text-zinc-400 tabular-nums">{time}</span>
        </div>
        <p className="text-xs text-zinc-500 font-medium mt-2 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function AssetLink({ icon: Icon, label, color }: any) {
  return (
    <button className={cn(
      "w-full flex items-center justify-between p-3 rounded-lg border transition-all hover:active:scale-95 group",
      color === 'red' ? "border-red-100 dark:border-red-900/30 bg-red-50/30 hover:bg-red-50" : "border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-800 hover:border-primary"
    )}>
      <div className="flex items-center gap-3">
        <Icon className={cn("w-3.5 h-3.5", color === 'red' ? "text-red-500" : "text-zinc-400 group-hover:text-primary transition-colors")} />
        <span className={cn("text-[10px] font-semibold uppercase tracking-normal", color === 'red' ? "text-red-700 dark:text-red-400" : "text-zinc-600 dark:text-zinc-300 group-hover:text-primary transition-colors")}>{label}</span>
      </div>
      <ChevronRight className="w-3.5 h-3.5 text-zinc-300 group-hover:text-primary transition-colors" />
    </button>
  );
}
