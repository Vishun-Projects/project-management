import { Plus, List, LayoutGrid, Search, FilterX } from "lucide-react";

export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Page Header & Actions Skeleton */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="h-8 w-48 bg-zinc-200 dark:bg-zinc-800 rounded-md mb-2"></div>
          <div className="h-4 w-72 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-zinc-100 dark:bg-zinc-900 rounded-lg p-1 h-9 w-40"></div>
          <div className="h-9 w-36 bg-zinc-900 dark:bg-zinc-800 rounded-lg"></div>
        </div>
      </div>

      {/* Filters Bar Skeleton */}
      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 relative">
          <Search className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-700 absolute left-0" />
          <div className="pl-6 h-4 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
        </div>
        <div className="h-4 w-24 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
      </div>

      {/* Grid View Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 flex flex-col items-start gap-4">
            <div className="flex justify-between items-start w-full gap-2">
              <div className="flex flex-col gap-2">
                 <div className="h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                 <div className="h-6 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-md mt-1"></div>
              </div>
              <div className="flex gap-1 items-center">
                <div className="h-6 w-6 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                <div className="h-6 w-6 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-1">
              <div className="h-3 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-sm"></div>
              <span className="text-zinc-300 dark:text-zinc-700">•</span>
              <div className="flex items-center gap-1.5">
                <div className="h-1.5 w-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800"></div>
                <div className="h-3 w-12 bg-zinc-200 dark:bg-zinc-800 rounded-sm"></div>
              </div>
            </div>

            <div className="w-full h-px bg-zinc-100 dark:bg-zinc-800/80 my-2" />

            <div className="flex w-full justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="h-6 w-6 rounded-md bg-zinc-200 dark:bg-zinc-800"></div>
                <div className="h-3 w-20 bg-zinc-200 dark:bg-zinc-800 rounded-sm"></div>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
