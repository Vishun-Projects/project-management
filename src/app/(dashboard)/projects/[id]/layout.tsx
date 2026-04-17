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
import { Badge } from '@/components/ui/badge';
import { ProjectSettings } from "./ProjectSettings";

export default async function ProjectLayout({ 
  children, 
  params 
}: { 
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  
  // Dramatically optimized: Removed unnecessary global fetches (health, milestone) to speed up all project tabs
  const project = await getProject(id);
  
  if (!project) {
    notFound();
  }

  const projectId = project.short_id || id.toUpperCase();
  const projectNameSlug = projectId.toLowerCase();

  return (
    <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      {/* Streamlined Detail Header - Minimalist Style */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-4 pt-2">
        <div className="space-y-1.5">
          <Link 
            href="/projects" 
            className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Projects
          </Link>
          <div className="flex items-center gap-3 pt-1">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
              {project.name}
            </h2>
            <Badge variant="outline" className={cn(
              "text-[9px] font-bold px-2 py-0 border-zinc-200 dark:border-zinc-800",
              project.status === 'Active' ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" : "bg-zinc-50 dark:bg-zinc-900 text-zinc-500"
            )}>
              {project.status || 'STATUS PENDING'}
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <ProjectSettings project={project as any} />
          <button className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest shadow-sm hover:opacity-90 active:scale-95 transition-all">
            Share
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
