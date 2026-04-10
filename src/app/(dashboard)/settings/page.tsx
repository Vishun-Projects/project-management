import { 
  Settings as SettingsIcon, 
  User, 
  Bell, 
  Shield, 
  Database,
  Monitor
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Page Header */}
      <header className="flex flex-col gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-8">
        <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Settings
        </h2>
        <p className="text-sm text-zinc-500">
          Manage your account settings, system preferences, and notification workflows.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Navigation Sidebar */}
        <aside className="col-span-1 space-y-1">
          <SettingsNav icon={User} label="Profile" active />
          <SettingsNav icon={SettingsIcon} label="Account" />
          <SettingsNav icon={Monitor} label="Appearance" />
          <SettingsNav icon={Bell} label="Notifications" />
          <SettingsNav icon={Shield} label="Security" />
          <SettingsNav icon={Database} label="Data Management" />
        </aside>

        {/* Content Area */}
        <div className="col-span-1 md:col-span-3 space-y-8">
          <section className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Profile</h3>
              <p className="text-sm text-zinc-500">This is how others will see you on the site.</p>
            </div>
            <div className="w-full h-px bg-zinc-200 dark:bg-zinc-800" />
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-900 dark:text-white">Username</label>
                <input 
                  type="text" 
                  defaultValue="marcus.thorne"
                  className="w-full px-3 py-2 bg-transparent border border-zinc-200 dark:border-zinc-800 rounded-md text-sm focus:border-zinc-900 dark:focus:border-white focus:ring-1 focus:ring-zinc-900 dark:focus:ring-white transition-all outline-none"
                />
                <p className="text-xs text-zinc-500">This is your public display name. It can be your real name or a pseudonym.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-900 dark:text-white">Email</label>
                <input 
                  type="email" 
                  defaultValue="m.thorne@precision.ai"
                  className="w-full px-3 py-2 bg-transparent border border-zinc-200 dark:border-zinc-800 rounded-md text-sm focus:border-zinc-900 dark:focus:border-white focus:ring-1 focus:ring-zinc-900 dark:focus:ring-white transition-all outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-900 dark:text-white">Bio</label>
                <textarea 
                  rows={4}
                  defaultValue="Lead Architect for Industrial Logistics Pipeline. Overseeing telemetry and module synchronization."
                  className="w-full px-3 py-2 bg-transparent border border-zinc-200 dark:border-zinc-800 rounded-md text-sm focus:border-zinc-900 dark:focus:border-white focus:ring-1 focus:ring-zinc-900 dark:focus:ring-white transition-all outline-none resize-none"
                />
              </div>
            </div>

            <div className="pt-4">
              <button className="bg-zinc-900 dark:bg-zinc-50 text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors">
                Update profile
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function SettingsNav({ icon: Icon, label, active }: { icon: any, label: string, active?: boolean }) {
  return (
    <button className={cn(
      "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors text-left",
      active 
        ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white" 
        : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
    )}>
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}
