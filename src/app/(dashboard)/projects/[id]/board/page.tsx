import { getTasks, getProject, getProjects, getEpics } from "@/app/actions";
import { KanbanBoard } from "../../../kanban/KanbanBoard";
import { notFound } from "next/navigation";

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
  
  // Need to get the actual UUID if id is a short_id
  const project = await getProject(id);
  if (!project) notFound();

  const [tasks, projects, epics] = await Promise.all([
    getTasks(project.id), 
    getProjects(),
    getEpics(project.id)
  ]);

  const columns = COLUMNS.map((col) => ({
    ...col,
    tasks: tasks.filter((t: any) => t.column_id === col.id),
  }));

  // Map epics to match KanbanBoard expectations if needed (it expects short_id)
  const boardEpics = epics.map((e: any) => ({
    id: e.id,
    title: e.title,
    short_id: e.short_id
  }));

  return (
    <div className="h-[calc(100vh-250px)]">
      <KanbanBoard initialColumns={columns} projects={projects} epics={boardEpics} />
    </div>
  );
}
