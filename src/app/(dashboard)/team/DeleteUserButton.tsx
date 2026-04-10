'use client';

import { useState } from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { deleteTeamMember } from '@/app/actions';

export default function DeleteUserButton({ userId, userName }: { userId: string; userName: string }) {
  const [isPending, setIsPending] = useState(false);

  async function handleDelete() {
    if (!confirm(`Are you sure you want to decommission user node: ${userName}?`)) return;
    
    setIsPending(true);
    try {
      await deleteTeamMember(userId);
    } catch (error) {
      console.error(error);
      alert('Failed to delete user');
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button 
      onClick={handleDelete}
      disabled={isPending}
      className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all disabled:opacity-50"
    >
      {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
    </button>
  );
}
