"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getBugs, updateDefectStatus } from "@/app/actions";
import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import { Bug, AlertTriangle, CheckCircle2, Plus, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function MobileBugsList() {
  const queryClient = useQueryClient();
  const [activeFilter, setActiveFilter] = useState("All");

  const { data: bugs = [], isLoading } = useQuery({
    queryKey: ["bugs"],
    queryFn: () => getBugs(),
    refetchInterval: 30000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateDefectStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bugs"] });
      toast.success("Bug status updated");
    },
  });

  const filters = ["All", "Critical", "High", "New", "Mine"];
  const filteredBugs = bugs.filter((b: any) => {
    if (activeFilter === "All") return true;
    if (activeFilter === "Critical") return b.severity === "Critical";
    if (activeFilter === "High") return b.severity === "High";
    if (activeFilter === "New") return b.status === "New";
    return true;
  });

  const criticalCount = bugs.filter((b: any) => b.severity === "Critical" && b.status !== "Done").length;
  const highCount = bugs.filter((b: any) => b.severity === "High" && b.status !== "Done").length;
  const openCount = bugs.filter((b: any) => b.status !== "Done").length;
  const totalCount = bugs.length;

  const getSeverityAccent = (severity: string) => {
    switch (severity) {
      case "Critical": return "#ef4444";
      case "High": return "#f97316";
      case "Medium": return "#eab308";
      default: return "#9ca3af";
    }
  };

  const getStatusVariant = (status: string): "info" | "success" | "warning" | "danger" => {
    switch (status) {
      case "Done": return "success";
      case "In Fix": return "info";
      case "QA": return "warning";
      default: return "danger";
    }
  };

  return (
    <div className="space-y-4">
      {/* Stats Header — 2x2 grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{criticalCount}</p>
          <p className="text-[10px] font-bold text-red-500/80 uppercase tracking-wider mt-0.5">Critical</p>
        </div>
        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-100 dark:border-orange-900/30 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-orange-500">{highCount}</p>
          <p className="text-[10px] font-bold text-orange-500/80 uppercase tracking-wider mt-0.5">High</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-zinc-900 dark:text-white">{openCount}</p>
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mt-0.5">Open</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-zinc-900 dark:text-white">{totalCount}</p>
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mt-0.5">Total</p>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors",
              f === activeFilter
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-white dark:bg-zinc-900 text-zinc-500 border border-zinc-200 dark:border-zinc-800"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Bugs List */}
      <div className="space-y-3 pb-8">
        {isLoading && (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="h-24 bg-zinc-100 dark:bg-zinc-900 rounded-2xl animate-pulse" />
            ))}
          </div>
        )}

        {!isLoading && filteredBugs.map((bug: any) => (
          <MobileCard key={bug.id} accentColor={getSeverityAccent(bug.severity)} className="space-y-2">
            <div className="flex justify-between items-start">
              <span className="font-mono text-[9px] text-zinc-400 uppercase">{bug.shortId}</span>
              <MobileBadge variant={getStatusVariant(bug.status)}>{bug.status}</MobileBadge>
            </div>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2">{bug.title}</h4>
            <div className="flex items-center justify-between pt-1 border-t border-zinc-100 dark:border-zinc-800/50">
              <div className="flex items-center gap-2">
                <span className={cn(
                  "text-[9px] font-bold uppercase px-2 py-0.5 rounded border",
                  bug.severity === 'Critical' ? 'text-red-600 bg-red-50 border-red-100 dark:bg-red-900/20 dark:border-red-900/30 dark:text-red-400' :
                  bug.severity === 'High' ? 'text-orange-600 bg-orange-50 border-orange-100 dark:bg-orange-900/20 dark:border-orange-900/30 dark:text-orange-400' :
                  'text-zinc-500 bg-zinc-50 border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700'
                )}>
                  {bug.severity}
                </span>
                {bug.environment && (
                  <span className="text-[9px] font-bold text-zinc-400 uppercase">{bug.environment}</span>
                )}
              </div>
              <span className="text-[9px] text-zinc-400 uppercase">{new Date(bug.createdAt).toLocaleDateString()}</span>
            </div>
          </MobileCard>
        ))}

        {!isLoading && filteredBugs.length === 0 && (
          <div className="flex flex-col items-center justify-center pt-16 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mb-3" />
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">All Clear!</p>
            <p className="text-xs text-zinc-500 mt-1">No bugs matching this filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
