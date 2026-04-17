import { 
  FileDown, 
  RefreshCcw, 
  Mail,
  Users
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getTeamMembers } from "@/app/actions";
import AssignMemberModal from "./AssignMemberModal"; 
import TeamMemberTable from "../../../team/TeamMemberTable";

export default async function ProjectTeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  // Users currently assigned to the project
  const users = await getTeamMembers(id);
  
  // All global workspace users
  const allWorkspaceUsers = await getTeamMembers();
  
  // Filter out users already in the project
  const assignableUsers = allWorkspaceUsers.filter(
    workspaceUser => !users.some(projectUser => projectUser.id === workspaceUser.id)
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
            Project Workforce
          </h2>
          <p className="text-xs font-bold text-zinc-500 uppercase tracking-wide mt-4 flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-primary" />
            {users.length} Active members assigned to this project context.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-tight text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all flex items-center gap-2 shadow-sm">
            <FileDown className="w-3.5 h-3.5" />
            Export Roster
          </button>
          <AssignMemberModal projectId={id} assignableUsers={assignableUsers} />
        </div>
      </div>

      {/* Main Member Table */}
      <TeamMemberTable users={users} />

      {users.length === 0 && (
        <div className="py-20 text-center bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800">
          <Users className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">No Team Members Assigned</h3>
          <p className="text-xs text-zinc-500 mt-2">Start by assigning existing users or inviting new ones to this project.</p>
        </div>
      )}
    </div>
  );
}
