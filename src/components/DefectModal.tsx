"use client";

import { useState } from "react";
import { 
  X, 
  AlertTriangle, 
  Upload, 
  Loader2, 
  ShieldAlert,
  Paperclip,
  Trash2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createDefect } from "@/app/actions";

interface DefectModalProps {
  resultId: string;
  testCaseTitle: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DefectModal({ resultId, testCaseTitle, onClose, onSuccess }: DefectModalProps) {
  const [loading, setLoading] = useState(false);
  const [evidence, setEvidence] = useState<File[]>([]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("resultId", resultId);
    evidence.forEach(file => formData.append("evidence", file));

    try {
      await createDefect(formData);
      onSuccess();
    } catch (err) {
      console.error(err);
      alert("Failed to log defect");
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      setEvidence(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  }

  function removeFile(index: number) {
    setEvidence(prev => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
      <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl p-8 space-y-6 animate-in zoom-in-95 duration-300">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/30 rounded-2xl flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-rose-500" />
            </div>
            <div>
              <h2 className="text-xl font-black text-zinc-900 dark:text-white leading-tight">Log Defect</h2>
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mt-1">Ref: {testCaseTitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all">
            <X className="w-5 h-5 text-zinc-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Issue Headline</label>
            <input 
              name="title"
              required
              placeholder="Brief description of the failure..."
              className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Severity</label>
              <select 
                name="severity"
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Blocker">Blocker</option>
              </select>
            </div>
             <div className="space-y-2 flex flex-col pt-6">
                <label className="relative group cursor-pointer h-full">
                  <div className="w-full h-full border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-center gap-2 hover:border-primary transition-all bg-zinc-50/50 dark:bg-zinc-950/20">
                    <Upload className="w-4 h-4 text-zinc-400 group-hover:text-primary" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 group-hover:text-primary transition-colors">Attach Evidence</span>
                  </div>
                  <input type="file" multiple className="hidden" onChange={handleFileChange} />
                </label>
             </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Detail Reproduction Steps</label>
            <textarea 
              name="description"
              rows={4}
              placeholder="What happened? What was expected?"
              className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
            />
          </div>

          {evidence.length > 0 && (
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 ml-1">Attachments ({evidence.length})</label>
              <div className="flex flex-wrap gap-2">
                {evidence.map((file, i) => (
                  <div key={i} className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 max-w-[200px]">
                    <Paperclip className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span className="text-[10px] font-bold truncate text-zinc-600 dark:text-zinc-400">{file.name}</span>
                    <button type="button" onClick={() => removeFile(i)} className="p-1 hover:bg-rose-100 rounded text-rose-500 transition-colors">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-4 pt-4">
             <button 
                type="button" 
                onClick={onClose}
                className="flex-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-zinc-200 transition-all"
             >
               Discard
             </button>
             <button 
                type="submit"
                disabled={loading}
                className="flex-[2] bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl hover:shadow-2xl transition-all disabled:opacity-50 flex items-center justify-center gap-3"
             >
               {loading && <Loader2 className="w-4 h-4 animate-spin" />}
               {loading ? "Registering..." : "Submit Defect"}
             </button>
          </div>
        </form>
      </div>
    </div>
  );
}
