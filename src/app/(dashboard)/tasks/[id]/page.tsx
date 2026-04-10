import { 
  ArrowLeft, 
  Clock, 
  User, 
  Tag, 
  CheckCircle2, 
  MessageSquare, 
  Send,
  MoreVertical,
  Paperclip,
  Calendar
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

import { getTask, createComment } from "@/app/actions";
import { notFound } from "next/navigation";

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await getTask(id);

  if (!task) {
    notFound();
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Task Header */}
      <div className="space-y-4">
        <Link 
          href="/kanban" 
          className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-normal text-zinc-400 hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Kanban
        </Link>
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white uppercase">
              {task.short_id}: {task.title}
            </h2>
            <div className="flex gap-4">
               <Badge label={task.projects?.name || 'Unassigned'} color="violet" />
               <Badge label={`${task.priority} Priority`} color={task.priority === 'Critical' || task.priority === 'High' ? 'red' : 'violet'} />
            </div>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-emerald-600 text-white rounded-md text-[10px] font-bold uppercase tracking-wider hover:bg-emerald-700 transition-all flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Resolve Task
            </button>
            <button className="p-2 border border-zinc-200 dark:border-zinc-800 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all">
              <MoreVertical className="w-5 h-5 text-zinc-400" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Left Column: Task Info */}
        <div className="col-span-12 lg:col-span-8 space-y-8">
          <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-8 ">
             <h3 className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400 mb-6">Task Description</h3>
             <div className="prose prose-slate dark:prose-invert max-w-none text-sm font-medium leading-relaxed space-y-4">
                <p>
                  {task.description || "No detailed description provided for this task node."}
                </p>
                {task.tags && task.tags.length > 0 && (
                  <div className="flex gap-2 mt-4">
                    {task.tags.map((tag: string) => (
                      <span key={tag} className="text-[10px] text-zinc-500 font-mono bg-zinc-100 dark:bg-zinc-900 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
             </div>
          </section>

          {/* Activity/Comments Section */}
          <section className="bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg p-8 ">
             <h3 className="text-[10px] font-semibold uppercase tracking-normal text-zinc-400 mb-8 flex items-center gap-2">
               <MessageSquare className="w-4 h-4" />
               Activity Log
             </h3>
             <div className="space-y-6">
                {task.comments && task.comments.length > 0 ? (
                  task.comments.map((comment: any) => (
                    <Comment 
                      key={comment.id}
                      user={comment.users?.name || 'Unknown User'} 
                      time={new Date(comment.created_at).toLocaleString()} 
                      text={comment.content}
                      img={comment.users?.img_url || null}
                    />
                  ))
                ) : (
                  <Comment 
                    user="System" 
                    time="Auto-generated" 
                    text={`Task ticket initialized for ${task.short_id}. Status set to ${task.status}.`}
                  />
                )}
             </div>
             {/* New Comment */}
             <form action={createComment} className="mt-8 pt-8 border-t border-zinc-200 dark:border-zinc-800 flex gap-4">
                <input type="hidden" name="taskId" value={task.id} />
                <div className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-3 flex items-center gap-3 focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                  <input name="content" required className="flex-1 bg-transparent border-none text-xs font-medium focus:ring-0 placeholder:text-zinc-400" placeholder="Add a comment to this issue..." />
                  <button type="submit" className="p-2 text-primary hover:text-primary/80 transition-colors">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
             </form>
          </section>
        </div>

        {/* Right Column: Meta */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
           <MetaBlock icon={User} label="Assignee" value={task.assignee || 'Unassigned'} img={task.assignee_img} />
           <MetaBlock icon={Clock} label="Status" value={task.status} color="violet" />
           <MetaBlock icon={Calendar} label="Due Date" value={task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No Deadline'} />
           
            <div className="bg-primary/5 border border-primary/20 p-6 rounded-lg space-y-4">
              <h4 className="text-[10px] font-semibold uppercase tracking-normal text-primary underline decoration-2 underline-offset-4">Agile Workflow</h4>
              <p className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Ensure this {task.type || "ticket"} meets the Definition of Done before moving to QA Testing.
              </p>
            </div>
        </div>
      </div>
    </div>
  );
}

function Badge({ label, color }: { label: string; color: 'violet' | 'red' }) {
  return (
    <span className={cn(
      "px-3 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-normal  ring-1 ring-inset",
      color === 'violet' ? "bg-zinc-100 dark:bg-zinc-900/30 text-zinc-600 dark:text-zinc-400 ring-zinc-500/20" : "bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400 ring-red-500/20"
    )}>
      {label}
    </span>
  );
}

function MetaBlock({ icon: Icon, label, value, color, img }: any) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-normal text-zinc-400">
        <Icon className="w-3.5 h-3.5" />
        {label}
      </div>
      <div className={cn(
        "bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3 rounded-md text-sm font-bold tracking-tight flex items-center gap-3",
        color === 'violet' && "text-primary ring-1 ring-primary/10"
      )}>
        {img && (
          <div className="w-6 h-6 rounded-md overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
            <img src={img} className="w-full h-full object-cover" alt="" />
          </div>
        )}
        {value}
      </div>
    </div>
  );
}

function Comment({ user, time, text, img }: any) {
  return (
    <div className="flex gap-4">
       <div className="w-9 h-9 rounded-md border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-zinc-100 flex items-center justify-center">
          {img ? <img src={img} className="w-full h-full object-cover" /> : <User className="w-4 h-4 text-zinc-500" />}
       </div>
       <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-zinc-900 dark:text-white uppercase tracking-tight">{user}</span>
            <span className="text-[10px] font-bold text-zinc-400">{time}</span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium leading-relaxed">{text}</p>
       </div>
    </div>
  );
}

function SubTask({ label, completed }: { label: string; completed?: boolean }) {
  return (
    <div className="flex items-center gap-3 py-1">
       <div className={cn(
         "w-4 h-4 rounded border flex items-center justify-center transition-all",
         completed ? "bg-primary border-primary text-white" : "border-zinc-300 bg-white"
       )}>
         {completed && <CheckCircle2 className="w-2.5 h-2.5" />}
       </div>
       <span className={cn("text-[10px] font-semibold uppercase tracking-normal", completed ? "text-zinc-400 line-through" : "text-zinc-900 dark:text-white")}>
         {label}
       </span>
    </div>
  );
}
