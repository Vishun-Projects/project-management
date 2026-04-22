import { getTasks, getUser } from "@/app/actions";
import { MobileKanbanBoard } from "@/components/mobile/MobileKanbanBoard";

export const dynamic = 'force-dynamic';

const COLUMNS = [
  { id: "backlog", name: "Backlog" },
  { id: "todo", name: "To Do" },
  { id: "inprogress", name: "In Progress" },
  { id: "review", name: "Review" },
  { id: "qatesting", name: "QA" },
  { id: "done", name: "Done" },
];

export default async function MobileKanbanPage() {
  const [tasks, userContext] = await Promise.all([
    getTasks(), 
    getUser()
  ]);

  const user = userContext?.profile || userContext;

  const columns = COLUMNS.map((col) => ({
    ...col,
    tasks: tasks.filter((t: any) => t.column_id === col.id),
  }));

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end mb-2">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Kanban
        </h2>
      </div>
      
      <MobileKanbanBoard initialColumns={columns} myUserId={user?.id} />
    </div>
  );
}
