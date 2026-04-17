"use client";

import { X, ExternalLink, ShieldAlert, Clock, User, MessageSquare, Terminal, Link as LinkIcon, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export function DefectDetail({ bug, onClose }: { bug: any, onClose: () => void }) {
  if (!bug) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-xl bg-white dark:bg-zinc-950 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 border-l border-zinc-200 dark:border-zinc-800">
        {/* Header */}
        <div className="px-8 py-6 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center bg-zinc-50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-4">
             <span className="text-xs font-black text-zinc-400 uppercase tracking-tighter shrink-0">{bug.shortId}</span>
             <h2 className="text-lg font-bold text-zinc-900 dark:text-white leading-tight uppercase line-clamp-1">{bug.title}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-full transition-all">
            <X className="w-5 h-5 text-zinc-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-10">
          {/* Status & Priority Row */}
          <div className="flex items-center justify-between">
             <div className="space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Current Lifecycle</p>
                <div className="flex items-center gap-2">
                   <div className={cn(
                     "px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border",
                     bug.status === 'In Fix' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                     bug.status === 'New' ? 'bg-rose-100 text-rose-700 border-rose-200' :
                     'bg-emerald-100 text-emerald-700 border-emerald-200'
                   )}>
                     {bug.status}
                   </div>
                </div>
             </div>
             <div className="text-right space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Severity Level</p>
                <div className={cn(
                  "text-xs font-bold uppercase tracking-tight flex items-center justify-end gap-2",
                  bug.severity === 'Critical' ? 'text-rose-600' : 'text-amber-500'
                )}>
                   <ShieldAlert className="w-3.5 h-3.5" />
                   {bug.severity}
                </div>
             </div>
          </div>

          {/* Description */}
          <div className="space-y-4">
             <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5" /> Description & Analysis
             </h3>
             <div className="p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed italic whitespace-pre-wrap">
                  {bug.description || "No description provided."}
                </p>
             </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-8">
             <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                    <User className="w-3.5 h-3.5" /> Assigned Triage
                </h3>
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700" />
                   <div>
                      <p className="text-xs font-bold text-zinc-900 dark:text-white">Vishunu V.</p>
                      <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Lead Engineer</p>
                   </div>
                </div>
             </div>
             <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" /> Regression Health
                </h3>
                <div className={cn(
                  "p-3 rounded-xl border flex items-center gap-3",
                  bug.isRegression ? "bg-rose-500/5 border-rose-500/10 text-rose-600" : "bg-emerald-500/5 border-emerald-500/10 text-emerald-600"
                )}>
                   <AlertTriangle className="w-4 h-4" />
                   <span className="text-[10px] font-black uppercase tracking-widest">{bug.isRegression ? "Regression Flag Active" : "Clean History"}</span>
                </div>
             </div>
          </div>

          {/* Linked Entities */}
          <div className="space-y-4 pt-6 border-t border-zinc-100 dark:border-zinc-900">
             <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                <LinkIcon className="w-3.5 h-3.5" /> Contextual Links
             </h3>
             <div className="space-y-3">
                {bug.taskId && (
                  <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl flex items-center justify-between group">
                     <div className="flex items-center gap-3">
                        <MessageSquare className="w-4 h-4 text-primary" />
                        <div>
                           <p className="text-xs font-bold text-zinc-900 dark:text-white">Associated Jira Task</p>
                           <p className="text-[10px] text-zinc-500 font-medium">Auto-synced via metadata</p>
                        </div>
                     </div>
                     <ExternalLink className="w-4 h-4 text-zinc-400 group-hover:text-primary transition-colors cursor-pointer" />
                  </div>
                )}
                <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl flex items-center justify-between group opacity-50">
                   <div className="flex items-center gap-3">
                      <Terminal className="w-4 h-4 text-zinc-400" />
                      <div>
                         <p className="text-xs font-bold text-zinc-900 dark:text-white">View Full Metadata</p>
                         <p className="text-[10px] text-zinc-500 font-medium">JSON log history</p>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-8 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30 flex gap-4">
          <button 
            className="flex-1 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 py-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all hover:opacity-90 active:scale-[0.98]"
          >
            Acknowledge & Sync
          </button>
          <button 
            disabled
            className="px-6 bg-zinc-200 dark:bg-zinc-800 text-zinc-400 py-4 rounded-xl text-xs font-black uppercase tracking-widest opacity-50 cursor-not-allowed"
          >
            Archive
          </button>
        </div>
      </div>
    </div>
  );
}
