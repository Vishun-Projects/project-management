"use client";

import { useState } from "react";
import { X, Bug, ShieldAlert, Link, TestTube, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createDefect } from "@/app/actions";
import { toast } from "sonner";

export function DefectForm({ 
  isOpen, 
  onClose, 
  tasks = [],
  projectId: initialProjectId
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  tasks?: any[],
  projectId?: string
}) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    title: "",
    severity: "Medium",
    description: "",
    environment: "Prod",
    taskId: "",
    resultId: "",
    isRegression: false,
    projectId: initialProjectId || ""
  });

  const mutation = useMutation({
    mutationFn: (fd: FormData) => createDefect(fd),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bugs"] });
      toast.success("Defect logged successfully");
      onClose();
      setFormData({
        title: "",
        severity: "Medium",
        description: "",
        environment: "Prod",
        taskId: "",
        resultId: "",
        isRegression: false,
        projectId: initialProjectId || ""
      });
    }
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("title", formData.title);
    fd.append("severity", formData.severity);
    fd.append("description", formData.description);
    fd.append("environment", formData.environment);
    fd.append("taskId", formData.taskId);
    fd.append("resultId", formData.resultId || ""); 
    fd.append("isRegression", String(formData.isRegression));
    fd.append("projectId", formData.projectId);
    mutation.mutate(fd);
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-xl bg-white dark:bg-zinc-950 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 border-l border-zinc-200 dark:border-zinc-800">
        {/* Header */}
        <div className="px-8 py-6 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                <Bug className="w-5 h-5 text-rose-500" />
             </div>
             <div>
               <h2 className="text-lg font-bold text-zinc-900 dark:text-white leading-none">Log New Defect</h2>
               <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1.5">Quality Assurance Protocol</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-full transition-all">
            <X className="w-5 h-5 text-zinc-400" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8">
          {/* Title Section */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Defect Summary</label>
            <input 
              required
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
              placeholder="e.g. Navigation drawer freezes on mobile safari"
              className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Severity Level</label>
              <select 
                value={formData.severity}
                onChange={e => setFormData({...formData, severity: e.target.value})}
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-bold focus:outline-none transition-all appearance-none"
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Environment</label>
              <select 
                value={formData.environment}
                onChange={e => setFormData({...formData, environment: e.target.value})}
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-bold focus:outline-none transition-all appearance-none"
              >
                <option>Production</option>
                <option>Staging</option>
                <option>Dev</option>
                <option>QA</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Description / Repro Steps</label>
            <textarea 
              rows={4}
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
              placeholder="Provide clear steps to reproduce the issue..."
              className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none"
            />
          </div>

          {/* Linking Section */}
          <div className="pt-6 border-t border-zinc-100 dark:border-zinc-900 space-y-6">
            <div className="flex items-center gap-2 mb-2">
               <Link className="w-3.5 h-3.5 text-zinc-400" />
               <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Contextual Linking</h3>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
                 <ShieldAlert className="w-5 h-5 text-zinc-400" />
                 <div className="flex-1">
                    <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Link to Jira Task</p>
                    <select 
                      value={formData.taskId}
                      onChange={e => setFormData({...formData, taskId: e.target.value})}
                      className="mt-2 w-full bg-transparent text-xs font-medium focus:outline-none"
                    >
                      <option value="">Select a related task (Optional)</option>
                      {tasks.map((t: any) => (
                        <option key={t.id} value={t.id}>{t.short_id || t.shortId}: {t.title}</option>
                      ))}
                    </select>
                 </div>
              </div>

              <div className="flex items-center gap-4 p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
                 <TestTube className="w-5 h-5 text-zinc-400" />
                 <div className="flex-1">
                    <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Test Result Association</p>
                    <p className="text-[10px] text-zinc-500 mt-1">Linking to a failed test run result reinforces metadata.</p>
                 </div>
              </div>
            </div>
          </div>

          {/* Regression Flag */}
          <div className="flex items-center justify-between p-4 bg-rose-500/5 rounded-xl border border-rose-500/10">
            <div className="flex items-center gap-3">
               <AlertTriangle className="w-5 h-5 text-rose-500" />
               <div>
                 <p className="text-xs font-bold text-rose-600">Mark as Regression</p>
                 <p className="text-[10px] text-rose-500/60 font-medium">This issue is a regression from a previous release.</p>
               </div>
            </div>
            <input 
              type="checkbox"
              checked={formData.isRegression}
              onChange={e => setFormData({...formData, isRegression: e.target.checked})}
              className="w-5 h-5 rounded-md accent-rose-500"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="p-8 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30">
          <button 
            type="submit"
            onClick={handleSubmit}
            disabled={mutation.isPending}
            className="w-full bg-rose-600 hover:bg-rose-500 text-white py-4 rounded-xl text-xs font-black uppercase tracking-[0.2em] transition-all shadow-xl shadow-rose-600/20 flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {mutation.isPending ? "Syncing Metadata..." : "Authorize Log Defect"}
            {!mutation.isPending && <ShieldAlert className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
