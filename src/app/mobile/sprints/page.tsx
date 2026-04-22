import { MobileSprintView } from "@/components/mobile/MobileSprintView";

export const dynamic = 'force-dynamic';

export default function MobileSprintsPage() {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">Sprints</h2>
          <p className="text-xs text-zinc-500 mt-1">Cycle management & velocity</p>
        </div>
      </div>
      <MobileSprintView />
    </div>
  );
}
