'use client';

import { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  User, 
  Filter, 
  ChevronDown, 
  ChevronRight, 
  AlertCircle,
  Hash, 
  X, 
  Bug, 
  Sparkles, 
  Wrench, 
  FileText, 
  Edit2, 
  GitPullRequest 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createTask, getUser, moveTask } from "@/app/actions";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { tasksFetcher } from "@/lib/fetchers";
import { useKanbanStore } from "@/store/useKanbanStore";
import { SyncManager } from "@/lib/sync/SyncManager";
import { RealtimeManager } from "@/lib/sync/RealtimeManager";
import { useVirtualizer } from '@tanstack/react-virtual';
import { useQueryState } from 'nuqs';
import { useRef } from 'react';
import { generateShortId, generateUuid } from "@/lib/id-utils";
import DeleteTaskButton from "./DeleteTaskButton";
import TaskDetailSlideOver from "./TaskDetailSlideOver";
import { 
  DndContext, 
  DragOverlay, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  closestCorners, 
  DragStartEvent, 
  DragOverEvent, 
  DragEndEvent, 
  defaultDropAnimationSideEffects,
  useDroppable
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  verticalListSortingStrategy, 
  useSortable,
  sortableKeyboardCoordinates
} from '@dnd-kit/sortable';
import { 
  KeyboardSensor,
  TouchSensor,
  closestCenter
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

type Task = {
  id: string;
  short_id: string;
  title: string;
  priority: string;
  status: string;
  type?: string;
  column_id: string;
  story_points?: number;
  pr_link?: string | null;
  epic_id?: string | null;
  assignee?: string | null;
  assignee_img?: string | null;
  subtasks?: { is_completed: boolean }[];
};

type Project = { id: string; name: string; };
type Epic = { id: string; title: string; short_id: string; };
type Column = { id: string; name: string; tasks: Task[]; wipLimit?: number; };

interface KanbanBoardProps {
  initialColumns: Column[];
  projects: Project[];
  epics: Epic[];
  projectId?: string; // Optional project filter
  compactCards?: boolean;
}

export function KanbanBoard({ initialColumns, projects, epics, projectId, compactCards = false }: KanbanBoardProps) {
  const queryClient = useQueryClient();
  const { tasks, setTasks, moveTask, addTask } = useKanbanStore();
  const [addingToColumn, setAddingToColumn] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  
  // Use nuqs for URL-backed state - persists through refresh & allows deep-linking
  const [groupBy, setGroupBy] = useQueryState('group', { defaultValue: 'none' });
  const [searchQuery, setSearchQuery] = useQueryState('q', { defaultValue: '' });
  const [filterPriority, setFilterPriority] = useQueryState('priority');
  
  const [collapsedLanes, setCollapsedLanes] = useState<Set<string>>(new Set());

  const { data: serverTasks } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: () => tasksFetcher(projectId, true), // Use summary mode in fetcher too
    initialData: initialColumns.flatMap(c => c.tasks),
    staleTime: 1000 * 60 * 5,
  });

  // Pillar 3: Real-time Sync (Push instead of Poll)
  useEffect(() => {
    if (!projectId) return;
    
    const channel = RealtimeManager.subscribeToProject(projectId, queryClient);
    
    return () => {
      if (channel) {
        console.log(`[KanbanBoard] Unsubscribing from project: ${projectId}`);
        channel.unsubscribe();
      }
    };
  }, [projectId, queryClient]);

  // Sync server tasks to global store when they change
  useEffect(() => {
    if (serverTasks) {
      setTasks(serverTasks as Task[]);
    }
  }, [serverTasks, setTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 3 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const filteredTasks = useMemo(() => {
    return (tasks as Task[]).filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            task.short_id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPriority = !filterPriority || task.priority === filterPriority;
      return matchesSearch && matchesPriority;
    });
  }, [tasks, searchQuery, filterPriority]);

  const groups = useMemo(() => {
    if (groupBy === 'none') return [{ id: 'all', title: 'All Tasks', tasks: filteredTasks }];
    
    if (groupBy === 'assignee') {
      const uniqueAssignees = Array.from(new Set(filteredTasks.map(t => t.assignee || 'Unassigned')));
      return uniqueAssignees.sort().map(name => ({
        id: name,
        title: name,
        tasks: filteredTasks.filter(t => (t.assignee || 'Unassigned') === name)
      }));
    }

    if (groupBy === 'epic') {
      const epicMap = new Map(epics.map(e => [e.id, e]));
      const uniqueEpicIds = Array.from(new Set(filteredTasks.map(t => t.epic_id || 'no-epic')));
      return uniqueEpicIds.map(id => {
        const epic = epicMap.get(id as string);
        return {
          id: id as string,
          title: epic ? `${epic.short_id}: ${epic.title}` : 'No Epic',
          tasks: filteredTasks.filter(t => (t.epic_id || 'no-epic') === id)
        };
      });
    }

    if (groupBy === 'priority') {
      const priorities = ['Critical', 'High', 'Medium', 'Low'];
      return priorities.map(p => ({
        id: p,
        title: `Priority: ${p}`,
        tasks: filteredTasks.filter(t => t.priority === p)
      }));
    }

    return [];
  }, [groupBy, filteredTasks, epics]);

  const columns = [
    { id: "backlog", name: "Backlog", wipLimit: 20 },
    { id: "todo", name: "To Do", wipLimit: 8 },
    { id: "inprogress", name: "In Progress", wipLimit: 3 },
    { id: "review", name: "Review", wipLimit: 4 },
    { id: "qatesting", name: "QA", wipLimit: 5 },
    { id: "done", name: "Done" },
  ];

  function handleDragStart(event: DragStartEvent) {
    const { active } = event;
    const task = tasks.find((t) => t.id === active.id);
    if (task) {
      setActiveTask(task);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id.toString();

    if (activeId === overId) return;

    const activeTask = tasks.find((t) => t.id === activeId);
    if (!activeTask) return;

    const overTask = tasks.find((t) => t.id === overId);
    
    // Improved detection logic
    let targetColumnId: string | null = null;

    // 1. If over a task, get its column_id
    if (overTask) {
      targetColumnId = overTask.column_id;
    } else {
      // 2. If over a container (prefixed like "group-todo"), parse the column_id
      const column = columns.find((c) => overId.endsWith(`-${c.id}`) || overId === c.id);
      if (column) {
        targetColumnId = column.id;
      }
    }

    if (!targetColumnId) return;

    // If moving between columns
    if (activeTask.column_id !== targetColumnId) {
      const activeIndex = tasks.findIndex((t) => t.id === activeId);
      const overIndex = overTask 
        ? tasks.findIndex((t) => t.id === overId)
        : tasks.length;
      
      const newTasks = [...tasks];
      newTasks[activeIndex] = { ...activeTask, column_id: targetColumnId! };
      setTasks(arrayMove(newTasks, activeIndex, overIndex === -1 ? tasks.length - 1 : overIndex));
    } else if (overTask && activeId !== overId) {
      // Intra-column move
      const activeIndex = tasks.findIndex((t) => t.id === activeId);
      const overIndex = tasks.findIndex((t) => t.id === overId);
      setTasks(arrayMove(tasks, activeIndex, overIndex));
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) {
      return;
    }

    const activeId = active.id;
    const activeTask = tasks.find((t) => t.id === activeId);
    
    if (!activeTask) {
      return;
    }

    // Sync with server via Tier 2 Sync Engine
    moveTask(activeTask.id, activeTask.column_id);

    if (active.id !== over.id) {
      const activeIndex = tasks.findIndex((t) => t.id === active.id);
      const overIndex = tasks.findIndex((t) => t.id === over.id);
      if (overIndex !== -1) {
        setTasks(arrayMove(tasks, activeIndex, overIndex));
      }
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="h-full flex flex-col relative overflow-hidden">
        {/* Board Controls */}
        <section className="flex justify-between items-end mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
               <span className={cn(
                 "px-2 py-0.5 text-[9px] font-black uppercase tracking-widest rounded-full border",
                 projectId ? "bg-primary/10 text-primary border-primary/20" : "bg-zinc-100 text-zinc-500 border-zinc-200"
               )}>
                {projectId ? 'Project Board' : 'Global Workspace'}
              </span>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                {projectId ? 'Direct Scoping' : 'Multi-Project View'}
              </span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white leading-none uppercase">
              {projectId ? 'Task Board' : 'Global Task Registry'}
            </h2>
            <div className="flex items-center gap-3 mt-3">
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
                  <input 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tasks..."
                    className="bg-zinc-100/50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg pl-9 pr-4 py-1.5 text-[10px] font-bold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all w-64"
                  />
               </div>
               <select 
                 value={filterPriority || ''}
                 onChange={(e) => setFilterPriority(e.target.value || null)}
                 className="bg-zinc-100/50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider focus:outline-none appearance-none"
               >
                 <option value="">All Priorities</option>
                 <option value="Critical">Critical</option>
                 <option value="High">P1 - High</option>
                 <option value="Medium">P2 - Medium</option>
                 <option value="Low">P3 - Low</option>
               </select>
            </div>
          </div>
          <div className="flex gap-2">
            <div className="flex items-center bg-zinc-100/50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5">
               {(['none', 'assignee', 'epic', 'priority'] as const).map(type => (
                 <button
                   key={type}
                   onClick={() => setGroupBy(type)}
                   className={cn(
                     "px-3 py-1.5 rounded-md text-[9px] font-bold uppercase tracking-widest transition-all",
                     groupBy === type ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm" : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                   )}
                 >
                   {type}
                 </button>
               ))}
            </div>

            <button 
              onClick={() => setAddingToColumn('todo')}
              className="bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 px-5 py-2 rounded-lg text-[10px] font-bold uppercase tracking-normal flex items-center gap-2 hover:opacity-90 transition-all shadow-sm active:scale-95 ml-2"
            >
              <Plus className="w-3.5 h-3.5" /> New Task
            </button>
          </div>
        </section>

        {/* Kanban Board Grid */}
        <div className="flex-1 overflow-auto select-none pb-4 custom-scrollbar">
          <div className="flex flex-col gap-6 min-w-max pb-8">
            
            {groups.map((group: { id: string, title: string, tasks: Task[] }) => (
              <div key={group.id} className="space-y-4">
                {groupBy !== 'none' && (
                  <div 
                    onClick={() => {
                      const next = new Set(collapsedLanes);
                      if (next.has(group.id)) next.delete(group.id);
                      else next.add(group.id);
                      setCollapsedLanes(next);
                    }}
                    className="flex items-center gap-2 cursor-pointer group"
                  >
                     {collapsedLanes.has(group.id) ? <ChevronRight className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
                     <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 flex items-center gap-2">
                        {groupBy === 'epic' ? <Hash className="w-3 h-3" /> : groupBy === 'assignee' ? <User className="w-3 h-3" /> : <Filter className="w-3 h-3" />}
                        {group.title}
                        <span className="ml-2 text-[9px] font-mono text-zinc-400">({group.tasks.length} tasks)</span>
                     </span>
                     <div className="flex-1 h-[1px] bg-zinc-100 dark:bg-zinc-900 ml-4 group-hover:bg-zinc-200 dark:group-hover:bg-zinc-800 transition-colors" />
                  </div>
                )}

                {!collapsedLanes.has(group.id) && (
                  <div className="flex gap-6 items-start">
                    {columns.map((column: { id: string, name: string, wipLimit?: number }) => {
                      const columnTasks = group.tasks.filter(t => t.column_id === column.id);
                      const isOverLimit = column.wipLimit && columnTasks.length > column.wipLimit;
                      const isAtLimit = column.wipLimit && columnTasks.length === column.wipLimit;
                      
                      return (
                        <div key={column.id} className="w-80 flex flex-col group/col">
                          {groups.indexOf(group) === 0 && (
                             <div className={cn(
                               "flex items-center justify-between px-2 py-2 mb-3 border-b-2 transition-all duration-500",
                               isOverLimit ? "border-red-500 bg-red-500/5 dark:bg-red-500/10" : isAtLimit ? "border-amber-500 bg-amber-500/5" : "border-zinc-200 dark:border-zinc-800"
                             )}>
                               <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-600 dark:text-zinc-400 flex items-center gap-2.5">
                                  {isOverLimit && <AlertCircle className="w-3.5 h-3.5 text-rose-500 animate-pulse" />}
                                  {column.name}
                                  <span className={cn(
                                    "px-1.5 py-0.5 rounded-md text-[10px] font-bold border",
                                    isOverLimit ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700"
                                  )}>
                                    {columnTasks.length}{column.wipLimit ? `/${column.wipLimit}` : ''}
                                  </span>
                               </h3>
                            </div>
                          )}
                          
                          <DroppableColumn 
                            id={`${group.id}-${column.id}`}
                            tasks={columnTasks}
                            onClickTask={(id) => setSelectedTaskId(id)}
                            compact={compactCards}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <DragOverlay dropAnimation={{
          sideEffects: defaultDropAnimationSideEffects({
            styles: {
              active: {
                opacity: '0.5',
              },
            },
          }),
        }}>
          {activeTask ? (
            <div className="w-80">
              <KanbanCard task={activeTask} onClick={() => {}} isDragging />
            </div>
          ) : null}
        </DragOverlay>

        {/* Task Detail Slide-over */}
        <TaskDetailSlideOver 
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
        />

        {/* Add Task Modal */}
        {addingToColumn && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm">
             <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl w-full max-w-md mx-4 p-8 animate-in zoom-in-95 duration-200">
               <div className="flex items-center justify-between mb-8">
                 <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-900 dark:text-white flex items-center gap-3">
                    <Plus className="w-5 h-5 text-primary" />
                    Create New Task
                 </h3>
                 <button onClick={() => setAddingToColumn(null)} className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-md transition-colors">
                   <X className="w-5 h-5" />
                 </button>
               </div>
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    
                    const id = generateUuid();
                    const shortId = generateShortId('TSK');
                    
                    const newTask: Task = {
                      id,
                      short_id: shortId,
                      title: fd.get('title') as string,
                      status: 'To Do',
                      priority: fd.get('priority') as string,
                      type: fd.get('type') as string,
                      column_id: addingToColumn || 'todo',
                      story_points: parseInt(fd.get('storyPoints') as string) || 0,
                      assignee: null,
                      subtasks: [],
                    };

                    addTask(newTask);
                    setAddingToColumn(null);
                  }} 
                  className="space-y-6"
                >
                  <input type="hidden" name="columnId" value={addingToColumn || ''} />
                  <input type="hidden" name="status" value="To Do" />
                  <input type="hidden" name="id" value="" /> {/* Filled dynamically if we used form action */}
                  
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Task Summary *</label>
                    <input name="title" required placeholder="What needs to be done?"
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-3 text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-primary/20 outline-none transition-all shadow-sm" />
                  </div>

                 <div className="grid grid-cols-2 gap-6">
                   <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Task Type</label>
                      <select name="type" className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-3 text-sm font-bold text-zinc-700 dark:text-zinc-300 outline-none transition-all appearance-none shadow-sm capitalize">
                        <option value="Feature">✨ Feature</option>
                        <option value="Bug">🐛 Bug</option>
                        <option value="Chore">🔧 Chore</option>
                        <option value="Story">📖 Story</option>
                      </select>
                   </div>
                   <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Priority</label>
                      <select name="priority" className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-3 text-sm font-bold text-zinc-700 dark:text-zinc-300 outline-none transition-all appearance-none shadow-sm">
                        <option value="High">P1 - High</option>
                        <option value="Critical">P0 - Critical</option>
                        <option value="Medium">P2 - Medium</option>
                        <option value="Low">P3 - Low</option>
                      </select>
                   </div>
                 </div>

                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Points</label>
                      <input name="storyPoints" type="number" defaultValue={3} className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-3 text-sm font-bold text-zinc-700 dark:text-zinc-300 outline-none shadow-sm" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Project</label>
                      <select name="projectId" className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-3 text-sm font-bold text-zinc-700 dark:text-zinc-300 outline-none appearance-none shadow-sm">
                        <option value="">Ungrouped</option>
                        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                 </div>

                 <div className="flex gap-4 pt-6">
                   <button type="button" onClick={() => setAddingToColumn(null)}
                     className="flex-1 border-2 border-zinc-100 dark:border-zinc-900 text-zinc-600 dark:text-zinc-400 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors">
                     Cancel
                   </button>
                   <button type="submit"
                     className="flex-1 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:opacity-90 active:scale-95 transition-all shadow-xl">
                     Create Task
                   </button>
                 </div>
               </form>
             </div>
          </div>
        )}
      </div>
    </DndContext>
  );
}

function DroppableColumn({ id, tasks, onClickTask, compact }: { id: string, tasks: Task[], onClickTask: (id: string) => void, compact?: boolean }) {
  const { setNodeRef, isOver } = useDroppable({
    id,
  });

  const parentRef = useRef<HTMLDivElement>(null);

  // Virtualizer for high-scale lists (Jira/Linear style)
  const virtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => compact ? 100 : 160, // Estimated card height
    overscan: 5,
  });

  return (
    <SortableContext
      id={id}
      items={tasks.map(t => t.id)}
      strategy={verticalListSortingStrategy}
    >
      <div 
        ref={(node) => {
          setNodeRef(node);
          (parentRef as any).current = node;
        }}
        className={cn(
          "rounded-xl p-2.5 flex flex-col gap-3 min-h-[200px] max-h-[calc(100vh-280px)] overflow-y-auto border-2 transition-all scrollbar-hide",
          isOver ? "bg-primary/5 border-primary border-dashed" : "border-transparent",
          tasks.length > 0 ? "bg-zinc-100/40 dark:bg-zinc-900/40 shadow-inner" : "bg-transparent border-dashed border-zinc-200 dark:border-zinc-800"
        )}
      >
        <div 
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {virtualizer.getVirtualItems().map((virtualItem) => {
            const task = tasks[virtualItem.index];
            return (
              <div
                key={task.id}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualItem.size}px`,
                  transform: `translateY(${virtualItem.start}px)`,
                }}
                className="pb-3" 
              >
                <SortableTask 
                  task={task} 
                  onClick={() => onClickTask(task.id)}
                  compact={compact}
                />
              </div>
            );
          })}
        </div>
        
        {tasks.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center py-10 opacity-30 select-none pointer-events-none">
             <div className="w-8 h-8 rounded-full border-2 border-dashed border-zinc-400 mb-2 flex items-center justify-center">
                <Plus className="w-3 h-3 text-zinc-400" />
             </div>
             <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Empty Zone</span>
          </div>
        )}
      </div>
    </SortableContext>
  );
}

function SortableTask({ task, onClick, compact }: { task: Task, onClick: () => void, compact?: boolean }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'Task',
      task,
    },
  });

  const style = {
    transition,
    transform: CSS.Transform.toString(transform),
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="w-full min-h-[140px] rounded-xl border-2 border-primary/30 bg-primary/5 dark:bg-primary/10 opacity-40 shadow-inner"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
    >
      <KanbanCard task={task} onClick={onClick} compact={compact} />
    </div>
  );
}

function KanbanCard({ task, onClick, isDragging, compact }: { task: Task, onClick: () => void, isDragging?: boolean, compact?: boolean }) {
  const getIconForType = (type: string) => {
    switch (type) {
      case 'Bug': return <Bug className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />;
      case 'Feature': return <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />;
      case 'Chore': return <Wrench className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" />;
      case 'Story': return <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />;
      default: return <Sparkles className="w-3.5 h-3.5" />;
    }
  };

  const totalSubtasks = task.subtasks?.length || 0;
  const completedSubtasks = task.subtasks?.filter(s => s.is_completed).length || 0;

  return (
    <div 
      onClick={onClick}
      className={cn(
        "bg-white dark:bg-zinc-950 rounded-xl border relative group cursor-grab active:cursor-grabbing transition-all border-zinc-200/60 dark:border-zinc-800/60 hover:border-zinc-300 dark:hover:border-zinc-700",
        compact ? "p-2.5" : "p-4",
        isDragging ? "shadow-2xl ring-2 ring-primary border-primary scale-[1.05] z-50 opacity-90 rotate-2" : "hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)]"
      )}
    >
      <div className={cn(
        "absolute -left-[1px] top-6 bottom-6 w-1 rounded-r-full transition-all",
        task.priority === 'Critical' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 
        task.priority === 'High' ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'bg-transparent'
      )} />

      <div className="flex justify-between items-start mb-2.5">
        <span className="text-[9px] font-mono font-bold text-zinc-400 uppercase tracking-tighter">
          {task.short_id}
        </span>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400">
           <Edit2 className="w-3.5 h-3.5 hover:text-primary transition-colors cursor-pointer" />
        </div>
      </div>
      
      <h4 className="text-[13px] font-bold leading-tight mb-3 text-zinc-800 dark:text-zinc-200 group-hover:text-black dark:group-hover:text-white transition-colors">
        {task.title}
      </h4>

      <div className="flex items-center gap-2 mb-4">
         {task.story_points !== undefined && task.story_points > 0 && (
           <span className="px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/80 text-zinc-500 dark:text-zinc-400 text-[9px] font-bold border border-zinc-200/50 dark:border-zinc-700/50">
             {task.story_points}
           </span>
         )}

         {task.pr_link && (
           <div className="flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded border border-indigo-200/50 dark:border-indigo-800/50">
              <GitPullRequest className="w-2.5 h-2.5" />
              <span className="text-[8px] font-bold uppercase tracking-tighter">PR</span>
           </div>
         )}

         {totalSubtasks > 0 && (
           <div className="flex items-center gap-1.5">
              <div className="w-16 h-1 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                 <div 
                   className="h-full bg-emerald-500 transition-all duration-500" 
                   style={{ width: `${(completedSubtasks / totalSubtasks) * 100}%` }}
                 />
              </div>
              <span className="text-[9px] font-bold text-zinc-400">{completedSubtasks}/{totalSubtasks}</span>
           </div>
         )}
      </div>

      <div className="flex items-center justify-between mt-auto">
        <div className="flex items-center gap-1.5">
          {getIconForType(task.type || 'Feature')}
          <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400/80">{task.type}</span>
        </div>
        
        <div className="w-6 h-6 rounded-full border-2 border-white dark:border-zinc-950 bg-zinc-100 dark:bg-zinc-800 overflow-hidden flex items-center justify-center shadow-sm">
          {task.assignee_img ? (
            <img src={task.assignee_img} className="w-full h-full object-cover" />
          ) : (
            <span className="text-[10px] font-bold text-zinc-500">{task.assignee?.[0] || 'U'}</span>
          )}
        </div>
      </div>
    </div>
  );
}
