'use client';

import { useState } from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { deleteTask } from '@/app/actions';

export default function DeleteTaskButton({ taskId, taskTitle }: { taskId: string; taskTitle: string }) {
  const [isPending, setIsPending] = useState(false);

  async function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm(`Confirm decommissioning of Task Node: ${taskTitle}?`)) return;
    
    setIsPending(true);
    try {
      await deleteTask(taskId);
    } catch (error) {
      console.error(error);
      alert('Failed to delete task');
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <button 
        onClick={handleDelete}
        disabled={isPending}
        className="p-1.5 text-zinc-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all disabled:opacity-50 focus:outline-none"
      >
        {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
