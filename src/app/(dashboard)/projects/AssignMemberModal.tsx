'use client';

import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { assignProjectMember } from '@/app/actions';

export default function AssignMemberModal({ projectId, users }: { projectId: string, users: any[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    try {
      await assignProjectMember(formData);
      setIsOpen(false);
    } catch (error) {
      console.error(error);
      alert('Failed to assign member');
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <button 
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-normal text-primary hover:text-primary/80 transition-colors"
      >
        <UserPlus className="w-3.5 h-3.5" />
        Add Member
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-6 border-b border-zinc-100 dark:border-zinc-900 bg-zinc-50 dark:bg-zinc-900/50">
              <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-900 dark:text-white flex items-center gap-3">
                <UserPlus className="w-4 h-4 text-primary" />
                Assign Resource
              </h3>
              <button type="button" onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form action={handleSubmit} className="p-6 space-y-5">
              <input type="hidden" name="projectId" value={projectId} />
              
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-normal text-zinc-400">Select Member *</label>
                <select 
                  name="userId" 
                  required 
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none"
                >
                  <option value="" disabled selected>-- Select Member --</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-normal text-zinc-400">Workspace Role *</label>
                <input 
                  name="role" 
                  required
                  placeholder="e.g. Lead Engineer, QA Tester"
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 py-3 rounded-md text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isPending}
                  className="flex-1 bg-primary text-primary-foreground py-3 rounded-md text-[10px] font-bold uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {isPending ? 'Provisioning...' : 'Provision Resource'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
