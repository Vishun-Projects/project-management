import { BottomNav } from "./BottomNav";
import { Header } from "@/components/Header";
import { getUser } from "@/app/actions";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function MobileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Compact Header for Mobile */}
      <Header user={user} />
      
      {/* Main Content Area */}
      <main className="flex-1 pb-24 overflow-x-hidden">
        <div className="px-4 py-4 max-w-lg mx-auto">
          {children}
        </div>
      </main>

      {/* Global Mobile FAB */}
      <button 
        className="fixed bottom-20 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg shadow-blue-500/30 transition-transform active:scale-90 dark:bg-blue-500"
        aria-label="Create new"
      >
        <Plus className="h-7 w-7" />
      </button>

      {/* Persistent Bottom Nav */}
      <BottomNav />
    </div>
  );
}
