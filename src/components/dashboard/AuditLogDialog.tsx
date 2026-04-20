"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Shield, Clock, User, Activity, Loader2, AlertTriangle, Code, Copy, Check, Database, Cloud } from "lucide-react";
import { fetchDirectoryAudits } from "@/services/microsoft-graph";
import { dbSyncService } from "@/services/db-sync";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { fetchLdapAuditLogsAction } from "@/app/actions/audit";

const MetadataViewer = ({ log }: { log: any }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
          <Code className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader className="flex flex-row items-center justify-between pr-6">
          <DialogTitle className="text-sm font-mono flex items-center gap-2">
            Raw Metadata: {log.id}
          </DialogTitle>
          <Button variant="outline" size="sm" onClick={handleCopy} className="h-8 gap-2">
            {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy JSON"}
          </Button>
        </DialogHeader>
        <ScrollArea className="flex-1 bg-muted/50 rounded-lg border border-border mt-4">
          <pre className="p-4 text-[10px] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">
            {JSON.stringify(log, null, 2)}
          </pre>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

const AuditLogDialog = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMoreLoading, setIsMoreLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextLink, setNextLink] = useState<string | undefined>(undefined);
  const [activeSource, setActiveSource] = useState<"cloud" | "domain">("cloud");

  const fetchLogs = async (link?: string, sourceOverride?: "cloud" | "domain") => {
    const source = sourceOverride || activeSource;
    if (link) setIsMoreLoading(true);
    else {
      setIsLoading(true);
      setLogs([]);
    }
    setError(null);
    
    try {
      if (source === "cloud") {
        const response = await fetchDirectoryAudits(link);
        setLogs(prev => link ? [...prev, ...response.value] : response.value);
        setNextLink(response.nextLink);
      } else {
        const result = await fetchLdapAuditLogsAction();
        if (result.success) {
          setLogs(result.value || []);
          setNextLink(undefined);
        } else {
          setError(result.error);
        }
      }
    } catch (err: any) {
      console.error("Audit log fetch error:", err);
      setError(err.message || "Failed to fetch audit logs.");
    } finally {
      setIsLoading(false);
      setIsMoreLoading(false);
    }
  };

  const getTargetName = (log: any) => {
    if (!log.targetResources || log.targetResources.length === 0) return "N/A";
    const primary = log.targetResources[0];
    return primary.displayName || primary.userPrincipalName || "Unknown Object";
  };

  const getTargetType = (log: any) => {
    if (!log.targetResources || log.targetResources.length === 0) return "";
    return log.targetResources[0].type || "";
  };

  return (
    <Dialog onOpenChange={(open) => open && fetchLogs()}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 text-primary border-primary/20 hover:bg-primary/5">
          <Shield className="h-3.5 w-3.5" /> Audit Log
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[90vw] lg:max-w-7xl max-h-[95vh] flex flex-col p-0 overflow-hidden bg-background">
        <DialogHeader className="p-6 pb-2">
          <div className="flex items-center justify-between pr-8">
            <div className="space-y-1">
              <DialogTitle className="flex items-center gap-2 text-xl">
                <Shield className="h-5 w-5 text-primary" /> Directory Audit Logs
              </DialogTitle>
              <p className="text-sm text-muted-foreground">Recent administrative and system activities</p>
            </div>
            
            <Tabs value={activeSource} onValueChange={(val: any) => { setActiveSource(val); fetchLogs(undefined, val); }}>
              <TabsList className="bg-muted/50 rounded-full h-10 p-1">
                <TabsTrigger value="cloud" className="rounded-full text-[11px] font-bold px-4 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                  <Cloud className="h-3 w-3 mr-2" /> CLOUD
                </TabsTrigger>
                <TabsTrigger value="domain" className="rounded-full text-[11px] font-bold px-4 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                  <Database className="h-3 w-3 mr-2" /> DOMAIN
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden p-6 pt-2">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
              <p className="text-muted-foreground animate-pulse">Syncing logs from {activeSource === 'cloud' ? 'Azure Enterprise' : 'Local Domain'}...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4 px-10 text-center">
              <div className="p-4 rounded-full bg-destructive/10">
                <AlertTriangle className="h-8 w-8 text-destructive" />
              </div>
              <div>
                <h4 className="font-semibold text-foreground">Access Error</h4>
                <p className="text-sm text-muted-foreground mt-2 max-w-md">{error}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => fetchLogs()} className="mt-4">
                Try Again
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-[65vh] rounded-xl border border-border bg-muted/10">
              <div className="min-w-[900px]">
                <Table>
                <TableHeader className="bg-muted sticky top-0 z-10 shadow-sm">
                  <TableRow>
                    <TableHead className="w-[180px] text-[11px] font-bold uppercase tracking-wider pl-6">Date & Time</TableHead>
                    <TableHead className="w-[100px] text-[11px] font-bold uppercase tracking-wider">Level</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">Activity</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">Target Resource</TableHead>
                    <TableHead className="text-[11px] font-bold uppercase tracking-wider">Actor (Who)</TableHead>
                    <TableHead className="text-right text-[11px] font-bold uppercase tracking-wider pr-6">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.length > 0 ? (
                    logs.map((log) => (
                      <TableRow key={log.id} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="text-[11px] whitespace-nowrap pl-6">
                          <div className="flex items-center gap-1.5 font-medium text-foreground/80">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            {format(new Date(log.activityDateTime), "MMM dd, HH:mm:ss")}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant="outline" className={cn(
                            "text-[8px] font-bold uppercase px-1.5 h-4 border-none",
                            log.category === 'ERROR' ? "bg-red-500/10 text-red-500" : 
                            log.category === 'WARNING' ? "bg-amber-500/10 text-amber-500" :
                            log.category === 'SECURITY' ? "bg-indigo-500/10 text-indigo-500" :
                            "bg-emerald-500/10 text-emerald-500"
                          )}>
                            {log.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="min-w-[200px]">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[13px] font-medium leading-tight">{log.activityDisplayName}</span>
                            <span className="text-[10px] text-muted-foreground/60 uppercase tracking-tighter">{log.operationType}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[250px]">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[12px] font-medium text-foreground/80">{getTargetName(log)}</span>
                            <span className="text-[10px] text-muted-foreground/50 uppercase tracking-tighter">{getTargetType(log)}</span>
                            
                            {log.targetResources?.[0]?.modifiedProperties?.length > 0 && (
                              <div className="mt-1.5 space-y-1">
                                {log.targetResources[0].modifiedProperties.slice(0, 2).map((prop: any, i: number) => (
                                  <div key={i} className="text-[9px] bg-background/40 p-1.5 rounded border border-border/30">
                                    <span className="font-bold text-primary/80 uppercase tracking-tighter">{prop.displayName}</span>
                                    <div className="flex items-center gap-1 mt-0.5 mt-0.5">
                                      <span className="text-muted-foreground/50 line-through truncate max-w-[80px]">{prop.oldValue || "none"}</span>
                                      <span className="text-[8px] opacity-30">→</span>
                                      <span className="text-foreground truncate max-w-[80px] font-medium">{prop.newValue}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-muted border border-border flex items-center justify-center">
                              <User className="h-3 w-3 text-muted-foreground" />
                            </div>
                            <span className="text-[12px] font-medium truncate max-w-[120px]">
                              {log.initiatedBy?.user?.userPrincipalName || log.initiatedBy?.app?.displayName || "System"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex items-center justify-end gap-3">
                            <Badge 
                               variant={log.result === "success" ? "success" : "destructive" as any} 
                               className="text-[9px] uppercase px-1.5 h-4 font-black border-none"
                            >
                              {log.result}
                            </Badge>
                            <MetadataViewer log={log} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="py-24 text-center">
                        <div className="flex flex-col items-center gap-2 opacity-30">
                          <Activity className="h-8 w-8" />
                          <p className="text-[13px] font-medium tracking-tight">No activity logs found for {activeSource === 'cloud' ? 'Azure' : 'Domain'}</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
             </div>
              
              {nextLink && activeSource === "cloud" && (
                <div className="p-6 flex justify-center border-t border-border bg-muted/5">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => fetchLogs(nextLink)}
                    disabled={isMoreLoading}
                    className="w-full max-w-sm gap-2 h-9 rounded-full font-bold text-[11px] uppercase tracking-wider"
                  >
                    {isMoreLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
                    Sync Older Events
                  </Button>
                </div>
              )}
            </ScrollArea>
          )}
        </div>
        
        <div className="px-6 py-4 border-t border-border bg-muted/30 flex justify-between items-center">
          <p className="text-[10px] text-muted-foreground italic"> logs are updated in real-time per administrative action.</p>
          <Button variant="ghost" size="sm" className="h-8 text-[11px] font-bold text-muted-foreground hover:text-foreground" onClick={() => window.open(activeSource === 'cloud' ? `https://portal.azure.com/#blade/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/Audit` : '#', "_blank")}>
            {activeSource === 'cloud' ? "Open Azure Portal" : "Advanced Export"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AuditLogDialog;
