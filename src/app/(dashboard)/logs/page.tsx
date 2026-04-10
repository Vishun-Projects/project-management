import { 
  ScrollText, 
  AlertCircle, 
  Info, 
  CheckCircle2,
  Terminal,
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getLogs } from "@/app/actions";
import { AddLogForm } from "./AddLogForm";

export default async function LogsPage() {
  const logs = await getLogs();

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2">
            <Terminal className="w-5 h-5" />
            System Logs
          </h2>
          <p className="text-sm text-zinc-500 mt-1">
            Real-time audit trail of infrastructure events and system processes.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors shadow-sm">
            <Filter className="w-4 h-4" /> Filter
          </button>
          <AddLogForm />
        </div>
      </header>

      {/* Terminal View Container */}
      <div className="bg-zinc-950 rounded-xl border border-zinc-800/80 overflow-hidden flex flex-col font-mono shadow-2xl relative h-[600px] ring-1 ring-white/5">
        
        {/* Terminal Header Bar */}
        <div className="bg-zinc-900/50 px-4 py-3 border-b border-zinc-800/80 flex items-center justify-between backdrop-blur-sm">
           <div className="flex gap-2">
             <div className="w-3 h-3 rounded-full bg-red-500/80 hover:bg-red-500 transition-colors"></div>
             <div className="w-3 h-3 rounded-full bg-amber-500/80 hover:bg-amber-500 transition-colors"></div>
             <div className="w-3 h-3 rounded-full bg-emerald-500/80 hover:bg-emerald-500 transition-colors"></div>
           </div>
           <span className="text-[10px] text-zinc-500 font-semibold tracking-widest uppercase">root@precision-erp-master: ~</span>
           <div className="w-16"></div>
        </div>
        
        {/* Log Entries */}
        <div className="p-5 overflow-y-auto space-y-2 flex-1">
          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-zinc-600">
              <ScrollText className="w-8 h-8 opacity-30" />
              <p className="text-sm font-medium">No logs yet. Add your first system event above.</p>
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6 text-sm hover:bg-zinc-900/40 p-1.5 rounded-md transition-colors group">
                <div className="flex items-center gap-4 shrink-0 sm:w-56">
                  <span className="text-zinc-500 tabular-nums text-xs">
                    {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                  <span className="text-zinc-600/80 uppercase tracking-wider text-[10px] font-bold truncate">
                    {log.source}
                  </span>
                </div>
                <div className="flex items-start gap-3 flex-1">
                  <div className="mt-0.5">
                    <LogIcon type={log.type} />
                  </div>
                  <span className={cn(
                    "font-medium tracking-tight",
                    log.type === 'error' && "text-red-400/90",
                    log.type === 'info' && "text-blue-400/90",
                    log.type === 'success' && "text-emerald-400/90"
                  )}>
                    <span className="opacity-50 mr-2">{'>'}</span>
                    {log.message}
                  </span>
                  <span className="opacity-0 group-hover:opacity-100 text-zinc-700 text-[10px] ml-auto transition-opacity mt-1">
                    {log.short_id}
                  </span>
                </div>
              </div>
            ))
          )}
          
          <div className="flex items-center gap-2 text-sm text-zinc-500 pt-6 animate-pulse px-1.5">
            <span className="text-zinc-400 font-black">_</span>
            <span className="text-zinc-600 tracking-tight">Syslog daemon listening on port 514...</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function LogIcon({ type }: { type: string }) {
  if (type === 'error') return <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />;
  if (type === 'info') return <Info className="w-3.5 h-3.5 text-blue-500 shrink-0" />;
  if (type === 'success') return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />;
  return <ScrollText className="w-3.5 h-3.5 text-zinc-500 shrink-0" />;
}
