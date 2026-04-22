"use client";

import { useState } from "react";
import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import { CheckCircle2, ChevronRight, MessageSquare, Paperclip, MoreHorizontal, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  kanban_id?: number | string;
  title: string;
  status: string;
  type: string;
  priority: string;
  column_id: string;
  assignee_id?: string | null;
  story_points?: number | null;
  project_id?: string | null;
}

interface Column {
  id: string;
  name: string;
  tasks: Task[];
}

export function MobileKanbanBoard({ initialColumns, myUserId }: { initialColumns: Column[], myUserId?: string }) {
  const [columns] = useState<Column[]>(initialColumns);
  const [activeColumnId, setActiveColumnId] = useState(initialColumns[0].id);
  const [showOnlyMine, setShowOnlyMine] = useState(false);

  const activeColumn = columns.find(c => c.id === activeColumnId);
  
  let visibleTasks = activeColumn?.tasks || [];
  if (showOnlyMine && myUserId) {
    visibleTasks = visibleTasks.filter(t => t.assignee_id === myUserId);
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical': return '#ef4444'; // red-500
      case 'High': return '#f97316';     // orange-500
      case 'Medium': return '#3b82f6';   // blue-500
      default: return '#9ca3af';         // gray-400
    }
  };

  const getPriorityVariant = (priority: string) => {
    switch (priority) {
      case 'Critical': return 'danger';
      case 'High': return 'warning';
      case 'Medium': return 'info';
      default: return 'info';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Bug': return 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400';
      case 'Feature': return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400';
      case 'Chore': return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400';
      default: return 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400';
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] space-y-4">
      {/* Top Filter Bar */}
      <div className="flex items-center justify-between pb-2">
        <button 
          onClick={() => setShowOnlyMine(!showOnlyMine)}
          className={cn(
            "px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border",
            showOnlyMine
              ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30"
              : "bg-white text-zinc-600 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800"
          )}
        >
          {showOnlyMine ? "My Tickets (Active)" : "All Tickets"}
        </button>
        <button className="h-8 w-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
           <MoreHorizontal className="h-4 w-4 text-zinc-500" />
        </button>
      </div>

      {/* Column Switcher (Pill Strip) */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 snap-x">
        {columns.map((col) => {
          const isActive = col.id === activeColumnId;
          const count = col.tasks.length;
          
          return (
            <button
              key={col.id}
              onClick={() => setActiveColumnId(col.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all shadow-sm snap-start",
                isActive 
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" 
                  : "bg-white text-zinc-600 border border-zinc-200 dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800"
              )}
            >
              <span>{col.name}</span>
              <span className={cn(
                "px-1.5 py-0.5 rounded-md text-[10px]",
                isActive 
                  ? "bg-white/20 text-white dark:bg-black/10 dark:text-zinc-900" 
                  : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
              )}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Column Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 pb-24">
        {visibleTasks.map((task) => (
          <MobileCard 
            key={task.id} 
            accentColor={getPriorityColor(task.priority)}
            className="group"
          >
            {/* Header: ID + Type Pill */}
            <div className="flex justify-between items-start mb-2">
              <span className="font-mono text-[10px] uppercase text-zinc-400">{task.project_id ? `${task.project_id}-${task.kanban_id || task.id.substring(0,4)}` : `T-${task.kanban_id || task.id.substring(0,4)}`}</span>
              <span className={cn("px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider", getTypeColor(task.type))}>
                {task.type}
              </span>
            </div>
            
            {/* Title */}
            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug mb-3">
              {task.title}
            </h4>
            
            {/* Footer: Priority + Metadata */}
            <div className="flex justify-between items-center mt-auto border-t border-zinc-100 dark:border-zinc-800/50 pt-3">
               <MobileBadge variant={getPriorityVariant(task.priority as any)}>{task.priority}</MobileBadge>
               
               <div className="flex items-center gap-3">
                 {task.story_points && (
                   <span className="flex items-center justify-center h-5 w-5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[10px] font-bold text-zinc-500">
                     {task.story_points}
                   </span>
                 )}
                 <div className="h-6 w-6 rounded-full bg-blue-100 dark:bg-blue-900/40 border border-white dark:border-zinc-800 flex items-center justify-center text-[10px] font-bold text-blue-700 dark:text-blue-300">
                    {task.assignee_id ? "JD" : "?"}
                 </div>
               </div>
            </div>
          </MobileCard>
        ))}

        {visibleTasks.length === 0 && (
          <div className="flex flex-col items-center justify-center pt-16 text-center">
            {activeColumnId === 'done' ? (
              <CheckCircle2 className="h-12 w-12 text-zinc-200 dark:text-zinc-800 mb-3" />
            ) : (
              <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-dashed border-zinc-300 dark:border-zinc-700 mb-3 flex items-center justify-center">
                <span className="text-zinc-400 font-bold">+</span>
              </div>
            )}
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-300">Empty Column</p>
            <p className="text-xs text-zinc-500 mt-1 max-w-[200px]">
              No {showOnlyMine ? "assigned " : ""}tasks here yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
