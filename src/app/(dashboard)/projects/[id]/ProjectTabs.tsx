'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LayoutDashboard, Kanban, List } from 'lucide-react';

export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const baseUrl = `/projects/${projectId}`;
  
  // Determine if active based on exact match or startsWith for children
  const isOverview = pathname === baseUrl || pathname === `${baseUrl}/`;
  const isBoard = pathname.includes('/board');
  const isBacklog = pathname.includes('/backlog');

  const tabs = [
    { label: 'Overview', href: baseUrl, active: isOverview, icon: LayoutDashboard },
    { label: 'Board', href: `${baseUrl}/board`, active: isBoard, icon: Kanban },
    { label: 'Backlog', href: `${baseUrl}/backlog`, active: isBacklog, icon: List },
  ];

  return (
    <div className="flex items-center gap-6 border-b border-zinc-200 dark:border-zinc-800 mb-8 overflow-x-auto no-scrollbar pt-6">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            "flex items-center gap-2 pb-3 border-b-2 text-[11px] font-bold uppercase tracking-widest transition-colors whitespace-nowrap",
            tab.active 
              ? "border-primary text-primary" 
              : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700"
          )}
        >
          <tab.icon className="w-3.5 h-3.5" />
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
