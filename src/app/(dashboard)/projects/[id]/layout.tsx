import { 
  ArrowLeft, 
  Settings, 
  Link as LinkIcon,
  Activity, 
  Calendar, 
  GitBranch, 
  ShieldCheck 
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getProject, getProjectAssignments, getWorkspaceHealth, getNearestMilestone } from '@/app/actions';
import { notFound } from "next/navigation";
import { ProjectTabs } from "./ProjectTabs";
import { Badge } from '@/components/ui/Badge';
import { ProjectSettings } from "./ProjectSettings";

export default async function ProjectLayout({ 
  children, 
  params 
}: { 
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [project, assignments, healthData, nearestMilestone] = await Promise.all([
    getProject(id),
    getProjectAssignments(id),
    getWorkspaceHealth(id),
    getNearestMilestone(id)
  ]);
  
  if (!project) {
    notFound();
  }

  const projectId = project.short_id || id.toUpperCase();
  const projectNameSlug = projectId.toLowerCase();

  return (
    <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      {/* Detail Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 px-2">
        <div className="space-y-4">
          <Link 
            href="/projects" 
            className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-normal text-zinc-400 hover:text-primary transition-colors mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Workspaces
          </Link>
          <div className="flex items-center gap-4 flex-wrap">
            <h2 className="text-3xl font-semibold tracking-tighter text-zinc-900 dark:text-white uppercase leading-none">
              {project.name}
            </h2>
            <span className={cn(
              "px-3 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-normal ring-1 ring-inset",
              project.status === 'Active' ? "bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 ring-zinc-500/20"
            )}>
              {project.status || 'STATUS PENDING'}
            </span>
            <div className="flex items-center space-x-2 bg-zinc-100 dark:bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[10px] font-bold text-zinc-500 transition-colors hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
              <LinkIcon className="w-3 h-3" />
              <span>{project.repository_url || "Repository Not Linked"}</span>
            </div>
            {project.tech_stack && project.tech_stack.map((tag: string, i: number) => (
              <span key={i} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[10px] font-bold text-zinc-500 bg-white dark:bg-zinc-950 uppercase tracking-normal">
                {tag}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <div className="px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
              <ShieldCheck className={cn("w-3.5 h-3.5 transition-colors", healthData.color)} />
              <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">Health</span>
              <span className={cn("text-[11px] font-bold uppercase transition-all", healthData.color)}>{healthData.status}</span>
              <span className="text-[11px] font-bold text-zinc-400">| {healthData.health}%</span>
            </div>

            {nearestMilestone && (
              <div className="px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center gap-2 group hover:border-primary transition-all">
                <Calendar className="w-3.5 h-3.5 text-primary group-hover:animate-pulse" />
                <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">Next Milestone</span>
                <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 uppercase">{nearestMilestone.title}</span>
                <Badge variant="outline" className={cn(
                  "text-[10px] font-bold px-2 py-0 border-primary/20",
                  nearestMilestone.daysRemaining < 3 ? "bg-red-500/10 text-red-500 border-red-500/20" : "bg-primary/5 text-primary"
                )}>
                  {nearestMilestone.daysRemaining}d
                </Badge>
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-3 mt-8 md:mt-0">
          <ProjectSettings project={project as any} />
          <button className="bg-primary text-primary-foreground px-6 py-2.5 rounded-md text-[10px] font-semibold uppercase tracking-widest shadow-sm hover:opacity-90 active:scale-95 transition-all">
            Share Project
          </button>
        </div>
      </div>

      <div className="px-2">
        <ProjectTabs projectId={projectNameSlug} />
      </div>

      <div className="flex-1 px-2 relative min-h-[500px]">
        {children}
      </div>
    </div>
  );
}
