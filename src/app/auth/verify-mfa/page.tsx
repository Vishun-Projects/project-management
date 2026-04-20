"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ShieldCheck, Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { verifyMfaOtp } from "@/app/actions";
import { cn } from "@/lib/utils";

function VerifyMfaForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const email = searchParams.get("email");
  const challenge = searchParams.get("challenge");

  useEffect(() => {
    if (!email || !challenge) {
      router.push("/login");
    }
  }, [email, challenge, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await verifyMfaOtp(email!, otp, challenge!);
      if (res.success) {
        router.push("/");
      } else {
        setError(res.error || "Invalid verification code");
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-10 space-y-8 animate-in fade-in zoom-in duration-500">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white leading-none">Two-Factor Authentication</h1>
          <p className="text-sm text-zinc-500 font-medium">
            We've sent a 6-digit verification code to <span className="text-zinc-900 dark:text-white font-bold">{email}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Verification Code</label>
            <input 
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="000000"
              className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-5 py-4 text-center text-2xl font-black tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-primary transition-all placeholder:text-zinc-300 dark:placeholder:text-zinc-700"
            />
          </div>

          {error && (
            <div className="p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900/30 rounded-xl flex items-center gap-3 animate-in shake duration-500">
              <AlertCircle className="w-4 h-4 text-rose-500" />
              <p className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-tight">{error}</p>
            </div>
          )}

          <button 
            type="submit"
            disabled={loading || otp.length < 6}
            className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-4 rounded-xl text-xs font-black uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-xl shadow-black/5"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Verifying..." : "Verify & Continue"}
          </button>
        </form>

        <div className="text-center">
          <button 
            onClick={() => router.push("/login")}
            className="text-[10px] font-black uppercase tracking-widest text-zinc-400 hover:text-primary transition-colors flex items-center justify-center gap-2 mx-auto"
          >
            <ArrowLeft className="w-3 h-3" />
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VerifyMfaPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
      <VerifyMfaForm />
    </Suspense>
  );
}
