"use client";

import { useState, useEffect } from "react";
import { 
  Play, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  AlertTriangle, 
  Clock, 
  User, 
  Plus, 
  Maximize2,
  MoreVertical,
  Activity,
  History,
  MessageSquare,
  Lock,
  Loader2,
  ExternalLink
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getTestRuns, getTestRun, updateTestRunResult } from "@/app/actions";
import DefectModal from "@/components/DefectModal";

export default function TestRunsPage() {
  const [testRuns, setTestRuns] = useState<any[]>([]);
  const [activeRun, setActiveRun] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [selectedResult, setSelectedResult] = useState<any>(null);
  const [showDefectModal, setShowDefectModal] = useState(false);

  // Sample Project ID
  const SAMPLE_PROJECT_ID = "P-1";

  useEffect(() => {
    async function loadData() {
      try {
        const runs = await getTestRuns(SAMPLE_PROJECT_ID);
        setTestRuns(runs);
        if (runs.length > 0) {
          const detailedRun = await getTestRun(runs[0].id);
          setActiveRun(detailedRun);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  async function handleStatusUpdate(resultId: string, status: string) {
    try {
      await updateTestRunResult(resultId, status);
      // Refresh active run data
      const updatedRun = await getTestRun(activeRun.id);
      setActiveRun(updatedRun);
    } catch (err) {
      alert("Failed to update status");
    }
  }

  const filteredResults = activeRun?.results?.filter((res: any) => {
    if (filter === 'All') return true;
    return res.status === filter;
  }) || [];

  const progress = activeRun?.results?.length 
    ? Math.round((activeRun.results.filter((r: any) => r.status !== 'Pending').length / activeRun.results.length) * 100) 
    : 0;

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[50vh] gap-4 opacity-50">
      <Loader2 className="w-10 h-10 text-primary animate-spin" />
      <p className="text-[10px] font-black uppercase tracking-widest">Waking Up Execution Engines...</p>
    </div>
  );

  if (!activeRun) return (
    <div className="flex flex-col items-center justify-center h-[50vh] gap-4 opacity-50">
      <Play className="w-12 h-12 text-zinc-300" />
      <p className="text-[10px] font-black uppercase tracking-widest">No active test runs found</p>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Run Header */}
      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-primary/5 -mr-20 -skew-x-12 pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row justify-between gap-10 relative z-10">
          <div className="space-y-6 flex-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest rounded-full border border-primary/20">
                {activeRun.shortId} • {activeRun.status}
              </span>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5 ml-2">
                <Clock className="w-3 h-3" /> Started {new Date(activeRun.createdAt).toLocaleDateString()}
              </span>
            </div>
            
            <h1 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white leading-none capitalize">
              {activeRun.name}
            </h1>

            <div className="flex items-center gap-6 pt-4">
               <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full border-2 border-primary bg-primary/10 flex items-center justify-center">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Assignee</p>
                    <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{activeRun.assignee?.name || 'Unassigned'}</p>
                  </div>
               </div>
               <div className="h-10 w-px bg-zinc-100 dark:bg-zinc-900" />
               <div className="flex flex-col gap-1.5 flex-1 max-w-xs">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                    <span className="text-zinc-400">Execution Progress</span>
                    <span className="text-primary">{progress}%</span>
                  </div>
                  <div className="h-2 bg-zinc-100 dark:bg-zinc-900 rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all duration-1000 shadow-[0_0_8px_rgba(var(--primary-rgb),0.5)]" style={{ width: `${progress}%` }} />
                  </div>
               </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
             <button className="bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:shadow-2xl transition-all flex items-center gap-2 active:scale-95">
                <Play className="w-3.5 h-3.5 fill-current" />
                Resume Execution
             </button>
             <button className="p-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl hover:border-primary transition-all shadow-sm">
                <MoreVertical className="w-5 h-5 text-zinc-400" />
             </button>
          </div>
        </div>
      </div>

      {/* Execution Board */}
      <div className="grid grid-cols-12 gap-8 min-h-0">
        <div className="col-span-12">
           <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 border-b border-zinc-100 dark:border-zinc-900 flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900/50">
                 <div className="flex items-center gap-6">
                    {['All', 'Pass', 'Fail', 'Pending'].map(t => (
                      <button 
                        key={t}
                        onClick={() => setFilter(t)}
                        className={cn(
                          "text-[10px] font-black uppercase tracking-widest transition-all relative pb-2",
                          filter === t ? "text-primary px-2" : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                        )}
                      >
                        {t}
                        {filter === t && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full" />}
                      </button>
                    ))}
                 </div>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-900">
                {filteredResults.map((res: any) => (
                  <div key={res.id} className="p-6 grid grid-cols-12 gap-6 items-center hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors group">
                     {/* TC Info */}
                     <div className="col-span-5 space-y-2">
                        <div className="flex items-center gap-2">
                           <span className="text-[10px] font-black text-zinc-400 tracking-tighter uppercase">{res.testCase.shortId}</span>
                           <span className={cn(
                             "text-[9px] font-bold px-1.5 py-0.5 rounded uppercase border",
                             res.testCase.priority === 'Critical' ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                           )}>
                             {res.testCase.priority}
                           </span>
                        </div>
                        <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100 leading-tight">{res.testCase.title}</h4>
                        {res.notes && <p className="text-[10px] font-medium text-zinc-500 italic">"{res.notes}"</p>}
                        {res.defects?.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {res.defects.map((d: any) => (
                              <span key={d.id} className="text-[8px] font-black uppercase text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20 flex items-center gap-1">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                {d.shortId}
                              </span>
                            ))}
                          </div>
                        )}
                     </div>

                     {/* Actions */}
                     <div className="col-span-5 flex justify-center items-center gap-3">
                        <button 
                          onClick={() => handleStatusUpdate(res.id, 'Pass')}
                          className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest border transition-all",
                            res.status === 'Pass' ? 'bg-emerald-500 text-white border-emerald-500 shadow-lg shadow-emerald-500/20' : 'bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-emerald-500 hover:border-emerald-500'
                          )}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Pass
                        </button>
                        <button 
                          onClick={() => handleStatusUpdate(res.id, 'Fail')}
                          className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest border transition-all",
                            res.status === 'Fail' ? 'bg-rose-500 text-white border-rose-500 shadow-lg shadow-rose-500/20' : 'bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-rose-500 hover:border-rose-500'
                          )}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Fail
                        </button>
                        <button 
                          onClick={() => handleStatusUpdate(res.id, 'Blocked')}
                          className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest border transition-all",
                            res.status === 'Blocked' ? 'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-500/20' : 'bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-amber-500 hover:border-amber-500'
                          )}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Block
                        </button>
                     </div>

                     {/* Interaction */}
                     <div className="col-span-2 flex justify-end gap-3">
                        <button className="p-2 relative group-hover:bg-zinc-100 dark:group-hover:bg-zinc-800 rounded-lg transition-all" title="Add logs">
                          <MessageSquare className="w-4 h-4 text-zinc-400" />
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedResult(res);
                            setShowDefectModal(true);
                          }}
                          className={cn(
                            "p-2 rounded-lg transition-all border",
                            res.status === 'Fail' ? 'bg-rose-500/10 border-rose-500/20 text-rose-500 animate-pulse' : 'text-zinc-300 border-transparent hover:border-zinc-200'
                          )} 
                          title="Log Defect"
                        >
                          <Activity className="w-4 h-4" />
                        </button>
                     </div>
                  </div>
                ))}
              </div>
           </div>
        </div>
      </div>

      {showDefectModal && selectedResult && (
        <DefectModal 
          resultId={selectedResult.id} 
          testCaseTitle={selectedResult.testCase.title}
          onClose={() => setShowDefectModal(false)}
          onSuccess={async () => {
            setShowDefectModal(false);
            const updatedRun = await getTestRun(activeRun.id);
            setActiveRun(updatedRun);
          }}
        />
      )}
    </div>
  );
}
