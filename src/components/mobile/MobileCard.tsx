import { cn } from "@/lib/utils";

interface MobileCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  accentColor?: string;
}

export function MobileCard({ children, className, onClick, accentColor }: MobileCardProps) {
  return (
    <div 
      className={cn(
        "relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm active:bg-zinc-50 dark:active:bg-zinc-800/50 transition-colors overflow-hidden",
        onClick && "cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      {accentColor && (
        <div 
          className="absolute top-0 left-0 bottom-0 w-1" 
          style={{ backgroundColor: accentColor }}
        />
      )}
      {children}
    </div>
  );
}

export function MobileBadge({ children, variant = 'info' }: { children: React.ReactNode, variant?: 'info' | 'success' | 'warning' | 'danger' }) {
  const styles = {
    info: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
    success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    danger: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400"
  };

  return (
    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider", styles[variant])}>
      {children}
    </span>
  );
}
