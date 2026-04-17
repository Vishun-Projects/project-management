import { getTasks, getProjects, getAllEpics, getUser } from "@/app/actions";
import nextDynamic from "next/dynamic";
import { use } from "react";

const KanbanBoard = nextDynamic(() => import("../../../kanban/KanbanBoard").then(mod => mod.KanbanBoard), {
  loading: () => <div className="h-screen flex items-center justify-center bg-muted/20 animate-pulse rounded-lg font-bold text-xs uppercase tracking-widest text-zinc-400">Loading Project Board...</div>
});

export const dynamic = 'force-dynamic';

const COLUMNS = [
  { id: "backlog", name: "Backlog" },
  { id: "todo", name: "To Do" },
  { id: "inprogress", name: "In Progress" },
  { id: "review", name: "Review" },
  { id: "qatesting", name: "QA" },
  { id: "done", name: "Done" },
];

export default async function ProjectBoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  const [tasks, projects, epics, userContext] = await Promise.all([
    getTasks(id, true), // Summary mode for board
    getProjects(),
    getAllEpics(),
    getUser()
  ]);

  const user = userContext?.profile || userContext;
  const settings = ((user as any)?.settings as Record<string, any>) ?? {};

  const columns = COLUMNS.map((col) => ({
    ...col,
    tasks: tasks.filter((t: any) => t.column_id === col.id),
  }));

  return (
    <div className="space-y-6">
       <KanbanBoard 
        initialColumns={columns} 
        projects={projects} 
        epics={epics} 
        projectId={id}
        compactCards={settings.compactCards ?? false} 
       />
    </div>
  );
}
