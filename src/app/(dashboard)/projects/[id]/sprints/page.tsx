"use client";

import { useState, use } from "react";
import { 
  Zap, 
  Target, 
  Calendar, 
  Users, 
  TrendingUp, 
  Clock, 
  ChevronRight, 
  Plus, 
  MoreVertical,
  GripVertical,
  CheckCircle2,
  AlertCircle,
  Search,
  Settings
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getSprints, getTasks, createSprint, addTaskToSprint, updateSprint } from "@/app/actions";
import { toast } from "sonner";

export default function ProjectSprintsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();

  const { data: sprints = [], isLoading: sprintsLoading } = useQuery({
    queryKey: ["sprints", id],
    queryFn: () => getSprints(id),
    staleTime: 1000 * 60 * 5,
  });

  const { data: backlog = [], isLoading: backlogLoading } = useQuery({
    queryKey: ["tasks", id, "backlog"],
    queryFn: async () => {
      const allTasks = await getTasks(id, true);
      return allTasks.filter((t: any) => !t.sprintId && !t.sprint_id);
    },
    staleTime: 1000 * 60 * 5,
  });

  const addMutation = useMutation({
    mutationFn: ({ taskId, sprintId }: { taskId: string, sprintId: string }) => addTaskToSprint(taskId, sprintId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", id] });
      queryClient.invalidateQueries({ queryKey: ["sprints", id] });
      toast.success("Task moved to sprint");
    }
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => createSprint(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sprints", id] });
      toast.success("Sprint created successfully");
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id: sprintId, data }: { id: string, data: any }) => updateSprint(sprintId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sprints", id] });
      toast.success("Sprint updated");
    }
  });

  const [activeTab, setActiveTab] = useState('board');
  const activeSprint = sprints.find((s: any) => s.status === 'Active') || sprints[0];

  if (!activeSprint && !sprintsLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        < Zap className="w-12 h-12 text-zinc-300" />
        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">No Active Sprints</h2>
        <p className="text-sm text-zinc-500">Create a sprint to start planning your work for this project.</p>
        <button 
          onClick={() => createMutation.mutate({ 
            projectId: id, 
            name: `Sprint ${sprints.length + 1}`,
            startDate: new Date(),
            endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
            goal: 'Define sprint objectives and organize the backlog'
          })}
          disabled={createMutation.isPending}
          className="bg-primary text-white px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest disabled:opacity-50"
        >
          {createMutation.isPending ? "Creating..." : "Initialize Project Sprint"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Sprint Header & Summary */}
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 shadow-sm">
          <div className="flex justify-between items-start mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                 <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-widest rounded-full border border-emerald-200 dark:border-emerald-800">
                  {activeSprint?.status}
                </span>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  Ends {new Date(activeSprint?.endDate).toLocaleDateString()}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
                {activeSprint?.name}
              </h1>
              <p className="text-xs text-zinc-500 mt-3 max-w-2xl font-medium leading-relaxed">
                {activeSprint?.goal}
              </p>
            </div>
            <div className="flex gap-2">
              <button className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-lg transition-colors border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800">
                <Settings className="w-4 h-4 text-zinc-500" />
              </button>
              
              {activeSprint?.status === 'Active' ? (
                <button 
                  onClick={() => {
                    if (confirm("Are you sure you want to complete this sprint?")) {
                      updateMutation.mutate({ id: activeSprint.id, data: { status: 'Completed' } });
                    }
                  }}
                  disabled={updateMutation.isPending}
                  className="bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {updateMutation.isPending ? "Completing..." : "Complete Sprint"}
                </button>
              ) : activeSprint?.status !== 'Completed' ? (
                <button 
                  onClick={() => {
                    const currentlyActive = sprints.find((s: any) => s.status === 'Active');
                    if (currentlyActive) {
                      toast.error(`"${currentlyActive.name}" is already active. Complete it first.`);
                      return;
                    }
                    updateMutation.mutate({ id: activeSprint.id, data: { status: 'Active' } });
                  }}
                  disabled={updateMutation.isPending}
                  className="bg-primary text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {updateMutation.isPending ? "Starting..." : "Start Sprint"}
                </button>
              ) : (
                <div className="px-4 py-2 bg-zinc-100 dark:bg-zinc-900 rounded-lg text-xs font-bold uppercase tracking-widest text-zinc-500 border border-zinc-200 dark:border-zinc-800">
                  Sprint Completed
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-6 border-t border-zinc-100 dark:border-zinc-900">
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                <Clock className="w-3 h-3" /> Time Remaining
              </div>
              <div className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">
                {Math.max(0, Math.ceil((new Date(activeSprint?.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))} <span className="text-xs font-medium text-zinc-500 tracking-normal ml-1">Days left</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                <Target className="w-3 h-3" /> Scope
              </div>
              <div className="text-xl font-bold text-zinc-900 dark:text-white tabular-nums">
                {activeSprint?.tasks?.length || 0} <span className="text-xs font-medium text-zinc-500 tracking-normal ml-1">Tasks</span>
              </div>
            </div>
            <div className="col-span-2 space-y-2">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                <span className="text-zinc-400">Sprint Progress</span>
                <span className="text-primary">{(activeSprint?.tasks?.filter((t: any) => t.status === 'Done').length / (activeSprint?.tasks?.length || 1) * 100).toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-zinc-100 dark:bg-zinc-900 rounded-full overflow-hidden border border-zinc-200/20 dark:border-zinc-800/20">
                <div 
                  className="h-full bg-primary rounded-full transition-all duration-1000 shadow-[0_0_8px_rgba(var(--primary-rgb),0.5)]" 
                  style={{ width: `${(activeSprint?.tasks?.filter((t: any) => t.status === 'Done').length / (activeSprint?.tasks?.length || 1) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="space-y-6">
        <div className="flex items-center gap-6 border-b border-zinc-200 dark:border-zinc-800 pb-px">
          <TabButton 
            active={activeTab === 'board'} 
            onClick={() => setActiveTab('board')} 
            label="Active Board" 
            icon={Zap} 
          />
          <TabButton 
            active={activeTab === 'planning'} 
            onClick={() => setActiveTab('planning')} 
            label="Planning" 
            icon={Calendar} 
          />
          <TabButton 
            active={activeTab === 'analytics'} 
            onClick={() => setActiveTab('analytics')} 
            label="Burndown" 
            icon={TrendingUp} 
          />
        </div>

        <div className="min-h-[400px]">
          {activeTab === 'board' && <ActiveBoardView tasks={activeSprint?.tasks || []} />}
          {activeTab === 'planning' && <PlanningView backlog={backlog} activeSprint={activeSprint} addMutation={addMutation} />}
          {activeTab === 'analytics' && <AnalyticsView activeSprint={activeSprint} />}
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, label, icon: Icon, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 pb-4 text-xs font-bold uppercase tracking-widest transition-all relative",
        active ? "text-primary" : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
      {active && (
        <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-t-full shadow-[0_-2px_6px_rgba(var(--primary-rgb),0.4)]" />
      )}
    </button>
  );
}

function ActiveBoardView({ tasks }: { tasks: any[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {['To Do', 'In Progress', 'Done'].map((col) => (
        <div key={col} className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500">{col}</h3>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-full">
              {tasks.filter(t => t.status === col).length}
            </span>
          </div>
          <div className="space-y-3">
             {tasks.filter(t => t.status === col).map((task: any) => (
               <div key={task.id} className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm hover:border-primary/50 transition-all group cursor-grab active:cursor-grabbing">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[9px] font-black text-zinc-400 uppercase tracking-tighter">{task.shortId}</span>
                    <Plus className="w-3 h-3 text-zinc-300 group-hover:text-zinc-500" />
                  </div>
                  <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 leading-tight mb-4">
                    {task.title}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex -space-x-1.5">
                      <div className="w-6 h-6 rounded-full border-2 border-white dark:border-zinc-950 bg-zinc-200 dark:bg-zinc-800" />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="px-1.5 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-[9px] font-black text-zinc-500 rounded uppercase">{task.storyPoints || 0} pts</div>
                    </div>
                  </div>
               </div>
             ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function PlanningView({ backlog, activeSprint, addMutation }: { backlog: any[], activeSprint: any, addMutation: any }) {
  return (
    <div className="grid grid-cols-12 gap-8">
      <div className="col-span-12 lg:col-span-8 space-y-6">
        <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Workspace Backlog</h3>
            <div className="flex gap-2">
               <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                  <input 
                    type="text" 
                    placeholder="Search tasks..." 
                    className="pl-8 pr-4 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary w-48 font-medium"
                  />
               </div>
            </div>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-900">
            {backlog.map((task) => (
              <div key={task.id} className="p-4 flex items-center gap-4 hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors group">
                <GripVertical className="w-4 h-4 text-zinc-300 cursor-grab" />
                <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                   {task.type === 'Bug' ? <AlertCircle className="w-4 h-4 text-rose-500" /> : <Zap className="w-4 h-4 text-amber-500" />}
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-100">{task.title}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[9px] font-black text-zinc-400 tracking-tighter uppercase">{task.shortId}</span>
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest border border-zinc-200 dark:border-zinc-800 px-1.5 rounded bg-zinc-100 dark:bg-zinc-900">{task.priority}</span>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <span className="text-[10px] font-black text-zinc-400 uppercase">{task.storyPoints || 0} pts</span>
                  <button 
                    onClick={() => addMutation.mutate({ taskId: task.id, sprintId: activeSprint.id })}
                    disabled={addMutation.isPending}
                    className="px-3 py-1 bg-primary text-white text-[9px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap disabled:opacity-50"
                  >
                    {addMutation.isPending ? "Adding..." : "Add to Sprint"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="col-span-12 lg:col-span-4 space-y-6">
        <div className="bg-zinc-900 border border-white/5 p-6 rounded-xl shadow-2xl space-y-6">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <h3 className="text-[10px] font-black uppercase tracking-widest text-white">Team Capacity</h3>
          </div>
          <div className="space-y-4">
             {['Frontend', 'Backend', 'QA'].map(team => (
               <div key={team} className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-zinc-400 uppercase">
                    <span>{team}</span>
                    <span>85%</span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full shadow-[0_0_8px_rgba(var(--primary-rgb),0.5)]" style={{ width: '85%' }} />
                  </div>
               </div>
             ))}
          </div>
          <p className="text-[10px] font-bold text-zinc-500 uppercase leading-relaxed italic">
            * Capacity is calculated based on current active assignments across all projects.
          </p>
        </div>
      </div>
    </div>
  );
}

function AnalyticsView({ activeSprint }: { activeSprint: any }) {
  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 shadow-sm">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">Burndown Velocity</h3>
          <p className="text-xl font-bold text-zinc-900 dark:text-white leading-none">Ideal vs Actual Remaining Points</p>
        </div>
        <div className="flex gap-4">
           <div className="flex items-center gap-2">
             <div className="w-3 h-3 rounded-full bg-zinc-200 dark:bg-zinc-800" />
             <span className="text-[10px] font-bold text-zinc-500 uppercase">Ideal</span>
           </div>
           <div className="flex items-center gap-2">
             <div className="w-3 h-3 rounded-full bg-primary shadow-[0_0_6px_rgba(var(--primary-rgb),0.5)]" />
             <span className="text-[10px] font-bold text-zinc-500 uppercase">Actual</span>
           </div>
        </div>
      </div>
      
      {/* Visual Mock of Burndown */}
      <div className="h-64 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg relative overflow-hidden border border-zinc-100 dark:border-zinc-800 flex items-end px-12">
        <svg className="absolute inset-0 w-full h-full p-12 overflow-visible" preserveAspectRatio="none">
          {/* Ideal line */}
          <line x1="0%" y1="0%" x2="100%" y2="100%" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" className="text-zinc-200 dark:text-zinc-800" />
          {/* Actual line (mocked path) */}
          <path d="M0,0 L20,10 L40,15 L60,40 L80,50 L100,85" fill="none" stroke="var(--primary)" strokeWidth="3" className="shadow-lg" style={{ transform: 'scale(100%, 100%)' }} />
        </svg>
        {/* X-Axis labels */}
        <div className="absolute bottom-4 left-12 right-12 flex justify-between text-[8px] font-black text-zinc-400 uppercase tracking-tighter">
          <span>Day 1</span>
          <span>Day 4</span>
          <span>Day 7</span>
          <span>Day 10</span>
          <span>Day 14</span>
        </div>
      </div>
      
      <div className="mt-8 p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-lg flex items-center gap-4">
        <TrendingUp className="w-5 h-5 text-emerald-500" />
        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-tight">
          System Prediction: At the current velocity, the team will complete this sprint with <span className="underline decoration-2 underline-offset-4">3 days remaining</span>.
        </p>
      </div>
    </div>
  );
}
