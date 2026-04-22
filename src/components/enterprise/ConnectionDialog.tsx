"use client";

import React, { useState, useEffect } from "react";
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
import { Shield, Server, Lock, Globe } from "lucide-react";
import { toast } from "sonner";

interface ConnectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ConnectionDialog({ open, onOpenChange }: ConnectionDialogProps) {
  const [sophosHost, setSophosHost] = useState("");
  const [sophosPort, setSophosPort] = useState("");
  const [sophosUser, setSophosUser] = useState("");
  const [sophosPass, setSophosPass] = useState("");
  
  const [ldapUrl, setLdapUrl] = useState("");
  const [ldapBind, setLdapBind] = useState("");
  const [ldapPass, setLdapPass] = useState("");

  useEffect(() => {
    if (open) {
      setSophosHost(localStorage.getItem("sophos_host") || "192.168.0.5");
      setSophosPort(localStorage.getItem("sophos_port") || "4444");
      setSophosUser(localStorage.getItem("sophos_user") || "admin");
      setLdapUrl(localStorage.getItem("ldap_url") || "ldap://your-server.com");
      setLdapBind(localStorage.getItem("ldap_bind_dn") || "");
    }
  }, [open]);

  const handleSave = () => {
    localStorage.setItem("sophos_host", sophosHost);
    localStorage.setItem("sophos_port", sophosPort);
    localStorage.setItem("sophos_user", sophosUser);
    if (sophosPass) localStorage.setItem("sophos_pass", sophosPass);
    
    localStorage.setItem("ldap_url", ldapUrl);
    localStorage.setItem("ldap_bind_dn", ldapBind);
    if (ldapPass) localStorage.setItem("ldap_pass", ldapPass);
    
    toast.success("Connection details saved.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-background border-border/60 rounded-3xl p-8">
        <DialogHeader className="space-y-3 mb-6">
          <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Setup</div>
          <DialogTitle className="text-[20px] font-medium tracking-tight">Service Connections</DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Enter your credentials for direct data fetching.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-8 py-2">
          {/* Sophos Config */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-widest text-muted-foreground/60 border-b border-border/40 pb-2">
              <Shield className="h-3 w-3" /> Sophos Firewall
            </div>
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="s-host" className="text-[11px] font-medium ml-1">IP / Host</Label>
                  <Input 
                    id="s-host" value={sophosHost} onChange={e => setSophosHost(e.target.value)} 
                    placeholder="192.168.0.5" className="bg-muted/30 border-border/40 rounded-xl" 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-port" className="text-[11px] font-medium ml-1">Port</Label>
                  <Input 
                    id="s-port" value={sophosPort} onChange={e => setSophosPort(e.target.value)} 
                    placeholder="4444" className="bg-muted/30 border-border/40 rounded-xl" 
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="s-user" className="text-[11px] font-medium ml-1">Username</Label>
                  <Input 
                    id="s-user" value={sophosUser} onChange={e => setSophosUser(e.target.value)} 
                    placeholder="admin" className="bg-muted/30 border-border/40 rounded-xl" 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-pass" className="text-[11px] font-medium ml-1">Password</Label>
                  <Input 
                    id="s-pass" type="password" value={sophosPass} onChange={e => setSophosPass(e.target.value)} 
                    placeholder="••••••" className="bg-muted/30 border-border/40 rounded-xl" 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* LDAP Config */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-widest text-muted-foreground/60 border-b border-border/40 pb-2">
              <Server className="h-3 w-3" /> Domain Directory
            </div>
            <div className="grid gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="l-url" className="text-[11px] font-medium ml-1">Server URL</Label>
                <Input 
                  id="l-url" value={ldapUrl} onChange={e => setLdapUrl(e.target.value)} 
                  placeholder="ldap://myserver.com" className="bg-muted/30 border-border/40 rounded-xl" 
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="l-bind" className="text-[11px] font-medium ml-1">Bind DN / User</Label>
                <Input 
                  id="l-bind" value={ldapBind} onChange={e => setLdapBind(e.target.value)} 
                  placeholder="CN=Admin,OU=Users,DC=example,DC=com" className="bg-muted/30 border-border/40 rounded-xl" 
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="l-pass" className="text-[11px] font-medium ml-1">Password</Label>
                <Input 
                  id="l-pass" type="password" value={ldapPass} onChange={e => setLdapPass(e.target.value)} 
                  placeholder="••••••" className="bg-muted/30 border-border/40 rounded-xl" 
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-8">
          <Button onClick={handleSave} className="w-full bg-foreground text-background hover:bg-foreground/90 rounded-2xl h-11 text-[14px] font-medium">
            Save Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
