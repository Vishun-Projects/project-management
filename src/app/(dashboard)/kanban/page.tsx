import { getTasks, getProjects, getAllEpics, getUser } from "@/app/actions";
import nextDynamic from "next/dynamic";

const KanbanBoard = nextDynamic(() => import("./KanbanBoard").then(mod => mod.KanbanBoard), {
  loading: () => <div className="h-screen flex items-center justify-center bg-muted/20 animate-pulse rounded-lg font-bold text-xs uppercase tracking-widest text-zinc-400">Loading Kanban Board...</div>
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

export default async function KanbanPage() {
  const [tasks, projects, epics, userContext] = await Promise.all([
    getTasks(), 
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

  return <KanbanBoard initialColumns={columns} projects={projects} epics={epics} compactCards={settings.compactCards ?? false} />;
}
