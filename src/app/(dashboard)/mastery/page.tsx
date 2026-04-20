import { getUser } from "@/app/actions";
import { redirect } from "next/navigation";
import { MasteryDashboard } from "@/components/mastery/MasteryDashboard";

export default async function MasteryPage() {
  const user = await getUser();

  // Strict Access Control for Superuser
  const isSuperuser = user?.email === 'vishunvishwakarma90211@gmail.com' || user?.profile?.role?.name === 'Superuser';

  if (!user || !isSuperuser) {
    redirect("/");
  }

  return (
    <div className="bg-background min-h-screen">
      <MasteryDashboard />
    </div>
  );
}
