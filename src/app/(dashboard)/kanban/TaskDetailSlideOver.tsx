'use client';

import { useState, useEffect, useTransition } from 'react';
import { X, ClipboardList, Clock, User, Tag, Trash2, Plus, MessageSquare, ListTree, GitPullRequest, Bookmark, CheckCircle2, Circle, Send, MoreHorizontal, FileText, ShieldAlert, Monitor, Terminal, CheckSquare } from 'lucide-react';
import { updateTask, getTask, createSubtask, toggleSubtask, createComment, deleteTask } from '@/app/actions';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface TaskDetailSlideOverProps {
  taskId: string | null;
  onClose: () => void;
}

export default function TaskDetailSlideOver({ taskId, onClose }: TaskDetailSlideOverProps) {
  const [task, setTask] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (taskId) {
      fetchTaskDetails();
    } else {
      setTask(null);
    }
  }, [taskId]);

  async function fetchTaskDetails() {
    setLoading(true);
    try {
      const data = await getTask(taskId!);
      setTask(data);
    } catch (error) {
      console.error('Failed to fetch task details:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateField(name: string, value: any) {
    if (!task) return;
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append(name, value);
        // Also keep other critical fields to avoid reset if action expects them
        if (name !== 'title') formData.append('title', task.title);
        if (name !== 'status') formData.append('status', task.status);
        if (name !== 'priority') formData.append('priority', task.priority);
        if (name !== 'assignee') formData.append('assignee', task.assignee);
        if (name !== 'type') formData.append('type', task.type);

        await updateTask(task.id, formData);
        setTask({ ...task, [name]: value });
      } catch (error) {
        console.error('Update failed:', error);
      }
    });
  }

  async function handleAddSubtask(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubtask.trim() || !task) return;
    startTransition(async () => {
      try {
        await createSubtask(task.id, newSubtask);
        setNewSubtask('');
        fetchTaskDetails();
      } catch (error) {
        console.error('Failed to add subtask:', error);
      }
    });
  }

  async function handleToggleSubtask(id: string, completed: boolean) {
    startTransition(async () => {
      try {
        await toggleSubtask(id, completed);
        fetchTaskDetails();
      } catch (error) {
        console.error('Failed to toggle subtask:', error);
      }
    });
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim() || !task) return;
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append('taskId', task.id);
        formData.append('content', newComment);
        await createComment(formData);
        setNewComment('');
        fetchTaskDetails();
      } catch (error) {
        console.error('Failed to add comment:', error);
      }
    });
  }

  async function handleDelete() {
    if (!task || !confirm('Permanently delete this ticket?')) return;
    startTransition(async () => {
      try {
        await deleteTask(task.id);
        onClose();
      } catch (error) {
        console.error('Delete failed:', error);
      }
    });
  }

  if (!taskId) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className={cn(
          "fixed inset-0 z-[100] bg-black/40 backdrop-blur-[2px] transition-opacity duration-300",
          task ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      {/* Slide-over Panel */}
      <div className={cn(
        "fixed top-0 right-0 bottom-0 w-full max-w-2xl bg-white dark:bg-zinc-950 z-[101] shadow-2xl transition-transform duration-500 ease-out border-l border-zinc-200 dark:border-zinc-800 flex flex-col",
        taskId ? "translate-x-0" : "translate-x-full"
      )}>
        {loading && !task ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
          </div>
        ) : task ? (
          <>
            {/* Header */}
            <header className="p-6 border-b border-zinc-100 dark:border-zinc-900 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/20">
              <div className="flex items-center gap-4 flex-1">
                <div className="p-2 bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-sm shrink-0">
                  <ClipboardList className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest">{task.short_id}</span>
                    <span className="h-1 w-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">{task.type || 'Feature'}</span>
                  </div>
                  <input 
                    defaultValue={task.title}
                    onBlur={(e) => handleUpdateField('title', e.target.value)}
                    className="text-lg font-bold text-zinc-900 dark:text-white bg-transparent border-none p-0 focus:ring-0 w-full overflow-hidden text-ellipsis"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 ml-4">
                {isPending && <div className="w-4 h-4 border-2 border-zinc-300 border-t-zinc-900 rounded-full animate-spin mr-2" />}
                <button onClick={handleDelete} className="p-2 text-zinc-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20">
                  <Trash2 className="w-4 h-4" />
                </button>
                <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="p-8 space-y-10">
                
                {/* Properties Grid */}
                <section className="grid grid-cols-2 gap-x-12 gap-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                      <Clock className="w-3 h-3" /> Status
                    </label>
                    <select 
                      value={task.status}
                      onChange={(e) => handleUpdateField('status', e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 transition-all appearance-none"
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Review">Review</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                      <Tag className="w-3 h-3" /> Priority
                    </label>
                    <select 
                      value={task.priority}
                      onChange={(e) => handleUpdateField('priority', e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 transition-all appearance-none"
                    >
                      <option value="Critical">P0 - Critical</option>
                      <option value="High">P1 - High</option>
                      <option value="Medium">P2 - Medium</option>
                      <option value="Low">P3 - Low</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                      <User className="w-3 h-3" /> Assignee
                    </label>
                    <div className="flex items-center gap-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 shadow-sm">
                      <div className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-500">
                        {task.assignee?.[0] || '?'}
                      </div>
                      <input 
                        defaultValue={task.assignee || 'Unassigned'}
                        onBlur={(e) => handleUpdateField('assignee', e.target.value)}
                        className="bg-transparent border-none p-0 text-sm font-semibold text-zinc-700 dark:text-zinc-300 focus:ring-0 w-full"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                      <Bookmark className="w-3 h-3" /> Story Points
                    </label>
                    <div className="flex items-center gap-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 shadow-sm">
                      <span className="text-xs font-bold text-zinc-400">PTS</span>
                      <input 
                        type="number"
                        defaultValue={task.story_points || 0}
                        onBlur={(e) => handleUpdateField('story_points', parseInt(e.target.value))}
                        className="bg-transparent border-none p-0 text-sm font-bold text-zinc-700 dark:text-zinc-300 focus:ring-0 w-full"
                      />
                    </div>
                  </div>

                  {/* Bug Specific Attributes */}
                  {task.type === 'Bug' && (
                    <>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                          <Monitor className="w-3 h-3" /> Environment
                        </label>
                        <select 
                          value={task.environment || ''}
                          onChange={(e) => handleUpdateField('environment', e.target.value)}
                          className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 transition-all appearance-none"
                        >
                          <option value="">Select Env</option>
                          <option value="Production">Production</option>
                          <option value="Staging">Staging</option>
                          <option value="Dev">Dev</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                          <ShieldAlert className="w-3 h-3" /> Severity
                        </label>
                        <select 
                          value={task.severity || ''}
                          onChange={(e) => handleUpdateField('severity', e.target.value)}
                          className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 transition-all appearance-none"
                        >
                          <option value="">Select Severity</option>
                          <option value="Blocker">Blocker</option>
                          <option value="Critical">Critical</option>
                          <option value="Major">Major</option>
                          <option value="Minor">Minor</option>
                        </select>
                      </div>
                    </>
                  )}
                </section>

                {/* Description */}
                <section className="space-y-3">
                  <h5 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                     <FileText className="w-3.5 h-3.5" /> Technical Specification
                  </h5>
                  <div className="relative group">
                    <textarea 
                      defaultValue={task.description}
                      onBlur={(e) => handleUpdateField('description', e.target.value)}
                      placeholder="Add a detailed technical description..."
                      className="w-full min-h-[120px] bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 focus:ring-2 focus:ring-zinc-900/5 transition-all resize-none outline-none"
                    />
                  </div>
                </section>

                {/* Repro Steps (For Bugs) */}
                {task.type === 'Bug' && (
                  <section className="space-y-3">
                    <h5 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                       <Terminal className="w-3.5 h-3.5" /> Reproduction Steps
                    </h5>
                    <div className="relative group">
                      <textarea 
                        defaultValue={task.repro_steps}
                        onBlur={(e) => handleUpdateField('reproSteps', e.target.value)}
                        placeholder="1. Navigate to...&#10;2. Click on...&#10;3. Expected behaved vs actual..."
                        className="w-full min-h-[100px] bg-red-50/20 dark:bg-red-900/5 border border-red-100/50 dark:border-red-900/20 rounded-xl p-4 text-sm font-mono leading-relaxed text-zinc-700 dark:text-zinc-300 focus:ring-2 focus:ring-red-500/5 transition-all resize-none outline-none"
                      />
                    </div>
                  </section>
                )}

                {/* Acceptance Criteria */}
                <section className="space-y-3">
                  <h5 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                     <CheckSquare className="w-3.5 h-3.5" /> Acceptance Criteria
                  </h5>
                  <div className="relative group">
                    <textarea 
                      defaultValue={task.acceptance_criteria}
                      onBlur={(e) => handleUpdateField('acceptanceCriteria', e.target.value)}
                      placeholder="Defining 'Done' conditions..."
                      className="w-full min-h-[100px] bg-emerald-50/20 dark:bg-emerald-900/5 border border-emerald-100/50 dark:border-emerald-900/20 rounded-xl p-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 focus:ring-2 focus:ring-emerald-500/5 transition-all resize-none outline-none"
                    />
                  </div>
                </section>

                {/* PR Link */}
                <section className="space-y-3">
                  <h5 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                     <GitPullRequest className="w-3.5 h-3.5" /> Pull Request
                  </h5>
                  <div className="flex items-center gap-3 p-3 bg-indigo-50/50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/30 rounded-xl group transition-all">
                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900/40 rounded-lg">
                       <GitPullRequest className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <input 
                      defaultValue={task.pr_link}
                      placeholder="https://github.com/..."
                      onBlur={(e) => handleUpdateField('prLink', e.target.value)}
                      className="flex-1 bg-transparent border-none p-0 text-sm font-medium text-indigo-600 dark:text-indigo-400 underline decoration-indigo-500/30 focus:ring-0"
                    />
                  </div>
                </section>

                {/* Subtasks */}
                <section className="space-y-4">
                  <h5 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2 justify-between">
                     <div className="flex items-center gap-2">
                        <ListTree className="w-3.5 h-3.5" /> Task Breakdown
                     </div>
                     <span className="text-[9px] font-bold bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-zinc-500 underline decoration-zinc-300">
                        {task.subtasks?.filter((s:any) => s.is_completed).length || 0} / {task.subtasks?.length || 0}
                     </span>
                  </h5>
                  
                  {/* Subtask List */}
                  <div className="space-y-2.5">
                    {task.subtasks?.map((subtask: any) => (
                      <div key={subtask.id} className="flex items-center gap-3 group">
                        <button 
                          onClick={() => handleToggleSubtask(subtask.id, !subtask.is_completed)}
                          className={cn(
                            "transition-colors",
                            subtask.is_completed ? "text-emerald-500" : "text-zinc-300 hover:text-zinc-500"
                          )}
                        >
                          {subtask.is_completed ? <CheckCircle2 className="w-4.5 h-4.5" /> : <Circle className="w-4.5 h-4.5" />}
                        </button>
                        <span className={cn(
                          "text-sm transition-all",
                          subtask.is_completed ? "text-zinc-400 line-through" : "text-zinc-700 dark:text-zinc-300"
                        )}>
                          {subtask.title}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Add Subtask Input */}
                  <form onSubmit={handleAddSubtask} className="flex items-center gap-3 pt-2">
                    <Plus className="w-4 h-4 text-zinc-400" />
                    <input 
                      value={newSubtask}
                      onChange={(e) => setNewSubtask(e.target.value)}
                      placeholder="Add subtask..."
                      className="flex-1 bg-transparent border-none p-0 text-sm focus:ring-0 placeholder:text-zinc-400"
                    />
                  </form>
                </section>

                {/* Activity Log (Aggregated) */}
                <section className="space-y-4">
                  <h5 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                     <Clock className="w-3.5 h-3.5" /> Activity Log
                  </h5>
                  <div className="space-y-4 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-zinc-100 dark:before:bg-zinc-900">
                     <div className="flex gap-4 relative">
                        <div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-900 border-2 border-white dark:border-zinc-950 flex items-center justify-center shrink-0 z-10">
                           <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                        </div>
                        <div>
                           <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Ticket created</p>
                           <p className="text-[10px] text-zinc-400 uppercase font-bold mt-0.5">{formatDistanceToNow(new Date(task.created_at))} ago</p>
                        </div>
                     </div>
                     {task.comments?.length > 0 && (
                        <div className="flex gap-4 relative">
                           <div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-900 border-2 border-white dark:border-zinc-950 flex items-center justify-center shrink-0 z-10">
                              <MessageSquare className="w-3 h-3 text-zinc-400" />
                           </div>
                           <div>
                              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{task.comments.length} new comments added</p>
                              <p className="text-[10px] text-zinc-400 uppercase font-bold mt-0.5">Last comment {formatDistanceToNow(new Date(task.comments[0].created_at))} ago</p>
                           </div>
                        </div>
                     )}
                  </div>
                </section>

                {/* Comments */}
                <section className="space-y-6">
                  <h5 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                     <MessageSquare className="w-3.5 h-3.5" /> Discussions
                  </h5>

                  <div className="space-y-6">
                    {task.comments?.map((comment: any) => (
                      <div key={comment.id} className="flex gap-4">
                        <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                          {comment.users?.img_url ? (
                            <img src={comment.users.img_url} className="w-full h-full rounded-full object-cover" />
                          ) : (
                            <span className="text-[10px] font-bold text-zinc-500">{comment.users?.name?.[0] || 'U'}</span>
                          )}
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between items-baseline">
                            <span className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-tight">{comment.users?.name}</span>
                            <span className="text-[9px] text-zinc-400 uppercase font-semibold">{formatDistanceToNow(new Date(comment.created_at))} ago</span>
                          </div>
                          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                            {comment.content}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* New Comment Input */}
                  <form onSubmit={handleAddComment} className="flex gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-900">
                     <div className="w-8 h-8 rounded-full bg-zinc-900 border-2 border-zinc-800 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4 text-white" />
                     </div>
                     <div className="flex-1 relative">
                        <textarea 
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Write a technical comment..."
                          className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-zinc-900/5 transition-all resize-none outline-none h-24"
                        />
                        <button type="submit" className="absolute bottom-3 right-3 p-2 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 rounded-lg hover:opacity-90 transition-all">
                           <Send className="w-4 h-4" />
                        </button>
                     </div>
                  </form>
                </section>

              </div>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
