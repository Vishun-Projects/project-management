/**
 * MobilePrimitives — Shared primitive components for the mobile UI.
 * These are lightweight wrappers for common touch-optimized patterns.
 */

import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";

interface MobileListItemProps {
  icon?: React.ReactNode;
  label: string;
  sublabel?: string;
  value?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  showChevron?: boolean;
  className?: string;
}

export function MobileListItem({
  icon,
  label,
  sublabel,
  value,
  onClick,
  showChevron = true,
  className,
}: MobileListItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 p-4 bg-transparent active:bg-zinc-50 dark:active:bg-zinc-800/50 transition-colors text-left",
        className
      )}
    >
      {icon && (
        <div className="h-8 w-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0 text-zinc-500 dark:text-zinc-400">
          {icon}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">{label}</p>
        {sublabel && (
          <p className="text-[10px] text-zinc-400 mt-0.5 uppercase tracking-wide truncate">{sublabel}</p>
        )}
      </div>
      {value && <div className="shrink-0">{value}</div>}
      {showChevron && <ChevronRight className="h-4 w-4 text-zinc-300 shrink-0" />}
    </button>
  );
}

interface MobileGroupProps {
  children: React.ReactNode;
  className?: string;
}

export function MobileGroup({ children, className }: MobileGroupProps) {
  return (
    <div
      className={cn(
        "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-800/50",
        className
      )}
    >
      {children}
    </div>
  );
}

interface MobileSectionHeaderProps {
  title: string;
  action?: React.ReactNode;
}

export function MobileSectionHeader({ title, action }: MobileSectionHeaderProps) {
  return (
    <div className="flex justify-between items-center mb-3">
      <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">{title}</h3>
      {action}
    </div>
  );
}

interface MobileEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
}

export function MobileEmptyState({ icon, title, description }: MobileEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
      <div className="h-14 w-14 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-dashed border-zinc-300 dark:border-zinc-700 flex items-center justify-center mb-4 text-zinc-300 dark:text-zinc-600">
        {icon}
      </div>
      <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{title}</p>
      {description && (
        <p className="text-xs text-zinc-500 mt-1 max-w-[220px] leading-relaxed">{description}</p>
      )}
    </div>
  );
}
