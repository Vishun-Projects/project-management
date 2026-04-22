"use client";

import React from 'react';
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

/**
 * --- Enterprise Mastery Primitives ---
 * Simplified to match the clean, medium-weight aesthetic of /mastery.
 */

export const SectionLabel = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4", className)}>
    {children}
  </div>
);

export const PrincipleQuote = ({ title, desc, className }: { title: string; desc: string; className?: string }) => (
  <div className={cn("border-l border-primary/20 pl-6 py-0.5 mb-10 max-w-2xl animate-in fade-in duration-700", className)}>
    <h3 className="text-[17px] font-medium text-foreground tracking-tight leading-snug">{title}</h3>
    <p className="text-[13px] text-muted-foreground mt-1.5 leading-relaxed">{desc}</p>
  </div>
);

export const ConceptGrid = ({ children, cols = 3, className }: { children: React.ReactNode; cols?: number; className?: string }) => (
  <div className={cn(
    "grid gap-4 mb-10",
    cols === 4 ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" : 
    cols === 3 ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2",
    className
  )}>
    {children}
  </div>
);

export const ConceptCard = ({ label, title, desc, value, type, unit, className }: { 
  label: string; 
  title?: string;
  desc?: string; 
  value?: any;
  type?: 'ok' | 'err' | 'warn' | 'neutral';
  unit?: string;
  className?: string;
}) => (
  <div className={cn("bg-muted/10 border border-border/40 p-6 rounded-2xl space-y-2 hover:bg-muted/15 transition-all duration-300", className)}>
    <div className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">{label}</div>
    {value !== undefined ? (
      <div className={cn(
        "text-[28px] font-medium tracking-tighter tabular-nums flex items-baseline gap-1 animate-in zoom-in-95 duration-500",
        type === 'ok' && "text-emerald-500",
        type === 'err' && "text-rose-500",
        type === 'warn' && "text-amber-500",
        type === 'neutral' && "text-foreground"
      )}>
        {value ?? "—"}{unit && <span className="text-[14px] font-medium text-muted-foreground/30">{unit}</span>}
      </div>
    ) : (
      <>
        <h4 className="text-[14px] font-medium text-foreground tracking-tight">{title}</h4>
        <p className="text-[12px] text-muted-foreground leading-relaxed">{desc}</p>
      </>
    )}
  </div>
);

export const ListContainer = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("rounded-2xl border border-border/40 overflow-hidden mb-12 bg-muted/5", className)}>
    {children}
  </div>
);

export const ListRow = ({ 
  number, 
  title, 
  desc, 
  badge,
  right,
  className
}: { 
  number: string; 
  title: string; 
  desc: string;
  badge?: string;
  right?: React.ReactNode;
  className?: string;
}) => (
  <div className={cn("p-6 border-b border-border/30 last:border-b-0 hover:bg-foreground/[0.01] transition-all flex gap-6 items-start group", className)}>
    <div className="text-[11px] font-medium tabular-nums text-muted-foreground/20 w-6 shrink-0 pt-0.5">{number}</div>
    <div className="flex-1 space-y-1">
      <div className="flex items-center gap-2">
        <h4 className="text-[14px] font-medium text-foreground tracking-tight">{title}</h4>
        {badge && <Badge variant="secondary" className="text-[9px] px-2 py-0 bg-muted text-muted-foreground border-none font-medium tracking-wider">{badge}</Badge>}
      </div>
      <p className="text-[13px] text-muted-foreground leading-relaxed">{desc}</p>
    </div>
    {right && (
      <div className="text-[12px] font-medium tracking-tight text-muted-foreground bg-muted p-2 px-4 rounded-xl border border-border/30 whitespace-nowrap">
        {right}
      </div>
    )}
  </div>
);
