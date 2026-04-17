"use client";

import { useState, useEffect } from "react";
import { 
  FolderTree, 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  ChevronRight, 
  MoreHorizontal,
  History,
  Lock,
  Tag,
  PlusCircle,
  FolderPlus,
  ArrowRight,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getModules, getTestCases } from "@/app/actions";

export default function RepositoryPage() {
  const [modules, setModules] = useState<any[]>([]);
  const [testCases, setTestCases] = useState<any[]>([]);
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Sample Project ID - in a real app, this comes from URL or Context
  const SAMPLE_PROJECT_ID = "P-1"; 

  useEffect(() => {
    async function loadInitialData() {
      try {
        const modData = await getModules(SAMPLE_PROJECT_ID);
        setModules(modData);
        if (modData.length > 0) {
          const firstModId = modData[0].id;
          setSelectedModule(firstModId);
          const tcData = await getTestCases(firstModId);
          setTestCases(tcData);
        }
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, []);

  async function handleModuleSelect(id: string) {
    setSelectedModule(id);
    setLoading(true);
    try {
      const tcData = await getTestCases(id);
      setTestCases(tcData);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex justify-between items-end mb-8 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
            Test Repository
          </h1>
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-4 flex items-center gap-2">
            <FolderTree className="w-3.5 h-3.5 text-primary" />
            Managing {testCases.length} test cases across {modules.length} modules
          </p>
        </div>
        <div className="flex gap-3">
          <button className="bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-zinc-200 transition-all flex items-center gap-2">
            <FolderPlus className="w-4 h-4" />
            New Module
          </button>
          <button className="bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest hover:shadow-xl transition-all flex items-center gap-2">
            <PlusCircle className="w-4 h-4" />
            Create Test Case
          </button>
        </div>
      </div>

      <div className="flex flex-1 gap-8 min-h-0">
        {/* Module Sidebar */}
        <div className="w-72 flex flex-col gap-6 shrink-0">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm flex-1 overflow-y-auto">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-6">Hierarchy</h3>
            <div className="space-y-1">
              {modules.map((mod) => (
                <div key={mod.id} className="space-y-1">
                  <button 
                    onClick={() => handleModuleSelect(mod.id)}
                    className={cn(
                      "w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-bold transition-all group text-left",
                      selectedModule === mod.id ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    )}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <FolderTree className={cn("w-4 h-4 shrink-0", selectedModule === mod.id ? "text-white" : "text-zinc-400 group-hover:text-primary")} />
                      <span className="truncate">{mod.name}</span>
                    </div>
                  </button>
                  {selectedModule === mod.id && mod.subModules?.length > 0 && (
                    <div className="ml-6 border-l border-zinc-100 dark:border-zinc-800 space-y-1 py-1">
                      {mod.subModules.map((sub: any) => (
                        <button key={sub.id} className="w-full text-left p-2 pl-4 text-[10px] font-bold text-zinc-500 hover:text-primary transition-colors flex items-center justify-between group">
                          {sub.name}
                          <ArrowRight className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col gap-6 min-w-0">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-4 shrink-0">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input 
                type="text" 
                placeholder="Search test cases by ID or title..." 
                className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
               <button className="p-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl hover:border-primary transition-all">
                  <Filter className="w-4 h-4 text-zinc-500" />
               </button>
            </div>
          </div>

          {/* Grid/Table */}
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm flex-1 flex flex-col min-h-0">
            <div className="grid grid-cols-12 gap-4 p-4 border-b border-zinc-100 dark:border-zinc-900 bg-zinc-50/50 dark:bg-zinc-900/50">
              <div className="col-span-2 text-[10px] font-black uppercase tracking-widest text-zinc-400">ID</div>
              <div className="col-span-6 text-[10px] font-black uppercase tracking-widest text-zinc-400">Test Title</div>
              <div className="col-span-2 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-center">Priority</div>
              <div className="col-span-2 text-[10px] font-black uppercase tracking-widest text-zinc-400 text-right">Actions</div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-900">
              {loading ? (
                <div className="flex flex-col items-center justify-center p-20 gap-4 opacity-50">
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                  <p className="text-[10px] font-black uppercase tracking-widest">Sequencing Data...</p>
                </div>
              ) : testCases.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-20 gap-4 opacity-50">
                  <FileText className="w-12 h-12 text-zinc-300" />
                  <p className="text-[10px] font-black uppercase tracking-widest">No test cases found in this module</p>
                </div>
              ) : (
                testCases.map((tc) => (
                  <div key={tc.id} className="grid grid-cols-12 gap-4 p-5 items-center hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors group">
                    <div className="col-span-2">
                      <span className="text-[10px] font-black text-zinc-400 group-hover:text-primary transition-colors tracking-tighter uppercase">{tc.shortId}</span>
                    </div>
                    <div className="col-span-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 text-zinc-400" />
                        </div>
                        <div>
                            <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-tight mb-1">{tc.title}</h4>
                            <div className="flex items-center gap-2">
                               <span className="text-[8px] font-black text-zinc-400 uppercase bg-zinc-100 dark:bg-zinc-900 px-1 rounded">{tc.status}</span>
                            </div>
                        </div>
                      </div>
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <span className={cn(
                        "text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border leading-none",
                        tc.priority === 'Critical' ? 'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950/30' : 
                        tc.priority === 'High' ? 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-rose-950/30' : 
                        'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/30'
                      )}>
                        {tc.priority}
                      </span>
                    </div>
                    <div className="col-span-2 flex justify-end gap-2">
                      <button className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                        <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
