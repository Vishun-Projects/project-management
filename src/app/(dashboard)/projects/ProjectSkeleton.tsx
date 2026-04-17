import { cn } from "@/lib/utils";

export function ProjectCardSkeleton() {
  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 flex flex-col items-start gap-4 animate-pulse">
      <div className="flex justify-between items-start w-full gap-2">
        <div className="flex flex-col gap-2">
          <div className="h-4 w-16 bg-zinc-100 dark:bg-zinc-900 rounded" />
          <div className="h-6 w-32 bg-zinc-100 dark:bg-zinc-800 rounded" />
        </div>
        <div className="h-8 w-8 bg-zinc-100 dark:bg-zinc-900 rounded-lg" />
      </div>
      
      <div className="flex items-center gap-2">
        <div className="h-3 w-12 bg-zinc-100 dark:bg-zinc-900 rounded" />
        <div className="h-3 w-12 bg-zinc-100 dark:bg-zinc-900 rounded" />
      </div>

      <div className="w-full h-px bg-zinc-100 dark:bg-zinc-800/80 my-2" />

      <div className="flex w-full justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="h-6 w-6 rounded-md bg-zinc-100 dark:bg-zinc-800" />
          <div className="h-4 w-20 bg-zinc-100 dark:bg-zinc-900 rounded" />
        </div>
        <div className="w-20 h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full" />
      </div>
    </div>
  );
}

export function ProjectListSkeleton() {
  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden animate-pulse">
      <div className="grid grid-cols-6 px-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800">
        {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-3 w-16 bg-zinc-200 dark:bg-zinc-700 rounded" />)}
      </div>
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="grid grid-cols-6 px-6 py-6 items-center gap-4">
             <div className="h-4 w-32 bg-zinc-100 dark:bg-zinc-800 rounded" />
             <div className="h-6 w-20 bg-zinc-100 dark:bg-zinc-800 rounded-md" />
             <div className="h-4 w-24 bg-zinc-100 dark:bg-zinc-800 rounded" />
             <div className="h-7 w-7 bg-zinc-100 dark:bg-zinc-800 rounded-lg" />
             <div className="h-2 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full" />
             <div className="h-8 w-8 bg-zinc-100 dark:bg-zinc-900 rounded ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}
