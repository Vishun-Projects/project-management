"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  List, 
  LayoutGrid, 
  Search, 
  FilterX, 
  ChevronLeft, 
  ChevronRight,
  Loader2
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { projectsFetcher } from "@/lib/fetchers";
import DeleteProjectButton from "./DeleteProjectButton";
import { ProjectListSkeleton, ProjectCardSkeleton } from "./ProjectSkeleton";
import { Project } from "@/types";

interface ProjectListProps {
  initialData: (Project & { _count?: { tasks: number, epics: number } })[];
}

export function ProjectList({ initialData }: ProjectListProps) {
  const [view, setView] = useState<'list' | 'cards'>('list');
  const [searchQuery, setSearchQuery] = useState("");
  
  const { data: projects = initialData, isLoading, isRefetching } = useQuery({
    queryKey: ["projects"],
    queryFn: projectsFetcher,
    initialData,
    staleTime: 30000,
  });

  const filteredProjects = useMemo(() => {
    return projects.filter((p: any) => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (p.short_id && p.short_id.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [projects, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header & View Toggles */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Projects {isRefetching && <Loader2 className="inline w-4 h-4 animate-spin ml-2 text-zinc-400" />}
          </h2>
          <p className="text-sm text-zinc-500 font-medium">
            Manage your projects, big features, and tasks.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-zinc-100 dark:bg-zinc-900 rounded-lg p-1 shadow-inner">
            <button 
              onClick={() => setView('list')}
              className={cn("px-3 py-1.5 rounded-md flex items-center gap-2 transition-all", view === 'list' ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200")}
            >
              <List className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-normal">List</span>
            </button>
            <button 
              onClick={() => setView('cards')}
              className={cn("px-3 py-1.5 rounded-md flex items-center gap-2 transition-all", view === 'cards' ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200")}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-normal">Cards</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters Bar - Fixed to client state */}
      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-0" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="SEARCH PROJECTS..." 
            className="bg-transparent border-none pl-6 text-[10px] font-semibold uppercase tracking-normal focus:ring-0 text-zinc-600 dark:text-zinc-300 placeholder:text-zinc-400 w-full max-w-md"
          />
        </div>
        
        {searchQuery ? (
          <button 
            onClick={() => setSearchQuery("")}
            className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400 flex items-center gap-1.5 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
          >
            <FilterX className="w-3.5 h-3.5" />
            RESET FILTERS
          </button>
        ) : (
           <span className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400">ACTIVE SEARCH</span>
        )}
      </div>

      {isLoading ? (
        view === 'cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => <ProjectCardSkeleton key={i} />)}
          </div>
        ) : (
          <ProjectListSkeleton />
        )
      ) : view === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.length === 0 ? (
            <div className="col-span-full border border-zinc-200 dark:border-zinc-800 rounded-md px-6 py-12 text-center text-sm text-zinc-400 font-medium">
              No matching projects found.
            </div>
          ) : (
            filteredProjects.map((project: any) => (
              <Link 
                key={project.id}
                href={`/projects/${(project.short_id || project.id).toString().toLowerCase()}`}
                className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 hover:shadow-lg transition-all group block cursor-pointer flex flex-col items-start gap-4"
              >
                <div className="flex justify-between items-start w-full gap-2">
                  <div className="flex flex-col gap-1.5">
                     <span className={cn(
                       "px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-widest max-w-max",
                       project.status === "In Progress" ? "bg-zinc-100 dark:bg-zinc-900/30 text-zinc-700 dark:text-zinc-400" :
                       project.status === "Active" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400" :
                       "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                     )}>
                       {project.status}
                     </span>
                     <span className="text-zinc-900 dark:text-white font-bold leading-tight group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors">
                       {project.name}
                     </span>
                  </div>
                  <DeleteProjectButton 
                    projectId={project.id} 
                    projectName={project.name} 
                    disabled={project._count && (project._count.tasks > 0 || project._count.epics > 0)}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-tighter">
                     #{project.short_id || project.id.slice(0, 8)}
                  </span>
                  <span className="text-zinc-300 dark:text-zinc-700">•</span>
                  <div className="flex items-center gap-1.5">
                    <div className={cn("h-1.5 w-1.5 rounded-full shadow-sm", project.priority_color || 'bg-zinc-400')}></div>
                    <span className="text-[10px] font-bold text-zinc-500 tracking-tight">
                      {project.priority} priority
                    </span>
                  </div>
                </div>

                <div className="w-full h-px bg-zinc-100 dark:bg-zinc-800/80 my-2" />

                <div className="flex w-full justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="h-6 w-6 rounded-md bg-zinc-100 dark:bg-zinc-800 overflow-hidden border border-zinc-200 dark:border-zinc-700 flex items-center justify-center">
                      {project.owner_img ? (
                        <img src={project.owner_img} className="h-full w-full object-cover" alt={project.owner} />
                      ) : (
                        <span className="text-[10px] font-bold text-zinc-500">{project.owner?.[0]}</span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                      {project.owner}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 max-w-[40%]">
                    <div className="w-20 h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div className="h-full bg-zinc-800 dark:bg-zinc-300" style={{ width: `${project.progress || 0}%` }}></div>
                    </div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      ) : (
      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden">
        <div className="grid grid-cols-6 px-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800">
          <TableHead label="Project Name" />
          <TableHead label="Status" />
          <TableHead label="Priority" />
          <TableHead label="Owner" />
          <TableHead label="Progress" />
          <span />
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {filteredProjects.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-zinc-400 font-medium">
              No matching projects found.
            </div>
          ) : (
            filteredProjects.map((project: any) => (
              <Link 
                key={project.id}
                href={`/projects/${(project.short_id || project.id).toString().toLowerCase()}`}
                className="grid grid-cols-6 px-6 py-5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all group cursor-pointer items-center border-l-4 border-transparent hover:border-zinc-900 dark:hover:border-zinc-100"
              >
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-zinc-900 dark:text-white group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors">
                    {project.name}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-tighter mt-0.5">
                    ID: #{project.short_id || project.id.slice(0, 8)}
                  </span>
                </div>
                <div>
                  <span className={cn(
                    "px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-normal",
                    project.status === "In Progress" ? "bg-zinc-100 dark:bg-zinc-900/30 text-zinc-700 dark:text-zinc-400" :
                    project.status === "Active" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400" :
                    "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                  )}>
                    {project.status}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className={cn("h-2 w-2 rounded-full shadow-sm", project.priority_color || 'bg-zinc-400')}></div>
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 tracking-tight">
                    {project.priority}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-7 w-7 rounded-lg bg-zinc-100 dark:bg-zinc-800 overflow-hidden border border-zinc-200 dark:border-zinc-700 flex items-center justify-center">
                    {project.owner_img ? (
                      <img src={project.owner_img} className="h-full w-full object-cover" alt={project.owner} />
                    ) : (
                      <span className="text-xs font-bold text-zinc-500">{project.owner?.[0]}</span>
                    )}
                  </div>
                  <span className="text-xs font-bold text-zinc-600 dark:text-zinc-300">
                    {project.owner}
                  </span>
                </div>
                <div className="flex items-center gap-5">
                  <div className="flex-1 h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden ring-1 ring-inset ring-black/5">
                    <div 
                      className="h-full bg-zinc-800 dark:bg-zinc-200 transition-all duration-1000" 
                      style={{ width: `${project.progress || 0}%` }}
                    ></div>
                  </div>
                  <span className="text-[10px] font-semibold w-8 text-right text-zinc-900 dark:text-white tabular-nums">
                    {project.progress || 0}%
                  </span>
                </div>
                <div className="justify-self-end flex items-center gap-1">
                  <DeleteProjectButton 
                    projectId={project.id} 
                    projectName={project.name} 
                    disabled={project._count && (project._count.tasks > 0 || project._count.epics > 0)}
                  />
                </div>
              </Link>
            ))
          )}
        </div>
        
        <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-normal">
            Showing {filteredProjects.length} result{filteredProjects.length !== 1 ? 's' : ''}
          </span>
          <div className="flex items-center gap-2">
            <PaginationButton icon={ChevronLeft} disabled />
            <PaginationButton label="1" active />
            <PaginationButton icon={ChevronRight} disabled />
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

function TableHead({ label }: { label: string }) {
  return (
    <span className="text-[10px] uppercase font-semibold text-zinc-400 tracking-normal">
      {label}
    </span>
  );
}

function PaginationButton({ label, icon: Icon, active, disabled }: any) {
  return (
    <button 
      disabled={disabled}
      className={cn(
        "h-8 w-8 flex items-center justify-center rounded-lg border transition-all text-[10px] font-semibold",
        active 
          ? "bg-zinc-900 dark:bg-zinc-100 border-zinc-900 dark:border-zinc-100 text-white dark:text-zinc-900" 
          : "border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600 hover:text-zinc-600",
        disabled && "opacity-30 cursor-not-allowed"
      )}
    >
      {Icon ? <Icon className="w-3.5 h-3.5" /> : label}
    </button>
  );
}
