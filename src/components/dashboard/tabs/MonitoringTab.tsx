"use client";

import React from "react";
import { 
  Shield, 
  Users, 
  CheckCircle2, 
  Cloud, 
  Zap, 
  Plus, 
  ArrowRight,
  Settings,
  Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { 
  SectionLabel, 
  ConceptGrid, 
  ConceptCard, 
  ListContainer, 
  ListRow 
} from "@/components/enterprise/EnterprisePrimitives";

interface MonitoringProps {
  stats: any;
  firewallRules?: any[];
  onAddRule?: () => void;
  onShowConfig?: () => void;
  onRefresh?: (service: string) => void;
  isLoading?: Record<string, boolean>;
}

export function UsersPulse({ stats }: { stats: any }) {
  return (
    <div className="animate-in fade-in duration-500">
      <SectionLabel className="mb-6">Domain User Pulse</SectionLabel>
      <ConceptGrid cols={4}>
        <ConceptCard label="Total" value={stats.ldap?.totalUsers} type="neutral" />
        <ConceptCard label="Healthy" value={stats.ldap?.enabledUsers} type="ok" />
        <ConceptCard label="Locked" value={stats.ldap?.lockedUsers} type={stats.ldap?.lockedUsers > 0 ? "err" : "ok"} />
        <ConceptCard label="Disabled" value={stats.ldap?.disabledUsers} type="warn" />
      </ConceptGrid>
      <ListContainer>
        <ListRow number="01" title="Sync Status" desc="Replication health." right={stats.ldap?.lastSync || "Healthy"} />
        <ListRow number="02" title="Stale Accounts" desc="Inactive for 90 days." right={stats.ldap?.staleAccounts || "0"} />
      </ListContainer>
    </div>
  );
}

export function AzurePulse({ stats }: { stats: any }) {
  return (
    <div className="animate-in fade-in duration-500">
      <SectionLabel className="mb-6">Entra ID Sync</SectionLabel>
      <ConceptGrid cols={4}>
        <ConceptCard label="Users" value={stats.azure?.totalUsers} type="neutral" />
        <ConceptCard label="MFA Gap" value={100 - (stats.azure?.mfaEnabled || 100)} unit="%" type="warn" />
        <ConceptCard label="Risk Alerts" value={stats.azure?.riskySignIns} type={stats.azure?.riskySignIns > 0 ? "err" : "ok"} />
        <ConceptCard label="Guests" value={stats.azure?.guestUsers} type="neutral" />
      </ConceptGrid>
    </div>
  );
}

export function FirewallPulse({ stats, rules, onAddRule }: { stats: any; rules: any[]; onAddRule?: () => void }) {
  return (
    <div className="animate-in fade-in duration-500 space-y-10">
      <div>
        <SectionLabel className="mb-6">Security Gateway</SectionLabel>
        <ConceptGrid cols={4}>
            <ConceptCard label="System" value={stats.firewall?.status} type={stats.firewall?.status === 'Online' ? "ok" : "err"} />
            <ConceptCard label="Blocked" value={stats.firewall?.blockedRequests} type="err" />
            <ConceptCard label="Live" value={stats.firewall?.activeConnections} type="neutral" />
            <ConceptCard label="Threats" value={stats.firewall?.threatsDetected} type={stats.firewall?.threatsDetected > 0 ? "err" : "ok"} />
        </ConceptGrid>
        
        {stats.firewall?.firmware && (
          <div className="mt-4 flex gap-4 text-[10px] uppercase tracking-wider font-bold text-muted-foreground/50">
            <span>Firmware: <span className="text-muted-foreground">{stats.firewall.firmware}</span></span>
            <span>CPU: <span className="text-muted-foreground">{stats.firewall.cpu}%</span></span>
            <span>RAM: <span className="text-muted-foreground">{stats.firewall.memory}%</span></span>
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
            <SectionLabel className="mb-0">Active Rules</SectionLabel>
            <Button variant="outline" size="sm" onClick={onAddRule} className="h-8 rounded-full border-border/60 text-[11px] font-medium">
                <Plus className="h-3 w-3 mr-1.5" /> Add Rule
            </Button>
        </div>
        <ListContainer>
            {rules.map((rule, idx) => (
                <div key={idx} className="p-5 border-b border-border/30 last:border-b-0 hover:bg-muted/5 flex items-center justify-between">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                             {rule.action === 'Accept' ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Shield className="h-3.5 w-3.5 text-rose-500" />}
                             <span className="text-[13px] font-medium">{rule.name}</span>
                             <span className={cn(
                                 "text-[9px] px-1.5 py-0.5 rounded uppercase font-bold",
                                 rule.status === 'Enable' ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                             )}>{rule.status}</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                            {rule.source} <ArrowRight className="h-2 w-2" /> {rule.dest}
                        </div>
                    </div>
                </div>
            ))}
            {rules.length === 0 && (
                <div className="p-10 text-center text-muted-foreground/40 text-[11px] font-medium uppercase tracking-widest">
                    No active rules detected
                </div>
            )}
        </ListContainer>
      </div>
    </div>
  );
}

export function EndpointsPulse({ stats }: { stats: any }) {
  return (
    <div className="animate-in fade-in duration-500">
      <SectionLabel className="mb-6">Endpoint Health</SectionLabel>
      <ConceptGrid cols={4}>
        <ConceptCard label="Managed" value={stats.defender?.managedDevices} type="neutral" />
        <ConceptCard label="Compliant" value={stats.defender?.compliantDevices} unit="%" type="ok" />
        <ConceptCard label="Alerts" value={stats.defender?.activeAlerts} type={stats.defender?.activeAlerts > 0 ? "err" : "ok"} />
        <ConceptCard label="SecureScore" value={stats.defender?.exposureScore} type="neutral" />
      </ConceptGrid>
    </div>
  );
}

export function OverviewPulse({ stats }: { stats: any }) {
  return (
    <div className="animate-in fade-in duration-500">
      <SectionLabel className="mb-6">Organization Pulse</SectionLabel>
      <ConceptGrid cols={4}>
        <ConceptCard label="User Health" value={stats.ldap?.enabledUsers} title="Users" desc="Active in domain" type="ok" />
        <ConceptCard label="Cloud Status" value={stats.azure?.totalUsers} title="Entra" desc="Synced identities" type="neutral" />
        <ConceptCard label="Security" value={stats.firewall?.status} title="Gateway" desc="Perimeter health" type={stats.firewall?.status === 'Online' ? 'ok' : 'err'} />
        <ConceptCard label="Endpoints" value={stats.defender?.managedDevices} title="Devices" desc="Defender active" type="neutral" />
      </ConceptGrid>
      
      <div className="mt-12 p-8 rounded-3xl border border-dashed border-border/60 bg-muted/5 flex items-center justify-center text-center">
        <div className="max-w-xs space-y-4">
            <Activity className="h-6 w-6 text-muted-foreground/40 mx-auto" />
            <p className="text-[13px] text-muted-foreground">Select a specific module from the navigation to view deep-dive analytics and configurations.</p>
        </div>
      </div>
    </div>
  );
}
