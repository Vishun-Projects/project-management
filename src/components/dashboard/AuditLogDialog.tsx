"use client";

import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Shield, Clock, User, Activity, Loader2, AlertTriangle, Code, Copy, Check,
  Database, Cloud, Filter, X, Search, ChevronDown, CalendarRange, RotateCcw, Download
} from "lucide-react";
import { fetchDirectoryAudits } from "@/services/microsoft-graph";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { fetchLdapAuditLogsAction } from "@/app/actions/audit";

// ─── Raw Metadata Viewer ────────────────────────────────────────────────────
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
          <DialogTitle className="text-sm font-mono">Raw Metadata: {log.id}</DialogTitle>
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

// ─── Filter Select ──────────────────────────────────────────────────────────
function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-8 pl-3 pr-8 rounded-lg text-[11px] font-bold uppercase tracking-wide appearance-none cursor-pointer transition-all border outline-none focus:ring-1 focus:ring-primary/50",
          value !== "All"
            ? "bg-primary/10 text-primary border-primary/30"
            : "bg-muted/50 text-muted-foreground border-border hover:bg-muted/80"
        )}
      >
        <option value="All">All {label}s</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
    </div>
  );
}

// ─── Main Dialog ─────────────────────────────────────────────────────────────
const AuditLogDialog = () => {
  const [logs, setLogs] = useState<any[]>([]);
  // allLogs always accumulates every page — used for filter options and filtering
  const [allLogs, setAllLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMoreLoading, setIsMoreLoading] = useState(false);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextLink, setNextLink] = useState<string | undefined>(undefined);
  const [activeSource, setActiveSource] = useState<"cloud" | "domain">("cloud");

  // ── Filter state ────────────────────────────────────────────────────────────
  const [levelFilter, setLevelFilter] = useState("All");
  const [activityFilter, setActivityFilter] = useState("All");
  const [targetFilter, setTargetFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // ── Date range state ─────────────────────────────────────────────────────
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().split("T")[0]; // YYYY-MM-DD for <input type="date">
  const [dateFrom, setDateFrom] = useState(""); // empty = no lower bound
  const [dateTo, setDateTo]     = useState(""); // empty = no upper bound
  const [activePreset, setActivePreset] = useState("all");

  const PRESETS: { key: string; label: string; from: string; to: string }[] = [
    { key: "today",  label: "Today",     from: fmt(today),                              to: fmt(today) },
    { key: "7d",     label: "Last 7d",   from: fmt(new Date(today.getTime() - 6*864e5)), to: fmt(today) },
    { key: "30d",    label: "Last 30d",  from: fmt(new Date(today.getTime() - 29*864e5)), to: fmt(today) },
    { key: "90d",    label: "Last 90d",  from: fmt(new Date(today.getTime() - 89*864e5)), to: fmt(today) },
    {
      key: "month",
      label: "This Month",
      from: fmt(new Date(today.getFullYear(), today.getMonth(), 1)),
      to: fmt(today),
    },
    { key: "all", label: "All Time", from: "", to: "" },
  ];

  const applyPreset = (preset: typeof PRESETS[number]) => {
    setActivePreset(preset.key);
    setDateFrom(preset.from);
    setDateTo(preset.to);
    triggerFetch(undefined, undefined, preset.from, preset.to);
  };

  const applyCustomRange = () => {
    setActivePreset("custom");
    triggerFetch(undefined, undefined, dateFrom, dateTo);
  };

  // ── Data helpers ─────────────────────────────────────────────────────────
  const getTargetName = (log: any) => {
    if (!log.targetResources?.length) return "N/A";
    const p = log.targetResources[0];
    return p.displayName || p.userPrincipalName || "Unknown Object";
  };
  const getTargetType = (log: any) => log.targetResources?.[0]?.type || "";

  // ── Fetch ─────────────────────────────────────────────────────────────────
  // Internal: triggerFetch accepts all params explicitly so it can be called
  // from event handlers that fire before state updates settle.
  const triggerFetch = async (
    link?: string,
    sourceOverride?: "cloud" | "domain",
    fromDate?: string,
    toDate?: string,
  ) => {
    const source = sourceOverride || activeSource;
    const from = fromDate !== undefined ? fromDate : dateFrom;
    const to   = toDate   !== undefined ? toDate   : dateTo;

    if (link) {
      setIsMoreLoading(true);
    } else {
      setIsLoading(true);
      setLogs([]);
      setAllLogs([]);
      setLevelFilter("All"); setActivityFilter("All");
      setTargetFilter("All"); setSearchQuery("");
    }
    setError(null);
    try {
      if (source === "cloud") {
        // Build filterFrom ISO string for Graph $filter
        const filterFrom = from ? `${from}T00:00:00Z` : undefined;
        const filterTo   = to   ? `${to}T23:59:59Z`   : undefined;

        const response = await fetchDirectoryAudits(link, filterFrom, filterTo);
        let accumulated = link ? [...allLogs, ...response.value] : response.value;
        let cursor: string | undefined = response.nextLink;

        // Auto-drain remaining pages
        if (!link && cursor) {
          setIsLoadingAll(true);
          while (cursor) {
            const next = await fetchDirectoryAudits(cursor);
            accumulated = [...accumulated, ...next.value];
            cursor = next.nextLink;
          }
          setIsLoadingAll(false);
        }

        setLogs(accumulated);
        setAllLogs(accumulated);
        setNextLink(cursor);
      } else {
        const result = await fetchLdapAuditLogsAction();
        if (result.success) {
          setLogs(result.value || []);
          setAllLogs(result.value || []);
          setNextLink(undefined);
        } else { setError(result.error); }
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch audit logs.");
      setIsLoadingAll(false);
    } finally {
      setIsLoading(false); setIsMoreLoading(false);
    }
  };

  // Public wrapper (used by Dialog onOpenChange and tab switcher)
  const fetchLogs = (link?: string, sourceOverride?: "cloud" | "domain") =>
    triggerFetch(link, sourceOverride);

  // Manual "Load All" in case new pages arrived after initial load
  const fetchAllLogs = async () => {
    if (!nextLink || isLoadingAll) return;
    setIsLoadingAll(true);
    let cursor: string | undefined = nextLink;
    let accumulated: any[] = [...allLogs];
    try {
      while (cursor) {
        const response = await fetchDirectoryAudits(cursor);
        accumulated = [...accumulated, ...response.value];
        cursor = response.nextLink;
      }
      setLogs(accumulated);
      setAllLogs(accumulated);
      setNextLink(undefined);
    } catch (_) {
      // silently fail — partial data is fine
    } finally {
      setIsLoadingAll(false);
    }
  };

  // ── CSV Export helpers ────────────────────────────────────────────────────
  const csvCell = (v: any): string => {
    const s = String(v ?? "").replace(/"/g, '""');
    return /[,"\n\r]/.test(s) ? `"${s}"` : s;
  };

  const buildCSV = (rows: any[]): string => {
    const headers = [
      "Date & Time", "Level", "Activity", "Operation Type",
      "Target Name", "Target Type", "Actor", "Result",
    ];
    const lines = [
      headers.map(csvCell).join(","),
      ...rows.map(log => [
        log.activityDateTime ? format(new Date(log.activityDateTime), "yyyy-MM-dd HH:mm:ss") : "",
        log.category ?? "",
        log.activityDisplayName ?? "",
        log.operationType ?? "",
        getTargetName(log),
        getTargetType(log),
        log.initiatedBy?.user?.userPrincipalName || log.initiatedBy?.app?.displayName || "System",
        log.result ?? "",
      ].map(csvCell).join(",")),
    ];
    return lines.join("\n");
  };

  const triggerDownload = (csv: string, filename: string) => {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 2000);
  };

  // Export ALL logs across all dates — streams from server, starts immediately
  const handleExportAll = () => {
    // Build query params from current date range (empty = all time)
    const params = new URLSearchParams();
    if (dateFrom) params.set("from", `${dateFrom}T00:00:00Z`);
    if (dateTo)   params.set("to",   `${dateTo}T23:59:59Z`);
    const url = `/api/audit/export${params.toString() ? `?${params}` : ""}`;

    // Trigger browser download — streaming starts immediately on the server
    const a = document.createElement("a");
    a.href = url;
    a.download = ""; // filename comes from Content-Disposition header
    document.body.appendChild(a);
    a.click();
    setTimeout(() => document.body.removeChild(a), 1000);
  };

  // Export only the currently filtered / visible rows
  const handleExportFiltered = () => {
    const ts = format(new Date(), "yyyyMMdd_HHmmss");
    const label = dateFrom || dateTo
      ? `${dateFrom || "start"}_to_${dateTo || "now"}`
      : "filtered";
    triggerDownload(buildCSV(filteredLogs), `audit_logs_${label}_${ts}.csv`);
  };


  // ── Derived filter option lists — always from the COMPLETE allLogs dataset ─
  const levelOptions = useMemo(
    () => [...new Set(allLogs.map(l => l.category).filter(Boolean))].sort() as string[],
    [allLogs]
  );
  const activityOptions = useMemo(
    () => [...new Set(allLogs.map(l => l.activityDisplayName).filter(Boolean))].sort() as string[],
    [allLogs]
  );
  const targetOptions = useMemo(
    () => [...new Set(allLogs.map(l => getTargetType(l)).filter(Boolean))].sort() as string[],
    [allLogs]
  );

  // ── Filtered rows — always computed from COMPLETE allLogs, not a subset ───
  const filteredLogs = useMemo(() => {
    return allLogs.filter(log => {
      const matchLevel    = levelFilter    === "All" || log.category              === levelFilter;
      const matchActivity = activityFilter === "All" || log.activityDisplayName   === activityFilter;
      const matchTarget   = targetFilter   === "All" || getTargetType(log)        === targetFilter;
      const q = searchQuery.toLowerCase();
      const matchSearch = !q
        || log.activityDisplayName?.toLowerCase().includes(q)
        || getTargetName(log).toLowerCase().includes(q)
        || (log.initiatedBy?.user?.userPrincipalName || "").toLowerCase().includes(q);
      return matchLevel && matchActivity && matchTarget && matchSearch;
    });
  }, [allLogs, levelFilter, activityFilter, targetFilter, searchQuery]);

  const hasActiveFilters = levelFilter !== "All" || activityFilter !== "All" || targetFilter !== "All" || searchQuery !== "" || dateFrom !== "" || dateTo !== "";
  const resetFilters = () => {
    setLevelFilter("All"); setActivityFilter("All"); setTargetFilter("All"); setSearchQuery("");
  };
  const resetAll = () => {
    resetFilters();
    setDateFrom(""); setDateTo(""); setActivePreset("all");
    triggerFetch(undefined, undefined, "", "");
  };

  return (
    <Dialog onOpenChange={(open) => open && fetchLogs()}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 text-primary border-primary/20 hover:bg-primary/5">
          <Shield className="h-3.5 w-3.5" /> Audit Log
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-[90vw] lg:max-w-7xl max-h-[95vh] flex flex-col p-0 overflow-hidden bg-background">
        {/* ── Header ─────────────────────────────────────────────────────── */}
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

        {/* ── Date Range Bar ──────────────────────────────────────────────── */}
        <div className="px-6 py-2.5 border-b border-border bg-muted/10 flex flex-wrap items-center gap-2">
          <CalendarRange className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mr-1">Range:</span>

          {/* Quick presets */}
          {PRESETS.map(p => (
            <button
              key={p.key}
              onClick={() => applyPreset(p)}
              disabled={isLoading || isLoadingAll}
              className={cn(
                "h-7 px-3 rounded-full text-[11px] font-bold transition-all border",
                activePreset === p.key
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-muted/50 text-muted-foreground border-border hover:bg-muted/80"
              )}
            >
              {p.label}
            </button>
          ))}

          <div className="h-4 w-px bg-border mx-1" />

          {/* Custom date range */}
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              max={dateTo || fmt(today)}
              onChange={e => { setDateFrom(e.target.value); setActivePreset("custom"); }}
              className="h-7 px-2 rounded-lg text-[11px] bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-primary/50 text-foreground"
            />
            <span className="text-[10px] text-muted-foreground font-bold">→</span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom}
              max={fmt(today)}
              onChange={e => { setDateTo(e.target.value); setActivePreset("custom"); }}
              className="h-7 px-2 rounded-lg text-[11px] bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-primary/50 text-foreground"
            />
            <Button
              size="sm"
              onClick={applyCustomRange}
              disabled={isLoading || isLoadingAll || (!dateFrom && !dateTo)}
              className="h-7 px-3 text-[11px] font-bold"
            >
              Apply
            </Button>
          </div>

          {(isLoading || isLoadingAll) && (
            <div className="ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              {isLoadingAll ? "Loading all pages…" : "Fetching…"}
            </div>
          )}
          {!isLoading && !isLoadingAll && (dateFrom || dateTo) && (
            <button
              onClick={resetAll}
              className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" /> Clear
            </button>
          )}
        </div>

        {!isLoading && !error && allLogs.length > 0 && (
          <div className="px-6 py-3 border-y border-border bg-muted/20 flex flex-wrap items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />

            {/* Free-text search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search activity, target, actor…"
                className="h-8 pl-8 pr-3 rounded-lg text-[11px] bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-primary/50 w-56 placeholder:text-muted-foreground/50"
              />
            </div>

            <div className="h-4 w-px bg-border mx-1" />

            {/* Dropdown filters */}
            <FilterSelect label="Level"           value={levelFilter}    options={levelOptions}    onChange={setLevelFilter}    />
            <FilterSelect label="Activity"        value={activityFilter} options={activityOptions} onChange={setActivityFilter} />
            <FilterSelect label="Target Resource" value={targetFilter}   options={targetOptions}   onChange={setTargetFilter}   />

            {/* Load All Pages + Event count + reset */}
            <div className="ml-auto flex items-center gap-2">
              {nextLink && activeSource === "cloud" && (
                <Button
                  variant="outline" size="sm"
                  onClick={fetchAllLogs}
                  disabled={isLoadingAll}
                  className="h-7 px-3 text-[11px] font-bold gap-1.5 border-dashed"
                  title="Load all pages to filter across every event"
                >
                  {isLoadingAll
                    ? <><Loader2 className="h-3 w-3 animate-spin" /> Loading all…</>
                    : <><Activity className="h-3 w-3" /> Load all logs</>}
                </Button>
              )}
              <span className="text-[11px] text-muted-foreground">
                <span className="font-bold text-foreground">{filteredLogs.length}</span>
                {" of "}
                <span className="font-medium">{allLogs.length}</span>
                {nextLink ? "+ more" : ""} events
              </span>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={resetFilters}
                  className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1">
                  <X className="h-3 w-3" /> Reset
                </Button>
              )}
            </div>
          </div>
        )}

        {/* ── Content ──────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-hidden p-6 pt-2">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
              <p className="text-muted-foreground animate-pulse">
                Syncing logs from {activeSource === "cloud" ? "Azure Enterprise" : "Local Domain"}…
              </p>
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
              <Button variant="outline" size="sm" onClick={() => fetchLogs()} className="mt-4">Try Again</Button>
            </div>
          ) : (
            <ScrollArea className="h-[62vh] rounded-xl border border-border bg-muted/10">
              <div className="min-w-[900px]">
                <Table>
                  <TableHeader className="bg-muted sticky top-0 z-10 shadow-sm">
                    <TableRow>
                      <TableHead className="w-[180px] text-[11px] font-bold uppercase tracking-wider pl-6">Date & Time</TableHead>
                      <TableHead className="w-[110px] text-[11px] font-bold uppercase tracking-wider">Level</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider">Activity</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider">Target Resource</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider">Actor (Who)</TableHead>
                      <TableHead className="text-right text-[11px] font-bold uppercase tracking-wider pr-6">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.length > 0 ? (
                      filteredLogs.map(log => (
                        <TableRow key={log.id} className="hover:bg-muted/50 transition-colors">
                          {/* Date */}
                          <TableCell className="text-[11px] whitespace-nowrap pl-6">
                            <div className="flex items-center gap-1.5 font-medium text-foreground/80">
                              <Clock className="h-3 w-3 text-muted-foreground" />
                              {format(new Date(log.activityDateTime), "MMM dd, HH:mm:ss")}
                            </div>
                          </TableCell>
                          {/* Level */}
                          <TableCell className="whitespace-nowrap">
                            <Badge variant="outline" className={cn(
                              "text-[8px] font-bold uppercase px-1.5 h-4 border-none",
                              log.category === "ERROR"    ? "bg-red-500/10 text-red-500" :
                              log.category === "WARNING"  ? "bg-amber-500/10 text-amber-500" :
                              log.category === "SECURITY" ? "bg-indigo-500/10 text-indigo-500" :
                              "bg-emerald-500/10 text-emerald-500"
                            )}>
                              {log.category}
                            </Badge>
                          </TableCell>
                          {/* Activity */}
                          <TableCell className="min-w-[200px]">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[13px] font-medium leading-tight">{log.activityDisplayName}</span>
                              <span className="text-[10px] text-muted-foreground/60 uppercase tracking-tighter">{log.operationType}</span>
                            </div>
                          </TableCell>
                          {/* Target Resource */}
                          <TableCell className="max-w-[250px]">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[12px] font-medium text-foreground/80">{getTargetName(log)}</span>
                              <span className="text-[10px] text-muted-foreground/50 uppercase tracking-tighter">{getTargetType(log)}</span>
                              {log.targetResources?.[0]?.modifiedProperties?.length > 0 && (
                                <div className="mt-1.5 space-y-1">
                                  {log.targetResources[0].modifiedProperties.slice(0, 2).map((prop: any, i: number) => (
                                    <div key={i} className="text-[9px] bg-background/40 p-1.5 rounded border border-border/30">
                                      <span className="font-bold text-primary/80 uppercase tracking-tighter">{prop.displayName}</span>
                                      <div className="flex items-center gap-1 mt-0.5">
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
                          {/* Actor */}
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
                          {/* Status */}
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
                          <div className="flex flex-col items-center gap-3 opacity-40">
                            <Filter className="h-8 w-8" />
                            <div>
                              <p className="text-[13px] font-semibold">No matching events</p>
                              <p className="text-[11px] mt-1 text-muted-foreground">
                                {hasActiveFilters
                                  ? "Try adjusting or resetting your filters."
                                  : `No activity logs found for ${activeSource === "cloud" ? "Azure" : "Domain"}.`}
                              </p>
                            </div>
                            {hasActiveFilters && (
                              <Button variant="outline" size="sm" onClick={resetFilters} className="h-8 text-[11px] mt-1 gap-1.5">
                                <X className="h-3 w-3" /> Reset Filters
                              </Button>
                            )}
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
                    variant="outline" size="sm"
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

        {/* ── Footer ─────────────────────────────────────────────────────── */}
        <div className="px-6 py-4 border-t border-border bg-muted/30 flex flex-wrap justify-between items-center gap-3">
          <p className="text-[10px] text-muted-foreground italic">
            logs are updated in real-time per administrative action.
          </p>

          <div className="flex items-center gap-2 ml-auto">
            {/* Export currently visible / filtered rows */}
            {filteredLogs.length > 0 && (
              <Button
                variant="outline" size="sm"
                onClick={handleExportFiltered}
                disabled={isExporting}
                className="h-8 gap-2 text-[11px] font-bold"
                title={`Download ${filteredLogs.length} visible rows as CSV`}
              >
                <Download className="h-3.5 w-3.5" />
                Export View ({filteredLogs.length})
              </Button>
            )}

            {/* Export ALL logs — streams directly from server, no wait */}
            <Button
              variant="default" size="sm"
              onClick={handleExportAll}
              disabled={isLoading}
              className="h-8 gap-2 text-[11px] font-bold"
              title="Stream and download every audit log event from all dates"
            >
              <Download className="h-3.5 w-3.5" /> Download All Logs CSV
            </Button>


            <div className="h-4 w-px bg-border mx-1" />

            <Button
              variant="ghost" size="sm"
              className="h-8 text-[11px] font-bold text-muted-foreground hover:text-foreground"
              onClick={() => window.open(
                activeSource === "cloud"
                  ? "https://portal.azure.com/#blade/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/Audit"
                  : "#",
                "_blank"
              )}
            >
              {activeSource === "cloud" ? "Open Azure Portal" : "Advanced Export"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AuditLogDialog;
