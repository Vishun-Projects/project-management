import { getTasks, getProjects, getAllEpics } from "@/app/actions";
import { KanbanBoard } from "./KanbanBoard";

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
  const [tasks, projects, epics] = await Promise.all([
    getTasks(), 
    getProjects(),
    getAllEpics()
  ]);

  const columns = COLUMNS.map((col) => ({
    ...col,
    tasks: tasks.filter((t: any) => t.column_id === col.id),
  }));

  return <KanbanBoard initialColumns={columns} projects={projects} epics={epics} />;
}
