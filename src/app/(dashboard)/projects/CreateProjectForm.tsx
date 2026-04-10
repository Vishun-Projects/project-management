'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { createProject } from '@/app/actions';

export function CreateProjectForm() {
  const [open, setOpen] = useState(false);

  async function handleSubmit(formData: FormData) {
    await createProject(formData);
    setOpen(false);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 px-5 py-2.5 rounded-lg font-semibold text-xs flex items-center gap-2 shadow-sm hover:opacity-90 active:scale-95 transition-all"
      >
        <Plus className="w-4 h-4" />
        CREATE PROJECT
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl w-full max-w-md mx-4 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-bold uppercase tracking-normal text-zinc-900 dark:text-white">New Project</h3>
              <button onClick={() => setOpen(false)} className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form action={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Project Name *</label>
                <input name="name" required placeholder="e.g. Refinery Expansion Phase V"
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none transition-all" />
              </div>
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Owner *</label>
                <input name="owner" required placeholder="e.g. Alex Chen"
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none transition-all" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Repository URL</label>
                  <input name="repositoryUrl" placeholder="e.g. github.com/org/repo"
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none transition-all" />
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Tech Stack</label>
                  <input name="techStack" placeholder="e.g. React, Node, SQL"
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none transition-all" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Status</label>
                  <select name="status" className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none">
                    <option>Active</option>
                    <option>In Progress</option>
                    <option>Paused</option>
                    <option>Completed</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5 block">Priority</label>
                  <select name="priority" className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 dark:text-white focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100 outline-none">
                    <option>High</option>
                    <option>Critical</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setOpen(false)}
                  className="flex-1 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-normal hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors">
                  Cancel
                </button>
                <button type="submit"
                  className="flex-1 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-normal hover:opacity-90 active:scale-95 transition-all">
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
