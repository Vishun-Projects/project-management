"use client";

import { useState } from "react";
import { X, Rocket, Tag, Calendar, FileText, Globe, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createRelease } from "@/app/actions";
import { toast } from "sonner";

export function ReleaseForm({ 
  isOpen, 
  onClose,
  projectId: initialProjectId
}: { 
  isOpen: boolean, 
  onClose: () => void,
  projectId: string 
}) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    version: "",
    notes: "",
    projectId: initialProjectId
  });

  const mutation = useMutation({
    mutationFn: (data: any) => createRelease(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["releases", initialProjectId] });
      toast.success("Release scheduled successfully");
      onClose();
      setFormData({ version: "", notes: "", projectId: initialProjectId });
    }
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      ...formData,
      releaseDate: new Date()
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-xl bg-white dark:bg-zinc-950 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 border-l border-zinc-200 dark:border-zinc-800">
        {/* Header */}
        <div className="px-8 py-6 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Rocket className="w-5 h-5 text-primary" />
             </div>
             <div>
               <h2 className="text-lg font-bold text-zinc-900 dark:text-white leading-none">Schedule Release</h2>
               <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1.5">Deployment Framework v4</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-full transition-all">
            <X className="w-5 h-5 text-zinc-400" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8">
          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2">
               <Tag className="w-3.5 h-3.5" /> Semantic Version
            </label>
            <input 
              required
              value={formData.version}
              onChange={e => setFormData({...formData, version: e.target.value})}
              placeholder="e.g. v1.5.0-rc.1"
              className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2">
               <FileText className="w-3.5 h-3.5" /> Summary of Changes
            </label>
            <textarea 
              rows={5}
              value={formData.notes}
              onChange={e => setFormData({...formData, notes: e.target.value})}
              placeholder="Highlight key features and bug fixes..."
              className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-6 pt-6 border-t border-zinc-100 dark:border-zinc-900">
             <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 space-y-2">
                <Calendar className="w-4 h-4 text-zinc-400" />
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Target Date</p>
                <p className="text-xs font-bold text-zinc-900 dark:text-white">Immediate (Live)</p>
             </div>
             <div className="p-4 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 space-y-2">
                <Globe className="w-4 h-4 text-zinc-400" />
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Environment</p>
                <p className="text-xs font-bold text-emerald-500">Global Production</p>
             </div>
          </div>

          <div className="p-4 bg-primary/5 rounded-xl border border-primary/10 flex items-center gap-4">
             <Zap className="w-5 h-5 text-primary" />
             <p className="text-[10px] font-bold text-primary/80 leading-relaxed italic">
                Scheduling a release will trigger the AI release note generation pipeline and notify all stakeholders.
             </p>
          </div>
        </form>

        {/* Footer */}
        <div className="p-8 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30">
          <button 
            type="submit"
            onClick={handleSubmit}
            disabled={mutation.isPending}
            className="w-full bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 py-4 rounded-xl text-xs font-black uppercase tracking-[0.2em] transition-all shadow-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {mutation.isPending ? "Initializing Deploy..." : "Authorize Production Push"}
            {!mutation.isPending && <Rocket className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
