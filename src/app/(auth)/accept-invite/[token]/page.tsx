import { getInvitation, acceptInvitation } from "@/app/actions";
import { Shield, UserPlus, KeyRound, Loader2, AlertCircle } from "lucide-react";
import { redirect } from "next/navigation";

export default async function AcceptInvitePage({ params }: { params: { token: string } }) {
  const { token } = await params;
  const invitation = await getInvitation(token);

  if (!invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 max-w-md w-full text-center space-y-6 shadow-xl">
          <div className="w-16 h-16 bg-rose-100 dark:bg-rose-900/30 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white uppercase tracking-tight">Invalid Invitation</h2>
            <p className="text-sm text-zinc-500 font-medium">This invitation link has expired or reached its maximum usage limit.</p>
          </div>
          <a href="/login" className="block w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-3 rounded-xl text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all">
            Return to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-6">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col md:flex-row">
        {/* Sidebar Info */}
        <div className="bg-primary p-8 md:w-48 flex flex-col justify-between text-primary-foreground hidden md:flex">
          <Shield className="w-8 h-8 opacity-80" />
          <div className="space-y-4">
            <div className="w-8 h-1 bg-white/40 rounded-full" />
            <p className="text-[10px] font-bold uppercase tracking-widest leading-relaxed">
              Accepting access as {invitation.role?.name} protocol.
            </p>
          </div>
        </div>

        {/* Form Section */}
        <div className="flex-1 p-8 space-y-8">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white uppercase tracking-tighter">Initialize Identity</h2>
            <p className="text-[11px] text-zinc-400 font-bold uppercase tracking-widest">Target Email: {invitation.email}</p>
          </div>

          <form action={async (formData) => {
            'use server';
            await acceptInvitation(token, formData);
            redirect('/');
          }} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                <UserPlus className="w-3 h-3" />
                Full Legal Name
              </label>
              <input 
                required
                name="name"
                type="text"
                placeholder="VISHNU VISHWAKARMA"
                className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary transition-all text-zinc-900 dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                <KeyRound className="w-3 h-3" />
                Secure Access Pattern
              </label>
              <input 
                required
                name="password"
                type="password"
                placeholder="••••••••••••"
                className="w-full bg-zinc-50 dark:bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary transition-all text-zinc-900 dark:text-white"
              />
            </div>

            <div className="pt-4">
              <button 
                type="submit"
                className="w-full bg-primary text-white py-4 rounded-xl text-xs font-bold uppercase tracking-[0.2em] hover:shadow-lg hover:shadow-primary/30 transition-all flex items-center justify-center gap-2 group"
              >
                Establish System Presence
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse group-hover:scale-125 transition-all" />
              </button>
            </div>
          </form>

          <p className="text-[9px] text-zinc-400 font-bold uppercase text-center leading-relaxed">
            By proceeding, you acknowledge standard operational security protocols and role-based data limitations.
          </p>
        </div>
      </div>
    </div>
  );
}
