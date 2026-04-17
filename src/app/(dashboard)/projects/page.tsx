import { getProjects } from "@/app/actions";
import { CreateProjectForm } from "./CreateProjectForm";
import { ProjectList } from "./ProjectList";

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const initialProjectsData = await getProjects();

  return (
    <div className="space-y-6">
      {/* Page Header & Global Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          {/* CreateProjectForm is a client component for opening a modal, so we render it here */}
          <div className="hidden">
            <CreateProjectForm />
          </div>
        </div>
      </div>

      {/* Instant Project List (Handles SWR, Search, View toggles) */}
      <ProjectList initialData={initialProjectsData} />

      {/* Floating Action Button for Create (Optional UX improvement) */}
      <div className="fixed bottom-8 right-8 z-50">
        <CreateProjectForm />
      </div>
    </div>
  );
}
