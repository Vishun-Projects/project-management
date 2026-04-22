import { MobileBugsList } from "@/components/mobile/MobileBugsList";

export const dynamic = 'force-dynamic';

export default function MobileBugsPage() {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">Bugs</h2>
          <p className="text-xs text-zinc-500 mt-1">Cross-project triage</p>
        </div>
      </div>
      <MobileBugsList />
    </div>
  );
}
