import { getUser, signOut } from "@/app/actions";
import { MobileCard } from "@/components/mobile/MobileCard";
import { Settings, User, Bell, Shield, LogOut, ChevronRight } from "lucide-react";
import Link from "next/link";

export default async function MobileSettingsPage() {
  const userContext = await getUser();
  const user = userContext?.profile || userContext;

  const sections = [
    {
      title: "Account",
      items: [
        { icon: User, label: "Profile Information", href: "/settings/profile" },
        { icon: Settings, label: "Preferences", href: "/settings/preferences" },
      ]
    },
    {
      title: "Security & Notifications",
      items: [
        { icon: Shield, label: "Security", href: "/settings/security" },
        { icon: Bell, label: "Notifications", href: "/settings/notifications" },
      ]
    }
  ];

  return (
    <div className="space-y-6 pb-24">
      <div className="flex justify-between items-end mb-2">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
             Settings
           </h2>
           <p className="text-xs text-zinc-500 mt-1">{user?.email}</p>
        </div>
      </div>

      <div className="space-y-6">
        {sections.map((section, idx) => (
          <section key={idx}>
            <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3 ml-1">
              {section.title}
            </h3>
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
              {section.items.map((item, itemIdx) => (
                <Link 
                  href={item.href} 
                  key={itemIdx}
                  className={`flex items-center justify-between p-4 bg-transparent active:bg-zinc-50 dark:active:bg-zinc-800/50 transition-colors ${
                    itemIdx !== section.items.length - 1 ? 'border-b border-zinc-100 dark:border-zinc-800/50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                      <item.icon className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                    </div>
                    <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{item.label}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-zinc-300" />
                </Link>
              ))}
            </div>
          </section>
        ))}

        <section>
           <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3 ml-1">Operations</h3>
           <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden p-2">
              <form action={signOut} className="w-full">
                 <button type="submit" className="w-full flex items-center gap-3 p-3 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-500 dark:hover:bg-red-500/10 rounded-xl transition-colors text-left">
                    <LogOut className="h-5 w-5" />
                    <span className="text-sm font-bold">Sign Out</span>
                 </button>
              </form>
           </div>
        </section>
      </div>
    </div>
  );
}
