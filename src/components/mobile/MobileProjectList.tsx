"use client";

import { useState } from "react";
import { Search, Filter, ChevronRight } from "lucide-react";
import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";

interface Project {
  id: string;
  name: string;
  status: string;
  ticket_count?: number;
  color?: string;
}

export function MobileProjectList({ initialData }: { initialData: Project[] }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const projects = initialData.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "All" || p.status === filter;
    return matchesSearch && matchesFilter;
  });

  const filterOptions = ["All", "Active", "Paused", "Archived"];

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="sticky top-16 z-20 bg-zinc-50 dark:bg-zinc-950 pt-2 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search projects..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pt-4 pb-2">
          {filterOptions.map((option) => (
            <button
              key={option}
              onClick={() => setFilter(option)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === option 
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" 
                  : "bg-white dark:bg-zinc-900 text-zinc-500 border border-zinc-200 dark:border-zinc-800"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Projects List */}
      <div className="space-y-3">
        {projects.map((project) => (
          <MobileCard 
            key={project.id} 
            accentColor={project.color || "#3b82f6"}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div 
                className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm"
                style={{ backgroundColor: project.color || "#3b82f6" }}
              >
                {project.name.charAt(0)}
              </div>
              <div>
                <h4 className="font-bold text-zinc-900 dark:text-zinc-100">{project.name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <MobileBadge variant={project.status === 'Active' ? 'success' : 'warning'}>
                    {project.status}
                  </MobileBadge>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase">
                    {project.ticket_count || 0} Open Tickets
                  </span>
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-zinc-300" />
          </MobileCard>
        ))}

        {projects.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-zinc-500">No projects found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
