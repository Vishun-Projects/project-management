"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Search,
  Send,
  User,
  FileText,
  FileSpreadsheet,
  FileImage,
  Paperclip,
  X,
  RefreshCw,
  Wifi,
  WifiOff,
  MessageSquare,
  Users,
  Copy,
  Check,
  ArrowDown,
  Loader2,
  Radio
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ChatMessage {
  id: string;
  sender: string;
  time: string;
  content: string;
  isSelf: boolean;
  type?: 'text' | 'file';
  files?: Array<{ name: string; size?: string }>;
  timestamp: number;
}

interface NetworkPeer {
  name: string;
  ip: string;
  group: string;
  status: 'online' | 'offline';
  host?: string;
  hasHistory: boolean;
  type?: 'gateway' | 'self' | 'peer';
  lastMessage?: string;
  lastMessageTime?: string;
}

export default function IpmsgTab() {
  const [logs, setLogs] = useState<any[]>([]);
  const [allPeers, setAllPeers] = useState<NetworkPeer[]>([]);
  const [selectedIp, setSelectedIp] = useState<string>("");
  const [activeView, setActiveView] = useState<'chats' | 'peers'>('chats');
  const [search, setSearch] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [copiedIp, setCopiedIp] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async (showToast: boolean = false) => {
    try {
      setIsRefreshing(true);
      const [logRes, peerRes] = await Promise.all([
        fetch('/api/ipmsg/logs').catch(() => null),
        fetch('/api/ipmsg/peers').catch(() => null)
      ]);

      const logData = logRes?.ok ? await logRes.json().catch(() => ({})) : {};
      const peerData = peerRes?.ok ? await peerRes.json().catch(() => ({})) : {};

      if (logData.logs) setLogs(logData.logs);
      if (peerData.peers) setAllPeers(peerData.peers);

      if (showToast) {
        toast.success("IPMsg synced");
      }
    } catch (err) {
      console.error("IPMsg sync error:", err);
      if (showToast) toast.error("Failed to sync IPMsg");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(false), 8000);
    return () => clearInterval(interval);
  }, []);

  // Merge discovered peers and log entries into enriched contacts
  const enrichedPeers = useMemo(() => {
    const peerMap = new Map<string, NetworkPeer>();

    // 1. Seed with discovered peers
    allPeers.forEach((p) => {
      peerMap.set(p.ip, {
        ...p,
        hasHistory: Boolean(p.hasHistory),
      });
    });

    // 2. Enhance with log entries
    logs.forEach((log) => {
      const ip = log.ip;
      if (!ip) return;

      const existing = peerMap.get(ip);
      const isSelf = log.direction === "To";
      const cleanContent = log.content?.split('\n')[0] || "Attachment";

      if (existing) {
        existing.hasHistory = true;
        if (!existing.lastMessage) {
          existing.lastMessage = cleanContent;
          existing.lastMessageTime = log.date;
        }
        if (log.senderName && !isSelf && (existing.name === existing.ip || existing.name === "Unknown")) {
          existing.name = log.senderName;
        }
        if (log.group && existing.group === "Office") {
          existing.group = log.group;
        }
      } else {
        peerMap.set(ip, {
          ip,
          name: (!isSelf && log.senderName) ? log.senderName : ip,
          group: log.group || "LAN",
          status: "offline",
          hasHistory: true,
          lastMessage: cleanContent,
          lastMessageTime: log.date,
          type: "peer"
        });
      }
    });

    return Array.from(peerMap.values());
  }, [allPeers, logs]);

  // Set default selected IP once data loads
  useEffect(() => {
    if (!selectedIp && enrichedPeers.length > 0) {
      const firstWithHistory = enrichedPeers.find((p) => p.hasHistory);
      setSelectedIp(firstWithHistory ? firstWithHistory.ip : enrichedPeers[0].ip);
    }
  }, [enrichedPeers, selectedIp]);

  // Filter peers based on search and active tab
  const filteredPeers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedPeers.filter((p) => {
      const matchesSearch = !q ||
        p.name.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q) ||
        p.ip.includes(q);

      if (activeView === 'chats') {
        return p.hasHistory && matchesSearch;
      }
      return matchesSearch;
    });
  }, [enrichedPeers, search, activeView]);

  const activeChatUser: NetworkPeer = useMemo(() => {
    return enrichedPeers.find((p) => p.ip === selectedIp) || {
      name: selectedIp || "Unknown Host",
      ip: selectedIp || "0.0.0.0",
      group: "LAN",
      status: "offline",
      hasHistory: false,
    };
  }, [enrichedPeers, selectedIp]);

  // Parse conversation messages for current selected contact
  const currentMessages: ChatMessage[] = useMemo(() => {
    if (!selectedIp) return [];
    return logs
      .filter((log) => log.ip === selectedIp || (selectedIp === "127.0.0.1" && log.ip === "10.84.73.111"))
      .map((log, idx) => {
        const hasFiles = log.content?.includes('(files)');
        const fileMatch = log.content?.match(/\(files\)\s*(.*)/);
        const fileName = fileMatch ? fileMatch[1]?.trim() : undefined;
        const bodyText = hasFiles
          ? log.content.split('\n').filter((l: string) => !l.includes('(files)')).join('\n').trim()
          : (log.content || "").trim();

        return {
          id: `${log.timestamp || idx}-${idx}`,
          sender: log.direction === 'To' ? 'You' : (log.senderName || activeChatUser.name || 'User'),
          time: log.date || '',
          content: bodyText,
          isSelf: log.direction === 'To',
          type: hasFiles ? ('file' as const) : ('text' as const),
          files: fileName ? [{ name: fileName }] : [],
          timestamp: log.timestamp || idx,
        };
      })
      .sort((a, b) => a.timestamp - b.timestamp); // Chronological: oldest to newest
  }, [logs, selectedIp, activeChatUser.name]);

  // Scroll to bottom on message load
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages.length, selectedIp]);

  const handleSendMessage = async () => {
    if ((!inputValue.trim() && !attachedFile) || !selectedIp) return;
    setIsSending(true);
    try {
      const res = await fetch('/api/ipmsg/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ip: selectedIp,
          message: inputValue.trim(),
          fileName: attachedFile?.name,
          fileSize: attachedFile?.size,
          peerName: activeChatUser.name,
          peerGroup: activeChatUser.group,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to send packet");
      }

      setInputValue("");
      setAttachedFile(null);
      toast.success("Message sent via IPMsg");
      fetchData(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to send message over LAN");
    } finally {
      setIsSending(false);
    }
  };

  const copyIpAddress = () => {
    if (!activeChatUser.ip) return;
    navigator.clipboard.writeText(activeChatUser.ip);
    setCopiedIp(true);
    toast.success("IP copied to clipboard");
    setTimeout(() => setCopiedIp(false), 2000);
  };

  const onlineCount = enrichedPeers.filter((p) => p.status === "online").length;
  const historyCount = enrichedPeers.filter((p) => p.hasHistory).length;

  if (isLoading) {
    return (
      <div className="h-[760px] flex flex-col items-center justify-center bg-card border rounded-3xl gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary opacity-60" />
        <span className="text-xs font-semibold text-muted-foreground">Connecting to IP Messenger...</span>
      </div>
    );
  }

  return (
    <div className="flex h-[80vh] sm:h-[780px] border border-border shadow-xl rounded-3xl overflow-hidden bg-card transition-all duration-300">
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        onChange={(e) => setAttachedFile(e.target.files?.[0] || null)}
      />

      {/* Sidebar: Peers and Recent Chats */}
      <div className="w-[320px] sm:w-[360px] border-r border-border/60 flex flex-col bg-muted/20">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-border/50 bg-background space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-500 animate-pulse" />
              <h2 className="text-base sm:text-lg font-bold tracking-tight">LAN Messenger</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="text-[10px] font-semibold border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                Port 2425
              </Badge>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-full hover:bg-muted"
                onClick={() => fetchData(true)}
                title="Refresh peers and messages"
              >
                <RefreshCw className={cn("h-3.5 w-3.5 text-muted-foreground", isRefreshing && "animate-spin")} />
              </Button>
            </div>
          </div>

          {/* View Switcher: Recent Chats vs All Peers */}
          <div className="flex p-1 bg-muted rounded-xl gap-1">
            <button
              onClick={() => setActiveView('chats')}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all",
                activeView === 'chats'
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Chats</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-muted-foreground/10 text-muted-foreground font-semibold">
                {historyCount}
              </span>
            </button>
            <button
              onClick={() => setActiveView('peers')}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all",
                activeView === 'peers'
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Peers</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold">
                {onlineCount}
              </span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder={activeView === 'chats' ? "Search conversations..." : "Search peers by name or IP..."}
              className="pl-9 h-9 text-xs rounded-xl bg-muted/40 border-none focus-visible:ring-1 focus-visible:ring-primary"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Peers / Chats List */}
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {filteredPeers.length > 0 ? (
              filteredPeers.map((peer) => {
                const isSelected = selectedIp === peer.ip;
                const isOnline = peer.status === "online";
                return (
                  <button
                    key={peer.ip}
                    onClick={() => setSelectedIp(peer.ip)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-2xl text-left transition-all",
                      isSelected
                        ? "bg-muted shadow-sm"
                        : "hover:bg-muted/40"
                    )}
                  >
                    {/* Avatar with Status Indicator */}
                    <div className="relative">
                      <Avatar className="h-10 w-10 border border-border/40">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold uppercase">
                          {peer.name?.[0] || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <span
                        className={cn(
                          "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background",
                          isOnline ? "bg-emerald-500" : "bg-muted-foreground/40"
                        )}
                        title={isOnline ? "Online" : "Offline"}
                      />
                    </div>

                    {/* Contact Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="font-semibold text-xs truncate text-foreground">
                          {peer.name}
                        </span>
                        {peer.lastMessageTime && (
                          <span className="text-[9px] text-muted-foreground shrink-0 font-medium">
                            {peer.lastMessageTime.split(' ')[0]}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate">
                        <span className="font-mono text-[10px] opacity-75">{peer.ip}</span>
                        {peer.group && (
                          <>
                            <span className="opacity-40">•</span>
                            <span className="truncate">{peer.group}</span>
                          </>
                        )}
                      </div>
                      {peer.lastMessage && activeView === 'chats' && (
                        <p className="text-[11px] text-muted-foreground/80 truncate mt-0.5">
                          {peer.lastMessage}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="p-8 text-center text-muted-foreground space-y-2">
                <Users className="h-8 w-8 mx-auto opacity-30" />
                <p className="text-xs font-semibold">No contacts found</p>
                <p className="text-[11px] text-muted-foreground/70">
                  {activeView === 'chats'
                    ? "Switch to the 'Peers' tab to start a conversation."
                    : "No matching network peers on subnet."}
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Conversation View */}
      <div className="flex-1 flex flex-col bg-background relative">
        {selectedIp ? (
          <>
            {/* Conversation Header */}
            <div className="h-16 border-b border-border/50 px-5 flex items-center justify-between bg-card/60 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar className="h-10 w-10 border border-border/40">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold uppercase">
                      {activeChatUser.name?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className={cn(
                      "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background",
                      activeChatUser.status === "online" ? "bg-emerald-500" : "bg-muted-foreground/40"
                    )}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold tracking-tight text-foreground">
                      {activeChatUser.name}
                    </h3>
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4 font-semibold">
                      {activeChatUser.group || "LAN"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <span className="font-mono text-[11px]">{activeChatUser.ip}</span>
                    <button
                      onClick={copyIpAddress}
                      className="hover:text-foreground transition-colors p-0.5 rounded"
                      title="Copy IP address"
                    >
                      {copiedIp ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    </button>
                    <span className="opacity-40">•</span>
                    <span className="text-[11px] flex items-center gap-1 font-medium">
                      {activeChatUser.status === "online" ? (
                        <>
                          <Wifi className="h-3 w-3 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">Online on LAN</span>
                        </>
                      ) : (
                        <>
                          <WifiOff className="h-3 w-3 text-muted-foreground/60" />
                          <span>Offline</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Messages Stream */}
            <ScrollArea className="flex-1 p-5 sm:p-6" ref={scrollRef}>
              <div className="space-y-4 max-w-3xl mx-auto">
                {currentMessages.length > 0 ? (
                  currentMessages.map((msg, idx) => {
                    const isSelf = msg.isSelf;
                    return (
                      <div
                        key={msg.id || idx}
                        className={cn("flex flex-col gap-1", isSelf ? "items-end" : "items-start")}
                      >
                        <div className="flex items-center gap-2 px-1 text-[10px] text-muted-foreground font-semibold">
                          <span>{msg.sender}</span>
                          <span>•</span>
                          <span>{msg.time}</span>
                        </div>

                        {/* Message Bubble */}
                        <div
                          className={cn(
                            "rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed max-w-[85%] shadow-sm transition-all",
                            isSelf
                              ? "bg-primary text-primary-foreground rounded-tr-none"
                              : "bg-muted text-foreground border border-border/50 rounded-tl-none"
                          )}
                        >
                          {msg.content && (
                            <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                          )}

                          {/* File Attachment Card */}
                          {msg.type === 'file' && msg.files && msg.files.length > 0 && (
                            <div className={cn("space-y-1.5", msg.content ? "mt-2 pt-2 border-t border-white/10" : "")}>
                              {msg.files.map((f, fIdx) => (
                                <div
                                  key={fIdx}
                                  className={cn(
                                    "flex items-center gap-2.5 p-2 rounded-xl text-xs",
                                    isSelf ? "bg-black/15 text-white" : "bg-background/80 text-foreground border"
                                  )}
                                >
                                  <FileText className="h-4 w-4 shrink-0 opacity-80" />
                                  <span className="font-semibold truncate flex-1">{f.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="h-[340px] flex flex-col items-center justify-center text-center p-8 space-y-3 opacity-60">
                    <MessageSquare className="h-10 w-10 text-muted-foreground/60" />
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        No Message History
                      </h4>
                      <p className="text-xs text-muted-foreground max-w-xs mt-1">
                        Send a message below to reach {activeChatUser.name} over your local network using IP Messenger.
                      </p>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} className="h-1" />
              </div>
            </ScrollArea>

            {/* Message Composer */}
            <div className="p-4 border-t border-border/50 bg-card/60 backdrop-blur-md">
              {attachedFile && (
                <div className="flex items-center gap-2 mb-2 bg-primary/10 border border-primary/20 rounded-xl px-3 py-1.5 max-w-fit ml-auto">
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  <span className="text-xs font-medium text-foreground truncate max-w-[200px]">
                    {attachedFile.name}
                  </span>
                  <button
                    onClick={() => setAttachedFile(null)}
                    className="hover:bg-primary/20 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}

              <div className="flex gap-2 max-w-3xl mx-auto items-center">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-full hover:bg-muted shrink-0 text-muted-foreground hover:text-foreground"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach file"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>

                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                  placeholder={`Message ${activeChatUser.name}...`}
                  className="h-10 px-4 rounded-xl bg-muted/40 border-none text-xs sm:text-sm focus-visible:ring-1 focus-visible:ring-primary flex-1"
                />

                <Button
                  size="icon"
                  className="h-10 w-10 rounded-full shadow shrink-0 bg-primary text-primary-foreground hover:opacity-90"
                  disabled={isSending || (!inputValue.trim() && !attachedFile)}
                  onClick={handleSendMessage}
                  title="Send message (Enter)"
                >
                  {isSending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-10 text-center">
            <Radio className="h-12 w-12 mb-3 opacity-20" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">Select a Peer</h3>
            <p className="text-xs text-muted-foreground max-w-xs mt-1">
              Choose a contact or LAN peer from the sidebar to view message history or start chatting.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}