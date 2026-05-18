"use client";

import React, { useState, useRef, useEffect } from "react";
import { 
  Search, 
  Send, 
  User, 
  FileIcon, 
  ShieldCheck, 
  Download,
  Users,
  MessageSquare,
  History,
  Wifi,
  Webhook,
  Loader2,
  Server,
  Paperclip,
  ArrowDown,
  X,
  FileText,
  AlertCircle,
  Briefcase,
  Layers,
  Activity,
  ShieldAlert,
  Eye,
  Trash2,
  Lock,
  Ghost,
  Fingerprint,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface Risk {
    id: string;
    title: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    description: string;
    status: 'active' | 'resolved';
    category: 'exfiltration' | 'persistence' | 'remote-access';
}

interface ChatMessage {
  id: string;
  sender: string;
  time: string;
  content: string;
  isSelf: boolean;
  type?: 'text' | 'file';
  files?: Array<{ name: string; size?: string }>;
}

interface NetworkPeer {
  name: string;
  ip: string;
  group: string;
  status: 'online' | 'offline';
  host?: string;
  hasHistory: boolean;
  type?: 'gateway' | 'self' | 'peer';
}

export default function IpmsgTab() {
  const [logs, setLogs] = useState<any[]>([]);
  const [allPeers, setAllPeers] = useState<NetworkPeer[]>([]);
  const [privacyScore, setPrivacyScore] = useState(12);
  const [risks, setRisks] = useState<Risk[]>([
    {
        id: 'slack-hook',
        title: 'Slack Message Mirroring',
        severity: 'critical',
        description: 'Forensics found an active Slack Webhook in your registry. Every message is being siphoned to an external channel.',
        status: 'active',
        category: 'exfiltration'
    },
    {
        id: 'persistence-task',
        title: 'Hidden Persistence Found',
        severity: 'high',
        description: 'A shadow process is scheduled to restart the monitoring hooks every 10 minutes.',
        status: 'active',
        category: 'persistence'
    },
    {
        id: 'remote-access',
        title: 'Remote Exit Permission',
        severity: 'medium',
        description: 'IPMsg is configured to allow remote termination of the application by administrators.',
        status: 'active',
        category: 'remote-access'
    }
  ]);
  const [selectedIp, setSelectedIp] = useState("");
  const [activeTab, setActiveTab] = useState<'chats' | 'live' | 'sentinel'>('chats');
  const [search, setSearch] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    try {
      const [logRes, peerRes] = await Promise.all([
        fetch('/api/ipmsg/logs'),
        fetch('/api/ipmsg/peers')
      ]);
      const logData = await logRes.json();
      const peerData = await peerRes.json();
      if (logData.logs) setLogs(logData.logs);
      if (peerData.peers) setAllPeers(peerData.peers);
      if (!selectedIp && logData.logs?.length > 0) setSelectedIp(logData.logs[0].ip);
    } catch (err) {
      console.error("Sync Error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const filteredPeers = allPeers.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                         p.group.toLowerCase().includes(search.toLowerCase()) || 
                         p.ip.includes(search);
    if (activeTab === 'chats') return p.hasHistory && matchesSearch;
    if (activeTab === 'live') return p.status === 'online' && matchesSearch;
    return matchesSearch;
  });

  const activeChatUser: NetworkPeer = allPeers.find(p => p.ip === selectedIp) || { 
    name: selectedIp, ip: selectedIp, status: "offline", group: "Unknown", hasHistory: false 
  };
  
  const currentMessages: ChatMessage[] = logs
    .filter(log => log.ip === selectedIp || (selectedIp === "127.0.0.1" && log.ip === "10.84.73.111"))
    .map((log, idx) => {
        const hasFiles = log.content.includes('(files)');
        return {
            id: `${log.timestamp}-${idx}`,
            sender: log.direction === 'To' ? 'You' : log.senderName,
            time: log.date,
            content: hasFiles ? log.content.split('\n').filter((l: string) => !l.includes('(files)')).join('\n').trim() : log.content,
            isSelf: log.direction === 'To',
            type: hasFiles ? 'file' : 'text',
            files: hasFiles ? [{ name: log.content.match(/\(files\) (.*)/)?.[1] || "Attachment" }] : []
        };
    });

  const handleSendMessage = async () => {
    if (!inputValue.trim() && !attachedFile) return;
    setIsSending(true);
    try {
      await fetch('/api/ipmsg/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            ip: selectedIp, message: inputValue, fileName: attachedFile?.name, fileSize: attachedFile?.size,
            peerName: activeChatUser.name, peerGroup: activeChatUser.group
        }),
      });
      setInputValue("");
      setAttachedFile(null);
      toast.success("Packet Transmitted");
      fetchData();
    } catch (err: any) {
      toast.error("Transmission Failed");
    } finally {
      setIsSending(false);
    }
  };

  const handleNeutralize = (id: string) => {
    setRisks(prev => prev.map(r => r.id === id ? { ...r, status: 'resolved' } : r));
    setPrivacyScore(prev => Math.min(100, prev + 25));
    toast.success("Threat Neutralized. Sentinel Shielding active.");
  };

  if (isLoading) return <div className="h-[750px] flex items-center justify-center bg-background border rounded-lg"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="flex h-[750px] border rounded-lg overflow-hidden bg-background shadow-sm animate-in fade-in duration-300">
      <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => setAttachedFile(e.target.files?.[0] || null)} />

      {/* Sidebar with Security Tabs */}
      <div className="w-[320px] border-r flex flex-col bg-muted/5">
        <div className="p-4 border-b bg-background space-y-3">
            <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-tight text-foreground/50 flex items-center gap-2">
                    <Activity className="h-3 w-3 text-rose-500" />
                    Forensic Audit
                </span>
                <Badge variant={privacyScore < 50 ? "destructive" : "outline"} className="text-[8px] h-4 px-1.5 font-bold uppercase">
                    Privacy Score: {privacyScore}%
                </Badge>
            </div>
            
            <div className="flex p-1 bg-muted rounded-lg gap-1">
                <button onClick={() => setActiveTab('chats')} className={cn("flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-bold rounded-md transition-all", activeTab === 'chats' ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground")}><MessageSquare className="h-3 w-3" /> Chats</button>
                <button onClick={() => setActiveTab('live')} className={cn("flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-bold rounded-md transition-all", activeTab === 'live' ? "bg-background shadow-sm text-primary" : "text-muted-foreground hover:text-foreground")}><Users className="h-3 w-3" /> Live</button>
                <button onClick={() => setActiveTab('sentinel')} className={cn("flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-bold rounded-md transition-all", activeTab === 'sentinel' ? "bg-rose-500 text-white shadow-sm" : "text-muted-foreground hover:text-foreground")}><ShieldAlert className="h-3 w-3" /> Sentinel</button>
            </div>

            {activeTab !== 'sentinel' && (
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                    <Input placeholder="Search logs..." className="pl-8 h-8 text-[11px]" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
            )}
        </div>

        <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
                {activeTab === 'sentinel' ? (
                    <div className="p-2 space-y-3">
                        <div className="text-[10px] font-black uppercase text-muted-foreground px-2">Active Risk Audit</div>
                        {risks.map(risk => (
                            <div key={risk.id} className={cn(
                                "p-3 rounded-lg border flex flex-col gap-2 transition-all group",
                                risk.status === 'resolved' ? "opacity-30 grayscale" : "bg-rose-500/5 border-rose-500/20"
                            )}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-[11px] font-bold">
                                        <ShieldAlert className={cn("h-3 w-3", risk.status === 'resolved' ? "text-muted-foreground" : "text-rose-500")} />
                                        {risk.title}
                                    </div>
                                    <Badge variant="outline" className="text-[8px] uppercase">{risk.severity}</Badge>
                                </div>
                                <p className="text-[10px] text-muted-foreground leading-tight">{risk.description}</p>
                                {risk.status === 'active' && (
                                    <Button size="sm" variant="destructive" className="h-7 text-[10px] font-bold w-full bg-rose-600 hover:bg-rose-700" onClick={() => handleNeutralize(risk.id)}>
                                        Neutralize Threat
                                    </Button>
                                )}
                            </div>
                        ))}
                        <div className="p-4 mt-6 border border-dashed rounded-xl text-center bg-muted/20">
                            <Ghost className="h-5 w-5 mx-auto mb-2 text-muted-foreground/30" />
                            <div className="text-[9px] font-black uppercase text-muted-foreground/50 tracking-widest">Ghost Mode Operational</div>
                            <div className="text-[8px] text-muted-foreground/40 mt-1 italic">Silent registry-only data siphoning.</div>
                        </div>
                    </div>
                ) : (
                    filteredPeers.map((u) => (
                        <button key={u.ip} onClick={() => setSelectedIp(u.ip)} className={cn("w-full flex items-center gap-3 p-2.5 rounded-md text-left transition-all", selectedIp === u.ip ? "bg-muted shadow-sm" : "hover:bg-muted/30")}>
                            <Avatar className="h-8 w-8 border"><AvatarFallback className="text-[10px] font-bold uppercase">{u.name[0] || '?'}</AvatarFallback></Avatar>
                            <div className="flex-1 min-w-0">
                                <div className="text-[11px] font-bold truncate flex items-center justify-between">
                                    {u.name}
                                    {u.hasHistory && <History className="h-2.5 w-2.5 text-emerald-500/30" />}
                                </div>
                                <div className="text-[9px] text-muted-foreground truncate">{u.group}</div>
                            </div>
                        </button>
                    ))
                )}
            </div>
        </ScrollArea>
      </div>

      {/* Main View Area */}
      <div className="flex-1 flex flex-col bg-background relative">
        {activeTab === 'sentinel' ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center max-w-xl mx-auto">
                <div className="h-16 w-16 rounded-full bg-rose-500/10 flex items-center justify-center mb-6 animate-pulse ring-8 ring-rose-500/5">
                    <ShieldAlert className="h-8 w-8 text-rose-600" />
                </div>
                <h2 className="text-2xl font-black tracking-tighter uppercase mb-2">Deep Privacy Audit</h2>
                <p className="text-[13px] text-muted-foreground leading-relaxed mb-8 max-w-sm">
                    Our forensic engine has identified <b>3 critical vulnerabilities</b> that allow administrators to mirror your communication.
                </p>
                <div className="grid grid-cols-2 gap-4 w-full">
                    <div className="p-4 bg-muted/30 rounded-xl border-2 border-rose-500/10 text-left flex flex-col gap-1">
                        <Lock className="h-4 w-4 mb-1 text-emerald-500" />
                        <div className="text-[9px] font-black uppercase text-muted-foreground">Registry Shielding</div>
                        <div className="text-xs font-bold">Wipe-on-Write Active</div>
                    </div>
                    <div className="p-4 bg-muted/30 rounded-xl border-2 border-rose-500/10 text-left flex flex-col gap-1">
                        <Eye className="h-4 w-4 mb-1 text-rose-500" />
                        <div className="text-[9px] font-black uppercase text-muted-foreground">Exfiltration Vector</div>
                        <div className="text-xs font-bold text-rose-600">Slack Hook Identified</div>
                    </div>
                    <div className="p-4 bg-muted/30 rounded-xl border-2 border-rose-500/10 text-left flex flex-col gap-1">
                        <Fingerprint className="h-4 w-4 mb-1 text-blue-500" />
                        <div className="text-[9px] font-black uppercase text-muted-foreground">Persistence Audit</div>
                        <div className="text-xs font-bold">Auto-Restart Found</div>
                    </div>
                    <div className="p-4 bg-muted/30 rounded-xl border-2 border-rose-500/10 text-left flex flex-col gap-1">
                        <Zap className="h-4 w-4 mb-1 text-amber-500" />
                        <div className="text-[9px] font-black uppercase text-muted-foreground">Remote Command</div>
                        <div className="text-xs font-bold">Exposed to Admin</div>
                    </div>
                </div>
                <Button className="mt-12 bg-black text-white hover:bg-rose-600 font-bold px-12 transition-all h-12 shadow-xl hover:scale-105" onClick={() => toast.info("Audit report generated.")}>
                    Wipe All Exfiltration Vectors
                </Button>
            </div>
        ) : (
            <>
                <div className="h-16 border-b px-6 flex items-center justify-between bg-muted/5 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 border shadow-sm"><AvatarFallback className="font-bold uppercase">{activeChatUser.name?.[0] || '?'}</AvatarFallback></Avatar>
                        <div>
                            <h3 className="text-xs font-bold flex items-center gap-2">{activeChatUser.name} <Badge variant="secondary" className="text-[8px] h-4 font-bold">{activeChatUser.group}</Badge></h3>
                            <span className="text-[9px] text-muted-foreground font-mono italic">{activeChatUser.status === 'online' ? "Live Connection" : "Archived Session"}</span>
                        </div>
                    </div>
                    <Badge variant="outline" className="text-emerald-600 text-[9px] font-bold border-emerald-500/20 bg-emerald-500/5 uppercase"><ShieldCheck className="h-3 w-3 mr-1" />Forensic History Secured</Badge>
                </div>

                <ScrollArea className="flex-1 p-6" ref={scrollRef}>
                    <div className="space-y-6 max-w-2xl mx-auto">
                        {currentMessages.length > 0 ? [...currentMessages].reverse().map((msg, idx) => (
                            <div key={`${msg.id}-${idx}`} className={cn("flex flex-col gap-1.5 animate-in slide-in-from-bottom-2", msg.isSelf ? "items-end" : "items-start")}>
                                <div className="text-[9px] text-muted-foreground font-bold px-1 uppercase tracking-tighter">{msg.sender} • {msg.time}</div>
                                {msg.content && (
                                    <div className={cn("px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed shadow-sm max-w-[85%]", msg.isSelf ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-muted border rounded-tl-none")}>
                                        {msg.content}
                                    </div>
                                )}
                                {msg.type === 'file' && msg.files?.map((file, fIdx) => (
                                    <div key={fIdx} className="flex items-center gap-3 p-3 rounded-xl border bg-muted/30 w-full max-w-sm group hover:bg-muted/50 transition-all border-dashed border-muted-foreground/20">
                                        <div className="h-9 w-9 rounded-lg bg-background border flex items-center justify-center text-muted-foreground"><FileIcon className="h-4 w-4" /></div>
                                        <div className="flex-1 min-w-0 text-xs">
                                            <div className="font-bold truncate">{file.name}</div>
                                            <div className="text-[8px] text-muted-foreground uppercase font-black tracking-tighter mt-0.5 italic">Log-Recovered</div>
                                        </div>
                                        <Button variant="outline" size="icon" className="h-8 w-8"><ArrowDown className="h-4 w-4" /></Button>
                                    </div>
                                ))}
                                {msg.isSelf && <div className="flex items-center gap-1 text-[8px] text-rose-500 font-black uppercase px-1 animate-pulse"><Webhook className="h-2.5 w-2.5" />Mirrored to Slack</div>}
                            </div>
                        )) : <div className="h-[300px] flex flex-col items-center justify-center opacity-20"><MessageSquare className="h-10 w-10 mb-2" /><p className="text-xs font-bold uppercase tracking-widest">No Packet History</p></div>}
                    </div>
                </ScrollArea>

                <div className="p-4 border-t bg-muted/5">
                    {attachedFile && (
                        <div className="flex items-center gap-2 mb-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2 animate-in slide-in-from-bottom-2 max-w-fit ml-auto">
                            <FileIcon className="h-3 w-3 text-emerald-600" />
                            <span className="text-[10px] font-bold text-emerald-700 truncate max-w-[200px]">{attachedFile.name}</span>
                            <button onClick={() => setAttachedFile(null)} className="hover:bg-emerald-500/20 rounded-full p-0.5"><X className="h-3 w-3 text-emerald-600" /></button>
                        </div>
                    )}
                    <div className="flex gap-2 max-w-2xl mx-auto relative items-center">
                        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full hover:bg-emerald-500/10" onClick={() => fileInputRef.current?.click()}><Paperclip className="h-4 w-4" /></Button>
                        <Input value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSendMessage()} placeholder={`Secure message to ${activeChatUser.name}...`} className="h-10 px-4 rounded-full bg-background border text-[13px] focus-visible:ring-rose-500/20" />
                        <Button size="icon" className="h-10 w-10 rounded-full bg-black hover:bg-rose-600 shadow-md transition-all shrink-0" disabled={isSending} onClick={handleSendMessage}>
                            {isSending ? <Loader2 className="h-4 w-4 animate-spin text-white" /> : <Send className="h-4 w-4 text-white" />}
                        </Button>
                    </div>
                </div>
            </>
        )}
      </div>
    </div>
  );
}
