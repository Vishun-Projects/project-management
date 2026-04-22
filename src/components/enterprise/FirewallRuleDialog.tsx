"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Shield, Plus } from "lucide-react";
import { toast } from "sonner";

interface FirewallRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function FirewallRuleDialog({ open, onOpenChange, onSuccess }: FirewallRuleDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    action: "Accept",
    source: "LAN",
    destination: "WAN"
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/enterprise/firewall/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
        onOpenChange(false);
        if (onSuccess) onSuccess();
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      toast.error("Failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] rounded-3xl p-8">
        <DialogHeader className="space-y-3 mb-6">
          <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
            <Shield className="h-3 w-3" /> Security Configuration
          </div>
          <DialogTitle className="text-[20px] font-medium tracking-tight">Add Firewall Rule</DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Configure a new security policy for your Sophos gateway.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rule-name" className="text-[11px] font-medium ml-1">Rule Name</Label>
              <Input 
                id="rule-name" required
                value={formData.name} onChange={e => setFormData(p => ({...p, name: e.target.value}))} 
                placeholder="e.g., Allow Office Web" className="bg-muted/30 border-border/40 rounded-xl" 
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-medium ml-1">Action</Label>
              <Select value={formData.action} onValueChange={v => setFormData(p => ({...p, action: v}))}>
                <SelectTrigger className="bg-muted/30 border-border/40 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Accept">Accept</SelectItem>
                  <SelectItem value="Drop">Drop (Silently)</SelectItem>
                  <SelectItem value="Reject">Reject (Notify)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium ml-1">Source Zone</Label>
                <Input 
                  value={formData.source} onChange={e => setFormData(p => ({...p, source: e.target.value}))} 
                  placeholder="LAN" className="bg-muted/30 border-border/40 rounded-xl" 
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium ml-1">Destination Zone</Label>
                <Input 
                  value={formData.destination} onChange={e => setFormData(p => ({...p, destination: e.target.value}))} 
                  placeholder="WAN" className="bg-muted/30 border-border/40 rounded-xl" 
                />
              </div>
            </div>
          </div>

          <DialogFooter className="mt-8">
            <Button type="submit" disabled={loading} className="w-full bg-foreground text-background hover:bg-foreground/90 rounded-2xl h-11 text-[13px] font-medium">
              {loading ? "Applying Policy..." : "Create Rule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
