'use client';

import { useState } from "react";
import { UserPlus, X, Loader2, CheckCircle2 } from "lucide-react";
import { assignProjectMember } from "@/app/actions";
import { toast } from "sonner";

export default function AssignMemberModal({ 
  projectId, 
  assignableUsers 
}: { 
  projectId: string, 
  assignableUsers: any[] 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    const formData = new FormData(e.currentTarget);
    
    try {
      await assignProjectMember(formData);
      setSuccess(true);
      toast.success("Team member assigned successfully!");
      setTimeout(() => {
        setIsOpen(false);
        setSuccess(false);
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Failed to assign member");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-[10px] font-semibold uppercase tracking-normal transition-all flex items-center gap-2 shadow-sm active:scale-95"
      >
        <UserPlus className="w-3.5 h-3.5" />
        Assign Member
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900/50">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white uppercase tracking-tight">Assign to Project</h3>
                <p className="text-[10px] text-zinc-400 font-bold uppercase mt-0.5">Add an existing workspace user to this project</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)} 
                type="button"
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <input type="hidden" name="projectId" value={projectId} />
              
              {success ? (
                <div className="py-8 text-center space-y-4 animate-in zoom-in-95 duration-300">
                  <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white uppercase">Member Assigned</h4>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase mt-1">They now have access to this project workspace.</p>
                  </div>
                </div>
              ) : assignableUsers.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">All available workspace members are already assigned to this project.</p>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase mt-2">Go to Global Team Directory to invite new users.</p>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Select User</label>
                    <select 
                      required
                      name="userId"
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-3 text-xs font-bold focus:ring-1 focus:ring-primary focus:border-primary appearance-none cursor-pointer text-zinc-900 dark:text-white"
                    >
                      <option value="">Select a user...</option>
                      {assignableUsers.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Project Role</label>
                    <select 
                      required
                      name="role"
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-3 text-xs font-bold focus:ring-1 focus:ring-primary focus:border-primary appearance-none cursor-pointer text-zinc-900 dark:text-white"
                    >
                      <option value="Member">Member</option>
                      <option value="Admin">Admin</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                  </div>

                  {error && (
                    <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900/30 text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase">
                      Error: {error}
                    </div>
                  )}

                  <div className="pt-2">
                    <button 
                      disabled={isLoading}
                      type="submit"
                      className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 h-10 rounded-lg text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Assign to Project"
                      )}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </>
  );
}
