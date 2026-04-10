'use client';

import { useState } from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { deleteProject } from '@/app/actions';
import { cn } from '@/lib/utils';

export default function DeleteProjectButton({ projectId, projectName, disabled }: { projectId: string; projectName: string; disabled?: boolean }) {
  const [isPending, setIsPending] = useState(false);

  async function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm(`Confirm decommissioning of Project Node: ${projectName}? All associated tasks and milestones will be archived.`)) return;
    
    setIsPending(true);
    try {
      await deleteProject(projectId);
    } catch (error) {
      console.error(error);
      alert('Failed to delete project');
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <button 
        onClick={handleDelete}
        disabled={isPending || disabled}
        className={cn(
          "p-2 rounded-lg transition-all focus:outline-none",
          disabled 
            ? "text-zinc-200 dark:text-zinc-800 cursor-not-allowed" 
            : "text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30",
          isPending && "opacity-50"
        )}
      >
        {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
      </button>
    </div>
  );
}
