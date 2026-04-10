'use client';

import { useState } from 'react';
import { createLog } from '@/app/actions';
import { X, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function AddLogForm() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await createLog(
      fd.get('type') as 'info' | 'error' | 'success',
      fd.get('message') as string,
      fd.get('source') as string
    );
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 px-4 py-1.5 rounded-md text-sm font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-sm flex items-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add Entry
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm font-sans">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl w-full max-w-sm mx-4 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-bold uppercase tracking-normal text-zinc-900 dark:text-white">New Log Entry</h3>
              <button onClick={() => setOpen(false)} className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Message *</label>
                <input name="message" required placeholder="e.g. Database backup completed"
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none transition-all" />
              </div>
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Source *</label>
                <input name="source" required placeholder="e.g. AuthService"
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none transition-all" />
              </div>
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Type</label>
                <select name="type" className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none">
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="error">Error</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setOpen(false)}
                  className="flex-1 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-normal hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors">
                  Cancel
                </button>
                <button type="submit"
                  className="flex-1 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-normal hover:opacity-90 active:scale-95 transition-all">
                  Log Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
