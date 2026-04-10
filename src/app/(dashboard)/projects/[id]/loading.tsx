import { Clock } from "lucide-react";

export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <div className="h-3 w-24 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
          <div className="h-3 w-4 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
          <div className="h-3 w-24 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4 flex-1">
            <div className="flex items-center gap-3">
              <div className="h-10 w-20 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
              <div className="h-6 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-full"></div>
              <div className="h-6 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-full"></div>
            </div>
            <div className="h-4 w-1/2 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
          </div>
        </div>
      </div>

      {/* Top Value Blocks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 flex flex-col gap-4">
            <div className="h-3 w-20 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
            <div className="h-8 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
            <div className="h-2 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Main Content Area */}
        <div className="col-span-12 lg:col-span-8 space-y-8">
           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-8 ">
              <div className="flex justify-between items-end mb-8 border-b border-zinc-100 dark:border-zinc-800 pb-4">
                 <div className="h-4 w-40 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                 <div className="h-4 w-20 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
              </div>
              <div className="space-y-8">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="space-y-2">
                        <div className="h-5 w-48 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                        <div className="h-3 w-64 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                      </div>
                      <div className="h-6 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                    </div>
                    <div className="w-full bg-zinc-200 dark:bg-zinc-800 rounded-full h-1.5 mt-8 mb-2"></div>
                    <div className="flex justify-between text-xs text-zinc-400">
                      <div className="h-3 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                      <div className="h-3 w-8 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                    </div>
                  </div>
                ))}
              </div>
           </section>
        </div>

        {/* Side Panel */}
        <div className="col-span-12 lg:col-span-4 space-y-8">
           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6">
              <div className="flex justify-between items-center mb-6">
                 <div className="h-4 w-24 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                 <div className="h-4 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
              </div>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-zinc-200 dark:bg-zinc-800"></div>
                    <div className="space-y-2">
                      <div className="h-4 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                      <div className="h-3 w-20 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                    </div>
                  </div>
                ))}
              </div>
           </section>

           <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6">
              <div className="h-4 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-md mb-6"></div>
              <div className="space-y-5">
                {[...Array(3)].map((_, i) => (
                  <div key={i}>
                    <div className="flex justify-between mb-2">
                      <div className="h-3 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                      <div className="h-3 w-8 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                    </div>
                    <div className="w-full bg-zinc-200 dark:bg-zinc-800 rounded-full h-1.5"></div>
                  </div>
                ))}
              </div>
           </section>
        </div>
      </div>
    </div>
  );
}
