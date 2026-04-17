'use client';

import { useState, useTransition } from "react";
import { toggleRolePermission } from "@/app/actions";
import { Loader2 } from "lucide-react";

export default function PermissionToggle({ 
  roleId, 
  permissionId, 
  initialValue,
  isSuperuser
}: { 
  roleId: string; 
  permissionId: string; 
  initialValue: boolean; 
  isSuperuser: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  if (isSuperuser) {
    return (
      <div className="flex justify-center">
        <div className="w-4 h-4 rounded border-2 border-primary bg-primary flex items-center justify-center shadow-[0_0_8px_rgba(37,99,235,0.3)]">
          <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center h-4">
      {isPending ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
      ) : (
        <input 
          type="checkbox" 
          defaultChecked={initialValue} 
          onChange={(e) => {
            const checked = e.target.checked;
            startTransition(async () => {
              try {
                await toggleRolePermission(roleId, permissionId, checked);
              } catch (error) {
                console.error("Failed to toggle permission:", error);
                // Optionally reset the checkbox state here
              }
            });
          }}
          className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-primary focus:ring-primary focus:ring-offset-0 transition-all cursor-pointer disabled:opacity-50"
          disabled={isPending}
        />
      )}
    </div>
  );
}
