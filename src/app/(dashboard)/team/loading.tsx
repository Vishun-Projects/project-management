import { FileDown, Search } from "lucide-react";

export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex justify-between items-end">
        <div>
          <div className="h-8 w-72 bg-zinc-200 dark:bg-zinc-800 rounded-md mb-3"></div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800"></span>
            <div className="h-3 w-96 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
          </div>
        </div>
        <div className="flex gap-3">
          <div className="h-9 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-lg"></div>
          <div className="h-9 w-28 bg-zinc-200 dark:bg-zinc-800 rounded-lg"></div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md overflow-hidden">
        {/* Filters Top Bar Skeleton */}
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50 flex justify-between items-center">
          <div className="flex gap-6 items-center">
            <div className="h-3 w-20 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
            <div className="flex gap-2">
              <div className="h-7 w-12 bg-zinc-300 dark:bg-zinc-700 rounded-lg"></div>
              <div className="h-7 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-lg"></div>
              <div className="h-7 w-20 bg-zinc-200 dark:bg-zinc-800 rounded-lg"></div>
              <div className="h-7 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-lg"></div>
            </div>
          </div>
          <div className="flex items-center gap-3 relative">
             <Search className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-700 absolute left-0" />
             <div className="pl-6 h-4 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
          </div>
        </div>

        {/* Table Skeleton */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-100 dark:border-zinc-800">
              <tr>
                <th className="px-6 py-4"><div className="h-3 w-12 bg-zinc-200 dark:bg-zinc-800 rounded-sm"></div></th>
                <th className="px-6 py-4"><div className="h-3 w-28 bg-zinc-200 dark:bg-zinc-800 rounded-sm"></div></th>
                <th className="px-6 py-4"><div className="h-3 w-10 bg-zinc-200 dark:bg-zinc-800 rounded-sm"></div></th>
                <th className="px-6 py-4"><div className="h-3 w-12 bg-zinc-200 dark:bg-zinc-800 rounded-sm"></div></th>
                <th className="px-6 py-4 text-right"><div className="h-3 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-sm ml-auto"></div></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {[...Array(5)].map((_, i) => (
                <tr key={i}>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-md bg-zinc-200 dark:bg-zinc-800"></div>
                      <div>
                        <div className="h-4 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-md mb-2"></div>
                        <div className="h-3 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="h-4 w-48 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="h-6 w-16 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800"></div>
                      <div className="h-3 w-12 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex justify-end gap-2">
                       <div className="w-6 h-6 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                       <div className="w-6 h-6 bg-zinc-200 dark:bg-zinc-800 rounded-md"></div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
