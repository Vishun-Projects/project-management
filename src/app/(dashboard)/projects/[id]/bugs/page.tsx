"use client";

import { useState, use } from "react";
import { 
  ShieldAlert, 
  Bug, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Filter, 
  MoreHorizontal, 
  ExternalLink,
  ChevronDown,
  Layers,
  Inbox,
  ArrowUpRight,
  User,
  Activity,
  Zap,
  LayoutGrid,
  List
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getBugs, updateDefectStatus, bulkUpdateDefects, getTasks } from "@/app/actions";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox"; 
import { DefectForm } from "@/components/bugs/DefectForm";
import { DefectDetail } from "@/components/bugs/DefectDetail";

export default function ProjectBugsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedBug, setSelectedBug] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data: bugs = [], isLoading } = useQuery({
    queryKey: ["bugs", id],
    queryFn: () => getBugs(id),
    refetchInterval: 30000,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", id],
    queryFn: () => getTasks(id, true),
    staleTime: 1000 * 60 * 5,
  });

  // Calculate Stats
  const criticalCount = bugs.filter((b: any) => b.severity === 'Critical' && b.status !== 'Done').length;
  const inProductionCount = bugs.filter((b: any) => b.environment === 'Production' && b.status !== 'Done').length;
  
  const resolvedBugs = bugs.filter((b: any) => b.status === 'Done' && b.updatedAt);
  const avgMttr = resolvedBugs.length > 0
    ? resolvedBugs.reduce((acc: number, b: any) => acc + (new Date(b.updatedAt).getTime() - new Date(b.createdAt).getTime()), 0) / resolvedBugs.length
    : 0;
  const mttrDisplay = avgMttr > 0 ? (avgMttr / (1000 * 60 * 60)).toFixed(1) + 'h' : '0h';

  const today = new Date().setHours(0, 0, 0, 0);
  const reportedToday = bugs.filter((b: any) => new Date(b.createdAt).getTime() >= today).length;

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string, status: string }) => updateDefectStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bugs", id] });
      toast.success("Bug status updated");
    }
  });

  const bulkMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[], status: string }) => bulkUpdateDefects(ids, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bugs", id] });
      setSelectedIds(new Set());
      toast.success("Bulk update successful");
    }
  });

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <DefectForm 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        tasks={tasks}
        projectId={id}
      />

      <DefectDetail 
        bug={selectedBug} 
        onClose={() => setSelectedBug(null)} 
      />

      {/* Bug Header & Quick Stats */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
            Project Defects
          </h1>
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-4 flex items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
            Triage Control Center • {bugs.length} Issues Identified
          </p>
        </div>
        <div className="flex items-center gap-3">
           <div className="flex bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-1 rounded-lg shadow-sm">
              <button 
                onClick={() => setViewMode('list')}
                className={cn("p-1.5 rounded-md transition-all", viewMode === 'list' ? "bg-zinc-100 dark:bg-zinc-800 shadow-sm" : "hover:bg-zinc-50 dark:hover:bg-zinc-900")}
              >
                <List className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
              </button>
              <button 
                onClick={() => setViewMode('grid')}
                className={cn("p-1.5 rounded-md transition-all", viewMode === 'grid' ? "bg-zinc-100 dark:bg-zinc-800 shadow-sm" : "hover:bg-zinc-50 dark:hover:bg-zinc-900")}
              >
                <LayoutGrid className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
              </button>
           </div>
           <button 
            onClick={() => setIsFormOpen(true)}
            className="bg-rose-600 hover:bg-rose-500 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-xl shadow-rose-600/20 flex items-center gap-2.5 group active:scale-95"
           >
             <Bug className="w-4 h-4 group-hover:rotate-12 transition-transform" />
             Log Project Bug
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <BugStat label="Critical" value={criticalCount} color="text-rose-600" bg="bg-rose-500/5" />
        <BugStat label="In Production" value={inProductionCount} color="text-zinc-900 dark:text-white" />
        <BugStat label="MTTR" value={mttrDisplay} color="text-emerald-500" />
        <BugStat label="Reported Today" value={reportedToday} color="text-zinc-500" />
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}
            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900 rounded-lg text-[10px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all"
          >
            {viewMode === 'list' ? <LayoutGrid className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}
            {viewMode === 'list' ? "Switch to Board" : "Switch to Table"}
          </button>
          <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-2" />
          <FilterButton label="Severity" count={4} />
          <FilterButton label="Environment" />
        </div>
        <div className="relative">
           <Filter className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
           <input 
            type="text" 
            placeholder="Quick search..." 
            className="pl-9 pr-4 py-2 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary w-64 font-medium" 
           />
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 min-h-[500px]">
          {['New', 'Triaged', 'In Fix', 'Done'].map(status => (
            <div key={status} className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">{status}</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-full border border-zinc-200/50 dark:border-zinc-700/50">
                  {bugs.filter((b: any) => b.status === status).length}
                </span>
              </div>
              <div className="flex-1 bg-zinc-50/50 dark:bg-zinc-900/20 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 p-3 space-y-3">
                 {bugs.filter((b: any) => b.status === status).map((bug: any) => (
                   <div 
                    key={bug.id} 
                    className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm hover:border-primary/50 transition-all group cursor-pointer active:scale-95"
                    onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBug(bug);
                    }}
                   >
                      <div className="flex justify-between items-start mb-3">
                         <span className="text-[9px] font-black text-zinc-400 uppercase tracking-tighter">{bug.shortId}</span>
                         <div className={cn(
                           "w-1.5 h-1.5 rounded-full",
                           bug.severity === 'Critical' ? 'bg-rose-500 shadow-[0_0_6px_#f43f5e]' : 
                           bug.severity === 'High' ? 'bg-orange-500' : 'bg-amber-400'
                         )} />
                      </div>
                      <p className="text-[11px] font-bold text-zinc-800 dark:text-zinc-100 leading-tight mb-4 line-clamp-2 uppercase">
                        {bug.title}
                      </p>
                      <div className="flex items-center justify-between">
                         <EnvBadge env={bug.environment || 'Dev'} />
                         <ArrowUpRight className="w-3 h-3 text-zinc-300 group-hover:text-primary transition-colors" />
                      </div>
                   </div>
                 ))}
                 {bugs.filter((b: any) => b.status === status).length === 0 && (
                   <div className="h-20 flex items-center justify-center opacity-20">
                      <Zap className="w-4 h-4 text-zinc-400" />
                   </div>
                 )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-900/50 border-b border-zinc-100 dark:border-zinc-900">
              <th className="px-6 py-4 w-10">
                <input 
                  type="checkbox" 
                  className="rounded border-zinc-300"
                  onChange={(e) => {
                    if (e.target.checked) setSelectedIds(new Set(bugs.map((b: any) => b.id)));
                    else setSelectedIds(new Set());
                  }}
                  checked={selectedIds.size === bugs.length && bugs.length > 0}
                />
              </th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">ID</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Bug Detail</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Status</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Environment</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Owner</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400">Age</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-400"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
            {bugs.map((bug: any) => (
              <tr 
                key={bug.id} 
                className={cn("hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors group cursor-pointer", selectedIds.has(bug.id) && "bg-primary/5")}
                onClick={() => setSelectedBug(bug)}
              >
                <td className="px-6 py-5">
                  <input 
                    type="checkbox" 
                    className="rounded border-zinc-300"
                    checked={selectedIds.has(bug.id)}
                    onChange={() => toggleSelect(bug.id)}
                  />
                </td>
                <td className="px-6 py-5">
                   <span className="text-xs font-black text-zinc-400 tracking-tighter uppercase">{bug.shortId}</span>
                </td>
                <td className="px-6 py-5">
                   <div className="flex items-center gap-3">
                     <div className={cn(
                       "w-2 h-2 rounded-full shrink-0 animate-pulse",
                       bug.severity === 'Critical' ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]' : 
                       bug.severity === 'High' ? 'bg-orange-500' :
                       bug.severity === 'Medium' ? 'bg-amber-400' : 'bg-zinc-300'
                     )} />
                      <div>
                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-tight group-hover:text-primary transition-colors">
                           {bug.title}
                           {bug.isRegression && (
                             <span className="ml-2 px-1.5 py-0.5 bg-rose-500/10 text-rose-500 text-[8px] font-black uppercase tracking-widest rounded border border-rose-500/20">Regression</span>
                           )}
                        </p>
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1 inline-block">
                          {bug.severity} Severity
                        </span>
                      </div>
                   </div>
                </td>
                <td className="px-6 py-5">
                   <button 
                    disabled={statusMutation.isPending}
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextStatus: any = {
                        'New': 'Triaged',
                        'Triaged': 'In Fix',
                        'In Fix': 'QA',
                        'QA': 'Done',
                        'Done': 'New'
                      };
                      statusMutation.mutate({ id: bug.id, status: nextStatus[bug.status] || 'New' });
                    }}
                   >
                     <StatusBadge status={bug.status} />
                   </button>
                </td>
                <td className="px-6 py-5">
                   <EnvBadge env={bug.environment || 'Unknown'} />
                </td>
                <td className="px-6 py-5">
                   <div className="flex items-center gap-2">
                     <div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center">
                        <User className="w-3 h-3 text-zinc-400" />
                     </div>
                     <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Assigned</span>
                   </div>
                </td>
                <td className="px-6 py-5 whitespace-nowrap">
                   <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
                     {new Date(bug.createdAt).toLocaleDateString()}
                   </span>
                </td>
                <td className="px-6 py-5 text-right">
                   <button className="p-2 hover:bg-white dark:hover:bg-zinc-800 rounded-lg transition-all opacity-0 group-hover:opacity-100 border border-zinc-200 dark:border-zinc-700 shadow-sm">
                      <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                   </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Empty State Mock */}
        {bugs.length === 0 && (
          <div className="py-20 text-center">
             <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-4">
               <Bug className="w-8 h-8 text-zinc-300" />
             </div>
             <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">No active bugs found in this project</p>
          </div>
        )}
      </div>
     )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-zinc-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-6 border border-white/10 animate-in slide-in-from-bottom-8 z-50">
           <div className="flex items-center gap-3 pr-6 border-r border-white/10">
              <span className="text-xs font-bold bg-primary px-2 py-0.5 rounded-md">{selectedIds.size}</span>
              <span className="text-xs font-black uppercase tracking-widest text-zinc-400">Selected</span>
           </div>
           <div className="flex items-center gap-3">
              <button 
                onClick={() => bulkMutation.mutate({ ids: Array.from(selectedIds), status: 'Triaged' })}
                disabled={bulkMutation.isPending}
                className="text-[10px] font-black uppercase tracking-widest hover:text-primary transition-colors disabled:opacity-50"
              >
                Bulk Triage
              </button>
              <button 
                onClick={() => bulkMutation.mutate({ ids: Array.from(selectedIds), status: 'Done' })}
                disabled={bulkMutation.isPending}
                className="text-[10px] font-black uppercase tracking-widest text-emerald-500 hover:text-emerald-400 transition-colors disabled:opacity-50"
              >
                Mark Fixed
              </button>
              <button 
                onClick={() => setSelectedIds(new Set())}
                className="text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Clear
              </button>
           </div>
        </div>
      )}
    </div>
  );
}

function BugStat({ label, value, color, bg }: any) {
  return (
    <div className={cn("bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 rounded-xl shadow-sm", bg)}>
      <div className="text-2xl font-bold tracking-tighter tabular-nums mb-1 leading-none shadow-sm flex items-baseline gap-2">
        <span className={color}>{value}</span>
      </div>
      <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">{label}</div>
    </div>
  );
}

function FilterButton({ label, count }: any) {
  return (
    <button className="flex items-center gap-2 px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 rounded-lg transition-all">
       <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 dark:text-zinc-400">{label}</span>
       {count && <span className="bg-primary text-white text-[9px] px-1.5 rounded-full">{count}</span>}
       <ChevronDown className="w-3 h-3 text-zinc-400" />
    </button>
  );
}

function StatusBadge({ status }: any) {
  const styles: any = {
    'In Fix': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    'New': 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    'QA': 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    'Done': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    'Triaged': 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
  };
  return (
    <span className={cn("px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border", styles[status])}>
      {status}
    </span>
  );
}

function EnvBadge({ env }: any) {
  const styles: any = {
    'Production': 'text-rose-600 bg-rose-50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900',
    'Staging': 'text-amber-600 bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900',
    'Dev': 'text-blue-600 bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900'
  };
  return (
    <span className={cn("px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-tighter border", styles[env])}>
      {env}
    </span>
  );
}
