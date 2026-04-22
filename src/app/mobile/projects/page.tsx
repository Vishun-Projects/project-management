import { getProjects } from "@/app/actions";
import { MobileProjectList } from "@/components/mobile/MobileProjectList";

export const dynamic = 'force-dynamic';

export default async function MobileProjectsPage() {
  const initialProjectsData = await getProjects();

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end mb-2">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Projects
        </h2>
      </div>
      
      <MobileProjectList initialData={initialProjectsData || []} />
    </div>
  );
}
