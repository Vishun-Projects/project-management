'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const baseUrl = `/projects/${projectId}`;
  
  const tabs = [
    { label: 'Overview', href: baseUrl, active: pathname === baseUrl || pathname === `${baseUrl}/` },
    { label: 'Board', href: `${baseUrl}/board`, active: pathname.includes('/board') },
    { label: 'Backlog', href: `${baseUrl}/backlog`, active: pathname.includes('/backlog') },
    { label: 'Sprints', href: `${baseUrl}/sprints`, active: pathname.includes('/sprints') },
    { label: 'Bugs', href: `${baseUrl}/bugs`, active: pathname.includes('/bugs') },
    { label: 'Releases', href: `${baseUrl}/releases`, active: pathname.includes('/releases') },
    { label: 'Reports', href: `${baseUrl}/reports`, active: pathname.includes('/reports') },
    { label: 'Team', href: `${baseUrl}/team`, active: pathname.includes('/team') },
  ];

  return (
    <div className="flex items-center gap-1 mt-6 mb-6 overflow-x-auto no-scrollbar pb-2">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            "px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-all whitespace-nowrap",
            tab.active 
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm" 
              : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/50 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/50"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
