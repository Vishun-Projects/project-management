import { create } from 'zustand';
import { SyncManager } from '@/lib/sync/SyncManager';

export type Task = {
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

interface KanbanState {
  tasks: Task[];
  isLoading: boolean;
  setTasks: (tasks: Task[]) => void;
  moveTask: (taskId: string, targetColumnId: string) => void;
  addTask: (task: Task) => void;
}

export const useKanbanStore = create<KanbanState>((set, get) => ({
  tasks: [],
  isLoading: false,

  setTasks: (tasks) => set({ tasks }),

  addTask: (task) => {
    set((state) => ({ tasks: [task, ...state.tasks] }));
    SyncManager.push('CREATE_TASK', task);
  },

  moveTask: (taskId, targetColumnId) => {
    const currentTasks = get().tasks;
    const task = currentTasks.find(t => t.id === taskId);
    
    if (!task || task.column_id === targetColumnId) return;

    // 1. Instant local update (Atomic)
    const updatedTasks = currentTasks.map(t => 
      t.id === taskId ? { ...t, column_id: targetColumnId } : t
    );
    
    set({ tasks: updatedTasks });

    // 2. Queue for server sync (Tier 2 Offline-First)
    SyncManager.push('MOVE_TASK', { taskId, columnId: targetColumnId });
  },
}));
