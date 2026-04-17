'use client';

import { useState, useEffect } from "react";
import { UserPlus, X, Loader2, CheckCircle2 } from "lucide-react";
import { inviteUser, getRoles } from "@/app/actions";
import { Role } from "@/types";

export default function InviteUserModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [invitedEmail, setInvitedEmail] = useState("");
  const [roles, setRoles] = useState<Role[]>([]);

  useEffect(() => {
    if (isOpen) {
      getRoles().then(setRoles);
    }
  }, [isOpen]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    
    try {
      await inviteUser(formData);
      setInvitedEmail(email);
      setSuccess(true);
      setTimeout(() => {
        setIsOpen(false);
        setSuccess(false);
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Failed to send invitation");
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
        Invite Member
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900/50">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white uppercase tracking-tight">Invite New Member</h3>
                <p className="text-[10px] text-zinc-400 font-bold uppercase mt-0.5">Send an invitation email to a new team member</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {success ? (
                <div className="py-8 text-center space-y-4 animate-in zoom-in-95 duration-300">
                  <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white uppercase">Invitation Sent</h4>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase mt-1">Successfully sent invitation to {invitedEmail}</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Target Email Address</label>
                    <input 
                      required
                      name="email"
                      type="email"
                      placeholder="user@example.com"
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-2.5 text-xs font-bold focus:ring-1 focus:ring-primary focus:border-primary transition-all text-zinc-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Access Protocol (Role)</label>
                    <select 
                      required
                      name="roleId"
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-2.5 text-xs font-bold focus:ring-1 focus:ring-primary focus:border-primary transition-all text-zinc-900 dark:text-white appearance-none cursor-pointer"
                    >
                      <option value="">Select Role Security Level...</option>
                      {roles.map(role => (
                        <option key={role.id} value={role.id}>{role.name} - {role.description}</option>
                      ))}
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
                        "Send Invitation"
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
