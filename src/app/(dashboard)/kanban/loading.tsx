import { Plus, Maximize2, Columns, LayoutList, MoreHorizontal } from "lucide-react";

export default function Loading() {
  return (
    <div className="flex flex-col h-[calc(100vh-theme(spacing.16))] gap-6 animate-pulse">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          <div className="h-8 w-40 bg-zinc-200 dark:bg-zinc-800 rounded-md mb-2"></div>
          <div className="h-4 w-64 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-9 w-24 bg-zinc-200 dark:bg-zinc-800 rounded-lg"></div>
          <div className="h-9 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-lg"></div>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden select-none pb-4">
        <div className="flex gap-6 h-full items-start min-w-max">
          {[...Array(4)].map((_, colIdx) => (
            <div key={colIdx} className="w-80 flex flex-col max-h-full">
              <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2.5">
                  <div className="h-4 w-24 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                  <div className="h-5 w-6 bg-zinc-200 dark:bg-zinc-800 rounded-full"></div>
                </div>
                <div className="h-4 w-4 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
              </div>

              <div className="bg-zinc-100/50 dark:bg-zinc-900/50 rounded-xl p-2.5 flex flex-col gap-3 min-h-[150px] border border-zinc-200/50 dark:border-zinc-800/50 flex-1 overflow-y-auto">
                {[...Array(3)].map((_, tIdx) => (
                  <div key={tIdx} className="bg-white dark:bg-zinc-950 p-4 rounded-lg shadow-[0_1px_3px_rgba(0,0,0,0.05)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.2)] border border-zinc-200 dark:border-zinc-800 relative group transition-all">
                     <div className="flex justify-between items-start mb-3 gap-2">
                       <div className="flex-1 space-y-2">
                         <div className="h-3 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                         <div className="h-4 w-full bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                       </div>
                       <div className="h-6 w-6 bg-zinc-200 dark:bg-zinc-800 rounded-full shrink-0"></div>
                     </div>
                     <div className="flex gap-2 mb-4">
                        <div className="h-2 w-12 bg-zinc-200 dark:bg-zinc-800 rounded-full"></div>
                     </div>
                     <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                        <div className="h-3 w-12 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                        <div className="flex items-center gap-2">
                           <div className="h-3 w-8 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                        </div>
                     </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
