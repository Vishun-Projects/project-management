'use client';

import { useState } from 'react';
import { Settings, X, Database, Save, Loader2 } from 'lucide-react';
import { updateProject } from '@/app/actions';
import { Project } from '@/types';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

export function ProjectSettings({ project }: { project: Project }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    setIsPending(true);
    try {
      await updateProject(project.id, formData);
      setIsOpen(false);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert('Failed to update project settings');
    } finally {
      setIsPending(false);
    }
  }

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="p-2.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-500 hover:text-primary hover:border-primary/30 transition-all shadow-sm group"
      >
        <Settings className="w-4 h-4 group-hover:rotate-45 transition-transform duration-300" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-end bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-300">
          <div 
            className="fixed inset-0" 
            onClick={() => setIsOpen(false)} 
          />
          <div className="relative w-full max-w-md h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-zinc-100 dark:border-zinc-900 bg-zinc-50/50 dark:bg-zinc-900/50">
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-900 dark:text-white flex items-center gap-3">
                  <Settings className="w-4 h-4 text-primary" />
                  Project Settings
                </h3>
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-tight">Configuration for {project.short_id}</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)} 
                className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form action={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-8">
              <div className="space-y-6">
                <div className="flex items-center gap-3 pb-2 border-b border-zinc-100 dark:border-zinc-900">
                  <Database className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Core Identity</span>
                </div>
                
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-normal text-zinc-500 dark:text-zinc-400">Project Name</label>
                  <input 
                    name="name" 
                    defaultValue={project.name}
                    required 
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-normal text-zinc-500 dark:text-zinc-400">Status</label>
                    <select 
                      name="status" 
                      defaultValue={project.status}
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none cursor-pointer"
                    >
                      <option value="Active">Active</option>
                      <option value="In Progress">In Progress</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-normal text-zinc-500 dark:text-zinc-400">Priority</label>
                    <select 
                      name="priority" 
                      defaultValue={project.priority}
                      required
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none cursor-pointer"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-6 pt-4">
                <div className="flex items-center gap-3 pb-2 border-b border-zinc-100 dark:border-zinc-900">
                  <Save className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Environment & Connections</span>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-normal text-zinc-500 dark:text-zinc-400">Lead Owner</label>
                  <input 
                    name="owner" 
                    defaultValue={project.owner}
                    placeholder="e.g. Vishnu Vishwakarma"
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-normal text-zinc-500 dark:text-zinc-400">Repository URL</label>
                  <input 
                    name="repositoryUrl" 
                    defaultValue={project.repository_url || ''}
                    placeholder="e.g. github.com/org/repo"
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-mono text-[11px]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-normal text-zinc-500 dark:text-zinc-400">Tech Stack (CSV)</label>
                  <input 
                    name="techStack" 
                    defaultValue={project.tech_stack?.join(', ') || ''}
                    placeholder="e.g. React, Node, PostgreSQL"
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <div className="pt-10 pb-6 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 py-3 rounded-md text-[11px] font-bold uppercase tracking-widest hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                >
                  Close
                </button>
                <button 
                  type="submit"
                  disabled={isPending}
                  className="flex-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-3 rounded-md text-[11px] font-bold uppercase tracking-widest hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
