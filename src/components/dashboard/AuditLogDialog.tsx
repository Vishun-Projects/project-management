import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Shield, Clock, User, Activity, Loader2, AlertTriangle, Code, Copy, Check } from "lucide-react";
import { fetchDirectoryAudits } from "@/services/microsoft-graph";
import { dbSyncService } from "@/services/db-sync";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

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

  const fetchLogs = async (link?: string) => {
    if (link) setIsMoreLoading(true);
    else {
      setIsLoading(true);
      
      // Attempt to load from cache first for instant UX
      const cached = await dbSyncService.fetchModuleCache('SYSTEM_DIRECTORY', 'audit_log');
      if (cached && cached.length > 0) {
        setLogs(cached);
        setIsLoading(false); // Stop main loader if we have cache
      } else {
        setLogs([]);
      }
    }
    setError(null);
    try {
      const response = await fetchDirectoryAudits(link);
      setLogs(prev => link ? [...prev, ...response.value] : response.value);
      setNextLink(response.nextLink);
    } catch (err: any) {
      console.error("Audit log fetch error:", err);
      setError(err.message || "Failed to fetch audit logs. You may need AuditLog.Read.All permissions.");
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
      <DialogContent className="max-w-[90vw] lg:max-w-7xl max-h-[95vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="h-5 w-5 text-primary" /> Directory Audit Logs
          </DialogTitle>
          <p className="text-sm text-muted-foreground">Recent administrative and system activities in the directory</p>
        </DialogHeader>

        <div className="flex-1 overflow-hidden p-6 pt-2">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
              <p className="text-muted-foreground animate-pulse">Syncing logs from Azure Enterprise...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4 px-10 text-center">
              <div className="p-4 rounded-full bg-destructive/10">
                <AlertTriangle className="h-8 w-8 text-destructive" />
              </div>
              <div>
                <h4 className="font-semibold text-foreground">Permission Error</h4>
                <p className="text-sm text-muted-foreground mt-2 max-w-md">{error}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => fetchLogs()} className="mt-4">
                Try Again
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-[60vh] rounded-md border border-border">
              <div className="min-w-[900px]">
                <Table>
                <TableHeader className="bg-muted sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-[180px]">Date & Time</TableHead>
                    <TableHead className="w-[100px]">Category</TableHead>
                    <TableHead>Activity</TableHead>
                    <TableHead>Target Resource</TableHead>
                    <TableHead>Actor (Who)</TableHead>
                    <TableHead className="text-right">Response</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.length > 0 ? (
                    logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-[11px] whitespace-nowrap">
                          <div className="flex items-center gap-1.5 font-medium">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            {format(new Date(log.activityDateTime), "MMM dd, HH:mm")}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant="outline" className="text-[9px] font-normal uppercase bg-muted/20">
                            {log.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="min-w-[150px]">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium leading-tight">{log.activityDisplayName}</span>
                            <span className="text-[10px] text-muted-foreground mt-0.5">{log.operationType}</span>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[200px]">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">{getTargetName(log)}</span>
                            <span className="text-[10px] text-muted-foreground uppercase">{getTargetType(log)}</span>
                            
                            {/* Modified Properties Preview */}
                            {log.targetResources?.[0]?.modifiedProperties?.length > 0 && (
                              <div className="mt-1.5 space-y-1">
                                {log.targetResources[0].modifiedProperties.slice(0, 2).map((prop: any, i: number) => (
                                  <div key={i} className="text-[9px] bg-muted/40 p-1 rounded border border-border/50">
                                    <span className="font-semibold text-primary">{prop.displayName}:</span>{" "}
                                    <span className="text-muted-foreground line-through opacity-50">{prop.oldValue || "none"}</span>
                                    {" → "}
                                    <span className="text-foreground">{prop.newValue}</span>
                                  </div>
                                ))}
                                {log.targetResources[0].modifiedProperties.length > 2 && (
                                  <span className="text-[8px] text-muted-foreground italic">
                                    +{log.targetResources[0].modifiedProperties.length - 2} more...
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                              <User className="h-3 w-3 text-primary" />
                            </div>
                            <span className="text-xs truncate max-w-[100px]">
                              {log.initiatedBy?.user?.userPrincipalName || log.initiatedBy?.app?.displayName || "System"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-3">
                            <Badge 
                              variant={log.result === "success" ? "success" : "destructive" as any} 
                              className="text-[9px] uppercase px-1.5 h-5 font-bold"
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
                      <TableCell colSpan={6} className="py-20 text-center text-muted-foreground">
                        No audit logs available for the selected period.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
             </div>
              
              {nextLink && (
                <div className="p-4 flex justify-center border-t border-border">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => fetchLogs(nextLink)}
                    disabled={isMoreLoading}
                    className="w-full max-w-xs gap-2"
                  >
                    {isMoreLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
                    Load Older Activity
                  </Button>
                </div>
              )}
            </ScrollArea>
          )}
        </div>
        
        <div className="p-4 border-t border-border bg-muted/20 flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => window.open(`https://portal.azure.com/#blade/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/Audit`, "_blank")}>
            View in Azure Portal
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AuditLogDialog;
