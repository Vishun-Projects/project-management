"use client";

import { useState, useRef, useTransition } from "react";
import { User, Monitor, Bell, Shield, Database, Camera, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { updateUserProfile, updateUserSettings, uploadProfilePicture } from "@/app/actions";

// ---- TAB NAVIGATION ----

type Tab = "profile" | "appearance" | "notifications";

const tabs = [
  { id: "profile" as Tab, label: "Profile", icon: User },
  { id: "appearance" as Tab, label: "Appearance", icon: Monitor },
  { id: "notifications" as Tab, label: "Notifications", icon: Bell },
];

// ---- MAIN CLIENT COMPONENT ----

export function SettingsShell({ user, settings }: { user: any; settings: Record<string, any> }) {
  const [activeTab, setActiveTab] = useState<Tab>("profile");

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-white">Settings</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage your profile, preferences, and account.</p>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="col-span-3 space-y-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-left transition-colors",
                activeTab === id
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-zinc-900"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
          <div className="h-px bg-zinc-100 dark:bg-zinc-800 my-2" />
          <Link href="/settings/roles">
            <div className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer">
              <Shield className="w-4 h-4 shrink-0" />
              Roles & Permissions
            </div>
          </Link>
          <div className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer">
            <Database className="w-4 h-4 shrink-0" />
            Data & Privacy
          </div>
        </aside>

        {/* Tab Content */}
        <div className="col-span-9">
          {activeTab === "profile" && <ProfileTab user={user} />}
          {activeTab === "appearance" && <AppearanceTab settings={settings} />}
          {activeTab === "notifications" && <NotificationsTab settings={settings} />}
        </div>
      </div>
    </div>
  );
}

// ---- PROFILE TAB ----

function ProfileTab({ user }: { user: any }) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [avatarUrl, setAvatarUrl] = useState<string>(user?.imgUrl || "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleSave(formData: FormData) {
    startTransition(async () => {
      try {
        await updateUserProfile(formData);
        setStatus("saved");
        setTimeout(() => setStatus("idle"), 3000);
      } catch {
        setStatus("error");
      }
    });
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const result = await uploadProfilePicture(fd);
      setAvatarUrl(result.url);
    } catch (err: any) {
      setUploadError(err.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Profile Information</h2>
        <p className="text-xs text-zinc-500 mt-1">Update your name, bio, and profile picture.</p>
      </div>

      {/* Avatar */}
      <div className="flex items-center gap-5">
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center overflow-hidden ring-2 ring-zinc-200 dark:ring-zinc-700">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <User className="w-6 h-6 text-zinc-400" />
            )}
          </div>
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            </div>
          )}
        </div>
        <div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5" />
            {uploading ? "Uploading…" : "Change Photo"}
          </button>
          <p className="text-xs text-zinc-400 mt-1">JPG, PNG or WebP. Max 2MB.</p>
          {uploadError && <p className="text-xs text-red-500 mt-1">{uploadError}</p>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
      </div>

      {/* Form */}
      <form action={handleSave} className="space-y-5">
        <div className="grid grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Full Name</label>
            <input
              name="name"
              type="text"
              defaultValue={user?.name ?? ""}
              required
              className="w-full h-9 px-3 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-white transition-shadow"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Email Address</label>
            <input
              type="email"
              value={user?.email ?? ""}
              disabled
              className="w-full h-9 px-3 text-sm bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-400 cursor-not-allowed"
            />
            <p className="text-xs text-zinc-400">Contact your admin to change email.</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Bio</label>
          <textarea
            name="bio"
            rows={3}
            defaultValue={user?.bio ?? ""}
            placeholder="A brief description about yourself..."
            className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-white transition-shadow resize-none"
          />
        </div>

        <div className="flex items-center gap-4 pt-1">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 h-9 px-5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-medium rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            {isPending ? "Saving…" : "Save Changes"}
          </button>
          {status === "saved" && (
            <span className="flex items-center gap-1 text-sm text-emerald-500">
              <CheckCircle2 className="w-4 h-4" /> Saved
            </span>
          )}
          {status === "error" && (
            <span className="flex items-center gap-1 text-sm text-red-500">
              <AlertCircle className="w-4 h-4" /> Failed to save
            </span>
          )}
          <p className="text-xs text-zinc-500 ml-auto">
            Role: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{user?.role?.name ?? "Member"}</span>
          </p>
        </div>
      </form>
    </div>
  );
}

// ---- APPEARANCE TAB ----

function AppearanceTab({ settings }: { settings: Record<string, any> }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Appearance</h2>
        <p className="text-xs text-zinc-500 mt-1">
          These settings change how the app looks for you. They are saved and applied on every page load.
        </p>
      </div>

      <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl divide-y divide-zinc-100 dark:divide-zinc-800">
        <ToggleRow
          label="Compact Task Cards"
          description="Reduces the height of task cards on the Kanban board so more fit on screen."
          settingsKey="compactCards"
          initial={settings.compactCards ?? false}
          note="Takes effect immediately on the board."
        />
        <ToggleRow
          label="Collapse Sidebar on Load"
          description="Start with the sidebar minimized every time you open the app."
          settingsKey="sidebarCollapsed"
          initial={settings.sidebarCollapsed ?? false}
          note="Takes effect on the next page load."
        />
      </div>
    </div>
  );
}

// ---- NOTIFICATIONS TAB ----

function NotificationsTab({ settings }: { settings: Record<string, any> }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Notifications</h2>
        <p className="text-xs text-zinc-500 mt-1">
          These settings control what emails the system sends to you. Turning them off stops those emails.
        </p>
      </div>

      <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl divide-y divide-zinc-100 dark:divide-zinc-800">
        <ToggleRow
          label="Email Notifications"
          description="Receive emails when you are mentioned in a comment or conversation."
          settingsKey="emailNotifications"
          initial={settings.emailNotifications ?? true}
          note="Disabling this will suppress all system emails to you."
        />
        <ToggleRow
          label="Task Assignment Alerts"
          description="Get an email whenever a task is assigned to you."
          settingsKey="taskAlerts"
          initial={settings.taskAlerts ?? true}
          note="Works with the SMTP configuration."
        />
        <ToggleRow
          label="Weekly Summary"
          description="A weekly email summarizing your assigned tasks and project activity."
          settingsKey="weeklyDigest"
          initial={settings.weeklyDigest ?? false}
          note="Sent every Monday morning."
        />
        <ToggleRow
          label="Invitation Alerts"
          description="Get notified when you send an invitation that has been accepted."
          settingsKey="invitationAlerts"
          initial={settings.invitationAlerts ?? true}
        />
      </div>
    </div>
  );
}

// ---- REUSABLE TOGGLE ROW ----

function ToggleRow({
  label,
  description,
  settingsKey,
  initial,
  note,
}: {
  label: string;
  description: string;
  settingsKey: string;
  initial: boolean;
  note?: string;
}) {
  const [enabled, setEnabled] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleToggle() {
    const next = !enabled;
    setEnabled(next);
    setSaving(true);
    setSaved(false);
    try {
      await updateUserSettings(settingsKey, next);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setEnabled(!next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-start justify-between gap-4 px-5 py-4">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{label}</p>
          {saving && <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />}
          {saved && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
        </div>
        <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
        {note && <p className="text-xs text-zinc-400 mt-1 italic">{note}</p>}
      </div>
      <button
        onClick={handleToggle}
        disabled={saving}
        aria-checked={enabled}
        role="switch"
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none cursor-pointer",
          enabled ? "bg-zinc-900 dark:bg-white" : "bg-zinc-200 dark:bg-zinc-700"
        )}
      >
        <span className={cn(
          "pointer-events-none inline-block h-4 w-4 rounded-full bg-white dark:bg-zinc-900 shadow transition-transform duration-200",
          enabled ? "translate-x-4" : "translate-x-0"
        )} />
      </button>
    </div>
  );
}
