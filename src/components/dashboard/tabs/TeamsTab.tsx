import { useState, useEffect, useRef, useMemo } from "react";
import { Team, Chat, ChatMessage, GraphUser } from "@/types/user";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import {
  Plus,
  Search,
  Video,
  Phone,
  MoreHorizontal,
  Paperclip,
  Smile,
  Mic,
  Send,
  Loader2,
  MessageSquare,
  User as UserIcon,
  Check,
  CheckCheck,
  FolderOpen,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Settings2,
  Reply,
  Layout,
  Palette,
  X,
  ArrowDown,
  ImageOff,
  FileSpreadsheet,
  FileImage,
  ExternalLink,
  CornerUpRight,
  FileArchive
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { fetchChatMessages, downloadFile, fetchGraphImage, fetchGraphChatsPage, scanChatHistory, fetchHostedContent } from "@/services/microsoft-graph";
import { fetchDeletedUserChatMessagesPage } from "@/services/deleted-user-teams";
import { toast } from "sonner";

interface Props {
  teams: Team[];
  chats: Chat[];
  user: GraphUser;
  nextLink?: string;
  onLoadMore?: (newChats: Chat[], newNextLink?: string) => void;
  readOnly?: boolean;
  useDeletedUserObjectId?: boolean;
  initialChatId?: string;
  highlightMessageId?: string;
}

const HostedImage = ({ chatId, messageId, contentId, name }: { chatId: string; messageId: string; contentId: string; name?: string }) => {
  const [src, setSrc] = useState<string>("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchHostedContent(chatId, messageId, contentId)
      .then(url => {
        if (url) setSrc(url);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [chatId, messageId, contentId]);

  if (failed) {
    return (
      <div className="flex items-center gap-2 p-2 rounded-xl bg-black/10 text-xs opacity-60">
        <ImageOff className="h-4 w-4" />
        <span>Image preview unavailable</span>
      </div>
    );
  }

  if (!src) return <div className="h-32 w-48 animate-pulse bg-black/10 rounded-xl flex items-center justify-center"><Loader2 className="h-4 w-4 animate-spin opacity-30" /></div>;

  return (
    <div className="relative group max-w-sm rounded-xl overflow-hidden shadow-sm border border-white/10 my-1">
      <img
        src={src}
        className="max-h-72 w-auto object-contain rounded-xl cursor-pointer hover:opacity-95 transition-opacity"
        alt={name || "Inline Image"}
        onClick={() => window.open(src, "_blank")}
      />
      <div className="absolute right-2 bottom-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <a
          href={src}
          download={name || "image.png"}
          className="h-7 w-7 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center shadow"
          onClick={(e) => e.stopPropagation()}
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
};

const AttachmentImage = ({ url, name }: { url: string; name?: string }) => {
  const [src, setSrc] = useState<string>("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchGraphImage(url)
      .then(url => {
        if (url) setSrc(url);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [url]);

  if (failed) {
    return (
      <div className="flex items-center gap-2 p-2 rounded-xl bg-black/10 text-xs opacity-60">
        <ImageOff className="h-4 w-4" />
        <span>Attachment preview unavailable</span>
      </div>
    );
  }

  if (!src) return <div className="h-32 w-48 animate-pulse bg-black/10 rounded-xl flex items-center justify-center"><Loader2 className="h-4 w-4 animate-spin opacity-30" /></div>;

  return (
    <div className="relative group max-w-sm rounded-xl overflow-hidden shadow-sm border border-white/10 my-1">
      <img
        src={src}
        className="max-h-72 w-auto object-contain rounded-xl cursor-pointer hover:opacity-95 transition-opacity"
        alt={name || "Attachment"}
        onClick={() => window.open(src, "_blank")}
      />
      <div className="absolute right-2 bottom-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <a
          href={src}
          download={name || "attachment.png"}
          className="h-7 w-7 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center shadow"
          onClick={(e) => e.stopPropagation()}
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
};

const TeamsTab = ({ chats, user, nextLink, onLoadMore, readOnly = false, useDeletedUserObjectId = false, initialChatId, highlightMessageId }: Props) => {
  const [selectedChat, setSelectedChat] = useState<Chat | null>(
    chats.find((chat) => chat.id === initialChatId) || chats[0] || null,
  );
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [nextLinkState, setNextLinkState] = useState<string | undefined>(undefined);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [chatFilter, setChatFilter] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [showChatOnMobile, setShowChatOnMobile] = useState(false);

  // Track bottom visibility
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsAtBottom(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    if (messagesEndRef.current) {
      observer.observe(messagesEndRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Search Logic
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<ChatMessage[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchAllChats, setSearchAllChats] = useState(false);
  const [isSearchSheetOpen, setIsSearchSheetOpen] = useState(false);

  useEffect(() => {
    const nextChat =
      chats.find((chat) => chat.id === initialChatId) || chats[0] || null;
    setSelectedChat(nextChat);
  }, [chats, initialChatId]);

  useEffect(() => {
    if (!highlightMessageId || activeMessages.length === 0) return;
    const timer = window.setTimeout(() => jumpToMessage(highlightMessageId), 300);
    return () => window.clearTimeout(timer);
  }, [highlightMessageId, activeMessages]);

  // Search Implementation
  const handleSearch = async () => {
    if (!searchQuery.trim() || !selectedChat) return;
    setIsSearching(true);
    try {
      if (readOnly || useDeletedUserObjectId) {
        const lowercaseQuery = searchQuery.toLowerCase();
        const results = activeMessages.filter(
          (msg) =>
            msg.content.toLowerCase().includes(lowercaseQuery) ||
            msg.senderName.toLowerCase().includes(lowercaseQuery),
        );
        setSearchResults(results);
        if (results.length === 0) toast.info("No messages found");
      } else {
        const results = await scanChatHistory(user.mail, selectedChat.id, searchQuery);
        setSearchResults(results);
        if (results.length === 0) toast.info("No messages found");
      }
    } catch (e) {
      toast.error("Search failed");
    } finally {
      setIsSearching(false);
    }
  };

  const loadMessagesForChat = async (chat: Chat, link?: string, prepend = false) => {
    if (useDeletedUserObjectId) {
      if (link) {
        const { messages, nextLink: newNextLink } = await fetchDeletedUserChatMessagesPage({
          deletedUserId: user.id,
          chatId: chat.id,
          nextLink: link,
        });
        return {
          messages: prepend ? messages : [...messages].reverse(),
          nextLink: newNextLink,
        };
      }

      if (chat.messages?.length) {
        return {
          messages: [...chat.messages],
          nextLink: undefined as string | undefined,
        };
      }

      const { messages, nextLink: newNextLink } = await fetchDeletedUserChatMessagesPage({
        deletedUserId: user.id,
        chatId: chat.id,
      });

      return {
        messages: [...messages].reverse(),
        nextLink: newNextLink,
      };
    }

    const { messages, nextLink: newNextLink } = await fetchChatMessages(
      user.mail,
      chat.id,
      link,
    );

    return {
      messages: prepend ? messages : [...messages].reverse(),
      nextLink: newNextLink,
    };
  };

  const jumpToMessage = (msgId: string) => {
    const element = document.getElementById(`msg-${msgId}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.classList.add("ring-2", "ring-primary", "ring-offset-2");
      setTimeout(() => element.classList.remove("ring-2", "ring-primary", "ring-offset-2"), 2000);
    }
  };

  useEffect(() => {
    if (selectedChat) {
      setShowChatOnMobile(true);
      const loadInitialMessages = async () => {
        setIsInitialLoading(true);
        setActiveMessages([]);
        try {
          const { messages, nextLink: newNextLink } = await loadMessagesForChat(selectedChat);
          setActiveMessages(messages);
          setNextLinkState(newNextLink);
          setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "auto" }), 100);
        } catch (e) {
          toast.error("Failed to load chat messages");
        } finally {
          setIsInitialLoading(false);
        }
      };
      loadInitialMessages();
    }
  }, [selectedChat, user.id, user.mail, useDeletedUserObjectId]);

  // Load more (Infinite Scroll)
  const handleLoadMore = async () => {
    if (!selectedChat || !nextLinkState || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const firstMsgId = activeMessages[0]?.id;
      const { messages, nextLink: newNextLink } = await loadMessagesForChat(
        selectedChat,
        nextLinkState,
        true,
      );

      setActiveMessages((prev) => [...messages, ...prev]);
      setNextLinkState(newNextLink);

      // Preserve scroll position by jumping back to the previously top message
      if (firstMsgId) {
        setTimeout(() => {
          const element = document.getElementById(`msg-${firstMsgId}`);
          if (element) {
            element.scrollIntoView({ behavior: "auto", block: "start" });
          }
        }, 0);
      }
    } catch (e) {
      toast.error("Failed to load history");
    } finally {
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && nextLinkState && !isLoadingMore && !isInitialLoading) handleLoadMore();
    }, { threshold: 0.1 });
    if (topSentinelRef.current) observer.observe(topSentinelRef.current);
    return () => observer.disconnect();
  }, [nextLinkState, isLoadingMore, isInitialLoading]);

  // Auto-scroll
  useEffect(() => {
    if (activeMessages.length > 0) {
      const last = activeMessages[activeMessages.length - 1];
      const isSelf = last?.senderName === user.displayName || last?.senderName === "Compass Admin";
      if (isAtBottom || isSelf) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeMessages, user.displayName]);

  const filteredChats = chats.filter((c) => c.memberName.toLowerCase().includes(chatFilter.toLowerCase()));
  const getInitials = (name: string) => name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);
  const doodlePattern = `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 35c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM16 32c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zm29 42c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zm52-10c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM88 62c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM26 73c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zm5-31c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z' fill='currentColor' fill-opacity='0.05' fill-rule='evenodd'/%3E%3C/svg%3E")`;

  return (
    <Card
      className={`border-border shadow-2xl overflow-hidden h-[85vh] sm:h-[800px] rounded-3xl transition-all duration-500`}
    >
      <ResizablePanelGroup direction="horizontal" className="h-full">
        {/* Left Pane: Chat List */}
        <ResizablePanel
          defaultSize={30}
          minSize={25}
          maxSize={40}
          className={`bg-card ${showChatOnMobile ? "hidden sm:block" : "block"}`}
        >
          <div className="flex flex-col h-full border-r border-border/50">
            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Teams</h2>
                {readOnly && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-500/10 px-2 py-1 rounded-full">
                    Read-only
                  </span>
                )}
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search chats" value={chatFilter} onChange={(e) => setChatFilter(e.target.value)} className="pl-9 bg-muted/40 border-none rounded-2xl h-10 sm:h-auto" />
              </div>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {filteredChats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => {
                      setSelectedChat(chat);
                      setShowChatOnMobile(true);
                    }}
                    className={`w-full flex items-start gap-3 sm:gap-4 rounded-2xl p-3 sm:p-4 text-left transition-all hover:bg-muted/40 ${selectedChat?.id === chat.id ? "bg-muted shadow-sm" : ""}`}
                  >
                    <Avatar className="h-10 w-10 sm:h-12 sm:w-12 border border-border/50"><AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">{getInitials(chat.memberName)}</AvatarFallback></Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm truncate">{chat.memberName}</div>
                      <p className="text-xs text-muted-foreground truncate">{chat.lastMessagePreview?.replace(/&nbsp;/gi, " ")}</p>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle className="hidden sm:flex" />

        <ResizablePanel
          defaultSize={70}
          className={`relative overflow-hidden bg-background ${!showChatOnMobile ? "hidden sm:block" : "block"}`}
        >
          {selectedChat ? (
            <div className="flex flex-col h-full relative z-10">

              {/* Chat Header */}
              <div className="flex items-center justify-between p-3 sm:p-4 border-b z-20 backdrop-blur-md bg-card/70">
                <div className="flex items-center gap-2 sm:gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="sm:hidden -ml-2"
                    onClick={() => setShowChatOnMobile(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                  <Avatar className="h-8 w-8 sm:h-10 sm:w-10 border border-border/20 shadow-lg"><AvatarFallback className="font-bold text-[10px] sm:text-xs">{getInitials(selectedChat.memberName)}</AvatarFallback></Avatar>
                  <div>
                    <div className="font-bold text-xs sm:text-sm truncate max-w-[120px] sm:max-w-none">{selectedChat.memberName}</div>
                    <div className="text-[10px] text-emerald-500 font-medium">{readOnly ? "Recovered" : "Online"}</div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 sm:gap-1">
                  <Sheet open={isSearchSheetOpen} onOpenChange={setIsSearchSheetOpen}>
                    <SheetTrigger asChild><Button variant="ghost" size="icon" className="rounded-full h-8 w-8 sm:h-10 sm:w-10"><Search className="h-4 w-4 sm:h-5 sm:w-5" /></Button></SheetTrigger>
                    <SheetContent side="right" className="w-full sm:w-[350px]">
                      <SheetHeader>
                        <SheetTitle>Search in Chat</SheetTitle>
                        <SheetDescription>Search through your message history.</SheetDescription>
                      </SheetHeader>
                      <div className="mt-6 space-y-4">
                        <div className="flex gap-2"><Input placeholder="Search messages..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()} className="h-10" /><Button size="icon" onClick={handleSearch} disabled={isSearching} className="h-10 w-10 shrink-0">{isSearching ? <Loader2 className="animate-spin h-4 w-4" /> : <Search className="h-4 w-4" />}</Button></div>
                        <ScrollArea className="h-[calc(100vh-180px)] sm:h-[600px]"><div className="space-y-3">{searchResults.map(msg => (<button key={msg.id} onClick={() => { jumpToMessage(msg.id); setIsSearchSheetOpen(false); }} className="w-full text-left p-3 rounded-xl hover:bg-muted transition-colors border border-border/50"><div className="text-[10px] font-bold mb-1">{msg.senderName} • {format(new Date(msg.createdDateTime), "MMM d")}</div><div className="text-xs line-clamp-2">{msg.content}</div></button>))}</div></ScrollArea>
                      </div>
                    </SheetContent>
                  </Sheet>
                </div>
              </div>

              {/* Messages Body */}
              <ScrollArea className="flex-1 z-10">
                <div ref={scrollContainerRef} className="p-4 sm:p-8 space-y-4">
                  <div ref={topSentinelRef} className="h-1" />
                  {isInitialLoading && <div className="flex justify-center p-10"><Loader2 className="animate-spin text-primary opacity-50" /></div>}
                  {activeMessages.length === 0 && !isInitialLoading && selectedChat?.lastMessagePreview === "Restricted Access" && (
                    <div className="flex flex-col items-center justify-center p-10 sm:p-20 opacity-50 text-center">
                      <Settings2 className="h-10 w-10 sm:h-12 sm:w-12 mb-4 animate-pulse" />
                      <h3 className="text-lg sm:text-xl font-bold">Restricted Access</h3>
                      <p className="max-w-xs text-xs sm:text-sm mt-2">This conversation requires "Protected API" access permissions.</p>
                    </div>
                  )}
                  {activeMessages.map((msg, idx) => {
                    const isSelf = msg.senderName === user.displayName || msg.senderName === "Compass Admin";
                    const showDate = idx === 0 || format(new Date(msg.createdDateTime), "yyyy-MM-dd") !== format(new Date(activeMessages[idx - 1].createdDateTime), "yyyy-MM-dd");
                    const msgKey = `msg-${msg.id}-${idx}`;
                    return (
                      <div key={msgKey} id={`msg-${msg.id}`} className="flex flex-col">
                        {showDate && <div className="flex justify-center my-4 sm:my-6"><span className="px-3 py-1 sm:px-4 sm:py-1.5 backdrop-blur-md bg-black/10 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">{format(new Date(msg.createdDateTime), "MMMM d, yyyy")}</span></div>}
                        <div className={`flex ${isSelf ? "justify-end" : "justify-start"}`}>
                          <div className={`flex flex-col ${isSelf ? "items-end" : "items-start"} max-w-[85%] sm:max-w-[80%]`}>
                            {!isSelf && (idx === 0 || activeMessages[idx - 1].senderName !== msg.senderName) && (
                              <span className="text-[10px] sm:text-[11px] font-extrabold mb-1 ml-1 uppercase tracking-wider text-primary">
                                {msg.senderName}
                              </span>
                            )}
                            <div
                              className={`rounded-2xl px-3 py-2 sm:px-4 sm:py-3 shadow-lg transition-all duration-300 overflow-hidden break-words ${isSelf ? "rounded-tr-none bg-primary text-primary-foreground" : "rounded-tl-none bg-muted text-foreground"}`}
                              style={{
                                maxWidth: "100%",
                                wordBreak: "break-word"
                              }}
                            >
                              {/* Quoted Reply / Forwarded Message Card */}
                              {msg.replyTo && (
                                msg.replyTo.isForwarded ? (
                                  <div
                                    className={`flex items-start gap-2 p-2 sm:p-2.5 mb-2 rounded-xl text-left border-l-4 select-none ${isSelf
                                        ? "bg-black/25 border-white/80 text-white"
                                        : "bg-background/90 border-amber-500 text-foreground shadow-sm"
                                      }`}
                                  >
                                    <CornerUpRight className="h-3.5 w-3.5 mt-0.5 shrink-0 opacity-80 text-amber-500 dark:text-amber-400" />
                                    <div className="flex-1 min-w-0">
                                      <div className={`text-[10px] sm:text-[11px] font-bold truncate ${isSelf ? "text-white" : "text-amber-600 dark:text-amber-400"}`}>
                                        Forwarded • {msg.replyTo.senderName || "Forwarded Message"}
                                      </div>
                                      <div className="line-clamp-2 text-[10px] sm:text-[11px] opacity-80 font-normal leading-relaxed">
                                        {msg.replyTo.contentPreview?.replace(/&nbsp;/gi, " ") || "Forwarded message"}
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => msg.replyTo?.messageId && jumpToMessage(msg.replyTo.messageId)}
                                    className={`flex items-start gap-2 p-2 sm:p-2.5 mb-2 rounded-xl text-left border-l-4 cursor-pointer transition-all duration-200 select-none group ${isSelf
                                      ? "bg-black/25 hover:bg-black/35 border-white text-white"
                                      : "bg-background/90 hover:bg-background border-primary text-foreground shadow-sm"
                                      }`}
                                  >
                                    <Reply className="h-3.5 w-3.5 mt-0.5 shrink-0 opacity-70 group-hover:scale-110 transition-transform" />
                                    <div className="flex-1 min-w-0">
                                      <div className={`text-[10px] sm:text-[11px] font-bold truncate ${isSelf ? "text-white" : "text-primary"}`}>
                                        {msg.replyTo.senderName || "Reply"}
                                      </div>
                                      <div className="line-clamp-2 text-[10px] sm:text-[11px] opacity-80 font-normal leading-relaxed">
                                        {msg.replyTo.contentPreview?.replace(/&nbsp;/gi, " ") || "Original message"}
                                      </div>
                                    </div>
                                  </div>
                                )
                              )}

                              {msg.content && (
                                <p className="text-xs sm:text-sm font-medium whitespace-pre-wrap break-words leading-relaxed">
                                  {msg.content.replace(/&nbsp;/gi, " ")}
                                </p>
                              )}

                              {msg.attachments && msg.attachments.length > 0 && (
                                <div className="mt-2 sm:mt-3 space-y-2 sm:space-y-3 border-t border-white/10 pt-2 sm:pt-3">
                                  {msg.attachments.map((at, atIdx) => {
                                    const ext = (at.extension || at.name?.split('.').pop() || "FILE").toUpperCase();
                                    const isPdf = ext === "PDF" || at.name?.match(/\.pdf$/i);
                                    const isSpreadsheet = ["XLSX", "XLS", "CSV"].includes(ext) || at.name?.match(/\.(xlsx|xls|csv)$/i);
                                    const isDoc = ["DOCX", "DOC"].includes(ext) || at.name?.match(/\.(docx|doc)$/i);
                                    const isImage = ["PNG", "JPG", "JPEG", "GIF", "WEBP", "BMP", "SVG"].includes(ext) || at.contentType?.startsWith('image/') || at.name?.match(/\.(jpg|jpeg|png|gif|webp)$/i);
                                    const isArchive = ["ZIP", "RAR", "7Z", "TAR", "GZ"].includes(ext);
                                    const hasDownload = Boolean(at.contentUrl);
                                    const isWebLink = at.contentUrl?.startsWith("http");

                                    return (
                                      <div key={`${at.id}-${atIdx}`} className="flex flex-col gap-2">
                                        {(at as any).isHosted && (at as any).hostedInfo ? (
                                          <HostedImage
                                            chatId={(at as any).hostedInfo.chatId}
                                            messageId={(at as any).hostedInfo.messageId}
                                            contentId={(at as any).hostedInfo.contentId}
                                            name={at.name}
                                          />
                                        ) : isImage && at.contentUrl ? (
                                          <AttachmentImage url={at.contentUrl} name={at.name} />
                                        ) : (
                                          <div className={`flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl border transition-all duration-200 group ${isSelf
                                              ? "bg-black/20 hover:bg-black/30 border-white/20 text-white"
                                              : "bg-background/95 hover:bg-background border-border/80 text-foreground shadow-sm"
                                            }`}>
                                            {/* Type Badge / Icon */}
                                            <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${isPdf
                                                ? "bg-red-500/15 text-red-500 border border-red-500/20"
                                                : isSpreadsheet
                                                  ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/20"
                                                  : isDoc
                                                    ? "bg-blue-500/15 text-blue-500 border border-blue-500/20"
                                                    : isArchive
                                                      ? "bg-amber-500/15 text-amber-500 border border-amber-500/20"
                                                      : "bg-primary/10 text-primary border border-primary/20"
                                              }`}>
                                              {isPdf ? (
                                                <FileText className="h-4 w-4" />
                                              ) : isSpreadsheet ? (
                                                <FileSpreadsheet className="h-4 w-4" />
                                              ) : isArchive ? (
                                                <FileArchive className="h-4 w-4" />
                                              ) : (
                                                <FileText className="h-4 w-4 opacity-75" />
                                              )}
                                            </div>

                                            {/* Attachment Info */}
                                            <div className="flex-1 min-w-0 pr-1">
                                              <div className="text-xs font-semibold truncate leading-tight" title={at.name || "Attachment"}>
                                                {at.name || "Attachment"}
                                              </div>
                                              <div className="flex items-center gap-1.5 mt-0.5">
                                                <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md ${isPdf ? "bg-red-500/20 text-red-400" :
                                                    isSpreadsheet ? "bg-emerald-500/20 text-emerald-400" :
                                                      isDoc ? "bg-blue-500/20 text-blue-400" :
                                                        "bg-black/15 dark:bg-white/15 opacity-80"
                                                  }`}>
                                                  {ext}
                                                </span>
                                                {at.contentType && !at.contentType.includes("reference") && !at.contentType.includes("octet-stream") && (
                                                  <span className="text-[9px] opacity-60 truncate">
                                                    {at.contentType.split('/')[1]?.toUpperCase()}
                                                  </span>
                                                )}
                                              </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex items-center gap-1 shrink-0">
                                              {hasDownload && (
                                                <Button
                                                  variant="ghost"
                                                  size="icon"
                                                  className={`h-8 w-8 rounded-full transition-all ${isSelf
                                                      ? "hover:bg-white/20 text-white"
                                                      : "hover:bg-muted text-foreground"
                                                    }`}
                                                  title={`Download ${at.name || "file"}`}
                                                  onClick={() => at.contentUrl && downloadFile(at.contentUrl, at.name || `file.${ext.toLowerCase()}`)}
                                                >
                                                  <ArrowDown className="h-4 w-4" />
                                                </Button>
                                              )}
                                              {isWebLink && at.contentUrl && (
                                                <Button
                                                  variant="ghost"
                                                  size="icon"
                                                  className={`h-8 w-8 rounded-full transition-all ${isSelf
                                                      ? "hover:bg-white/20 text-white"
                                                      : "hover:bg-muted text-foreground"
                                                    }`}
                                                  title="Open link in browser"
                                                  onClick={() => window.open(at.contentUrl, "_blank")}
                                                >
                                                  <ExternalLink className="h-3.5 w-3.5" />
                                                </Button>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              <div className="flex justify-end items-center gap-1 mt-1 opacity-70">
                                <span className="text-[8px] sm:text-[9px] font-bold uppercase">{format(new Date(msg.createdDateTime), "h:mm a")}</span>
                                {isSelf && <CheckCheck className="h-3 w-3" />}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} className="h-1" />
                </div>
              </ScrollArea>

              {/* Input Footer */}
              {!readOnly ? (
                <div className="p-3 sm:p-4 z-20 backdrop-blur-md border-t bg-card/70 flex items-center gap-2 sm:gap-3">
                  <div className="flex-1 relative">
                    <Input placeholder="Type a message..." className="h-10 sm:h-11 rounded-xl border-none pl-4 pr-10 text-sm focus-visible:ring-1 focus-visible:ring-primary bg-muted text-foreground" />
                  </div>
                  <Button size="icon" className="h-10 w-10 sm:h-11 sm:w-11 rounded-full shadow-lg shrink-0 bg-primary">
                    <Mic className="h-5 w-5 sm:h-6 sm:w-6" />
                  </Button>
                </div>
              ) : (
                <div className="p-3 sm:p-4 z-20 backdrop-blur-md border-t bg-card/70 text-center text-xs text-muted-foreground">
                  Recovered chat history — read only. Nothing is sent or changed in Microsoft Teams.
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-10 sm:p-20 text-center">
              <MessageSquare className="h-12 w-12 sm:h-16 sm:w-16 opacity-10 mb-4" />
              <h2 className="text-xl sm:text-3xl font-black">Teams Chat</h2>
              <p className="max-w-xs text-xs sm:text-sm">Select a conversation to begin your secure session.</p>
            </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </Card>
  );
};

export default TeamsTab;
