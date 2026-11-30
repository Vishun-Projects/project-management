import { useState, useEffect, useMemo, useRef } from "react";
import { Email, EmailAttachment, EmailRecipient } from "@/types/user";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useTheme } from "next-themes";
import {
  Search,
  Paperclip,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Archive,
  Trash2,
  Clock,
  Reply,
  ReplyAll,
  Forward,
  MoreVertical,
  Mail as MailIcon,
  ArchiveX,
  CheckCircle2,
  Check,
  PanelLeftClose,
  PanelLeftOpen,
  Smile,
  Sun,
  Trash,
  X,
  Maximize2,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  LayoutGrid,
  MoreHorizontal,
  FileText,
  FileImage,
  FileSpreadsheet,
  MessageSquare,
  RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";
import {
  fetchGraphMessagesPage,
  fetchEmailAttachments,
  fetchConversationAttachments,
  fetchConversationThread,
  downloadAttachment,
  downloadFile,
  searchGraphMessages,
  fetchUserProfilePhoto,
  fetchEmailBody
} from "@/services/microsoft-graph";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  emails: Email[];
  totalEmails: number;
  nextLink?: string;
  onLoadMore?: (newEmails: Email[], newNextLink?: string) => void;
  userEmail: string;
}

// Add global type for the cross-frame download handler
declare global {
  interface Window {
    handleMailDownload: (url: string, name: string) => void;
  }
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

const MailTab = ({ emails, totalEmails, nextLink, onLoadMore, userEmail }: Props) => {
  const [filter, setFilter] = useState("");
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [activeTab, setActiveTab] = useState("all");
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(emails[0] || null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [loadingBody, setLoadingBody] = useState(false);
  const [currentAttachments, setCurrentAttachments] = useState<EmailAttachment[]>([]);
  const [showMailOnMobile, setShowMailOnMobile] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [senderPhoto, setSenderPhoto] = useState<string | null>(null);
  const [threadMessages, setThreadMessages] = useState<Email[]>([]);
  const [bodyLoadFailed, setBodyLoadFailed] = useState(false);
  const resizablePanelRef = useRef<any>(null);

  // Deep Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Email[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchNextLink, setSearchNextLink] = useState<string | undefined>();

  useEffect(() => {
    setSelectedEmail(emails[0] || null);
  }, [userEmail]);

  useEffect(() => {
    window.handleMailDownload = (url: string, name: string) => {
      downloadFile(url, name);
    };
    return () => {
      delete (window as any).handleMailDownload;
    };
  }, []);

  useEffect(() => {
    if (emails.length > 0) {
      // If the current selected email is not in the new emails list (e.g. after a search),
      // or if we don't have a selected email, pick the first one.
      const isCurrentInNewList = selectedEmail && emails.some(e => e.id === selectedEmail.id);
      if (!isCurrentInNewList) {
        setSelectedEmail(emails[0]);
      }
    } else {
      setSelectedEmail(null);
    }
  }, [emails]);

  useEffect(() => {
    if (selectedEmail) {
      // Find all locally available messages in this thread
      if (selectedEmail.conversationId) {
        const localMatches = emails.filter(
          (e) => e.conversationId === selectedEmail.conversationId
        );
        if (localMatches.length > 0) {
          const sorted = [...localMatches].sort(
            (a, b) => new Date(a.receivedDateTime).getTime() - new Date(b.receivedDateTime).getTime()
          );
          setThreadMessages(sorted);
        } else {
          setThreadMessages([selectedEmail]);
        }
      } else {
        setThreadMessages([selectedEmail]);
      }

      const loadData = async () => {
        if (!selectedEmail.id) return;
        setLoadingAttachments(true);
        setSenderPhoto(null);
        setBodyLoadFailed(false);

        const needsBody = !selectedEmail.body?.content;
        if (needsBody) setLoadingBody(true);

        try {
          const [atts, photo, bodyData, remoteThread] = await Promise.all([
            fetchConversationAttachments(userEmail, selectedEmail.id, selectedEmail.conversationId).catch(() => []),
            selectedEmail.from?.emailAddress?.address
              ? fetchUserProfilePhoto(selectedEmail.from.emailAddress.address).catch(() => null)
              : Promise.resolve(null),
            needsBody
              ? fetchEmailBody(userEmail, selectedEmail.id).catch(() => null)
              : Promise.resolve(selectedEmail.body || null),
            selectedEmail.conversationId
              ? fetchConversationThread(userEmail, selectedEmail.conversationId).catch(() => [])
              : Promise.resolve([])
          ]);

          setCurrentAttachments(atts);
          setSenderPhoto(photo);

          if (remoteThread.length > 0) {
            setThreadMessages(remoteThread);
          }

          if (bodyData && bodyData.content) {
            setSelectedEmail(prev => (prev && prev.id === selectedEmail.id ? { ...prev, body: bodyData } : prev));
          } else if (needsBody) {
            setBodyLoadFailed(true);
          }
        } catch (error) {
          console.error("Failed to load email data:", error);
          if (needsBody) setBodyLoadFailed(true);
        } finally {
          setLoadingAttachments(false);
          setLoadingBody(false);
        }
      };
      loadData();
    } else {
      setCurrentAttachments([]);
      setSenderPhoto(null);
      setLoadingBody(false);
      setThreadMessages([]);
      setBodyLoadFailed(false);
    }
  }, [selectedEmail?.id, userEmail]);

  const retryLoadBody = async () => {
    if (!selectedEmail?.id) return;
    setLoadingBody(true);
    setBodyLoadFailed(false);
    try {
      const bodyData = await fetchEmailBody(userEmail, selectedEmail.id);
      if (bodyData && bodyData.content) {
        setSelectedEmail(prev => prev ? { ...prev, body: bodyData } : prev);
        toast.success("Full email body loaded");
      } else {
        setBodyLoadFailed(true);
        toast.warning("Upstream Exchange Online service incident EX1550543 is still active. Please try again shortly.");
      }
    } catch (e) {
      setBodyLoadFailed(true);
      toast.error("Retry failed due to Exchange Online incident");
    } finally {
      setLoadingBody(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length > 0) {
        setIsSearching(true);
        try {
          const { emails: results, nextLink: moreResults } = await searchGraphMessages(userEmail, searchQuery);
          setSearchResults(results);
          setSearchNextLink(moreResults);
          if (results.length > 0) {
            setSelectedEmail(results[0]);
          }
        } catch (error) {
          toast.error("Global search failed");
          console.error(error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults(null);
        setSearchNextLink(undefined);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [searchQuery, userEmail]);

  const processedBody = useMemo(() => {
    if (!selectedEmail?.body?.content) return "";
    let content = selectedEmail.body.content;

    currentAttachments.forEach((att) => {
      if (att.isInline && att.contentId && att.contentBytes) {
        const cleanContentId = att.contentId.replace(/[<>]/g, "");
        const dataUrl = `data:${att.contentType};base64,${att.contentBytes}`;
        const regex = new RegExp(`cid:${cleanContentId}`, "gi");
        content = content.replace(regex, dataUrl);
      }
    });

    const parser = new DOMParser();
    const doc = parser.parseFromString(content, "text/html");
    doc.querySelectorAll("iframe").forEach(el => el.remove());
    doc.querySelectorAll("a").forEach(el => {
      const href = el.getAttribute("href") || "";
      const isSharePoint = href.includes("sharepoint.com");
      const isFile = href.match(/\.(xlsx|xls|docx|doc|pdf|zip|pptx|ppt)$/i);
      if (isSharePoint || isFile) {
        el.setAttribute("data-mail-download", "true");
        el.setAttribute("data-filename", el.textContent?.trim() || "download");
      }
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    });

    return doc.body.innerHTML;
  }, [selectedEmail, currentAttachments]);

  const filtered = emails.filter((e) => {
    const matchesFilter = (e.subject || "").toLowerCase().includes(filter.toLowerCase()) ||
      (e.from?.emailAddress?.name || "").toLowerCase().includes(filter.toLowerCase());
    const matchesTab = activeTab === "all" || (activeTab === "unread" && !e.isRead);
    return matchesFilter && matchesTab;
  });

  const displayedEmails = searchResults !== null ? searchResults : filtered;
  const currentNextLink = searchResults !== null ? searchNextLink : nextLink;

  const getSnippet = (content?: string) => {
    if (!content) return "No preview available";
    return content.replace(/<[^>]*>?/gm, "").substring(0, 120).trim() + "...";
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "";
      if (isToday(d)) return format(d, "h:mm a");
      if (isYesterday(d)) return "Yesterday";
      return format(d, "MMM dd");
    } catch (e) {
      return "";
    }
  };

  const formatFullDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "";
      return format(d, "eee M/d/yyyy h:mm a");
    } catch (e) {
      return "";
    }
  };

  return (
    <Card className="border-none shadow-2xl bg-white dark:bg-[#111111] overflow-hidden h-[85vh] sm:h-[850px] text-foreground font-['Segoe_UI',system-ui,sans-serif]">
      <ResizablePanelGroup direction="horizontal" className="h-full">
        {/* Left Pane: Inbox List */}
        <ResizablePanel
          defaultSize={30}
          minSize={15}
          maxSize={45}
          collapsible={true}
          onCollapse={() => setIsCollapsed(true)}
          onExpand={() => setIsCollapsed(false)}
          ref={resizablePanelRef}
          className={cn(
            "bg-white dark:bg-[#111111] transition-all duration-300",
            isCollapsed ? "min-w-[50px] max-w-[50px]" : "min-w-[280px]",
            showMailOnMobile ? "hidden sm:block" : "block"
          )}
        >
          <div className="flex flex-col h-full border-r border-border dark:border-[#222222]">
            {!isCollapsed ? (
              <>
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted dark:hover:bg-[#222222] text-muted-foreground" onClick={() => resizablePanelRef.current?.collapse()}>
                        <PanelLeftClose className="h-4 w-4" />
                      </Button>
                      <h2 className="text-xl font-bold tracking-tight">Inbox</h2>
                    </div>
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="h-8">
                      <TabsList className="bg-muted dark:bg-[#222222] p-0.5 h-8 border-none">
                        <TabsTrigger value="all" className="text-[10px] h-7 px-3 data-[state=active]:bg-background dark:data-[state=active]:bg-[#333333]">All</TabsTrigger>
                        <TabsTrigger value="unread" className="text-[10px] h-7 px-3 data-[state=active]:bg-background dark:data-[state=active]:bg-[#333333]">Unread</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>

                  <div className="relative">
                    <Search className={cn("absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5", isSearching ? "text-blue-500 animate-pulse" : "text-muted-foreground")} />
                    <Input
                      placeholder="Search"
                      value={searchQuery || filter}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSearchQuery(val);
                        setFilter(val);
                      }}
                      className="pl-9 h-9 bg-muted dark:bg-[#222222] border-none text-[13px] placeholder:text-muted-foreground/60 focus-visible:ring-1 focus-visible:ring-blue-500/50"
                    />
                  </div>
                </div>

                <ScrollArea className="flex-1">
                  <div className="flex flex-col">
                    {displayedEmails.map((email, idx) => (
                      <button
                        key={`${email.id}-${idx}`}
                        onClick={() => {
                          setSelectedEmail(email);
                          setShowMailOnMobile(true);
                        }}
                        className={cn(
                          "flex flex-col items-start gap-1 p-4 text-left transition-all border-l-2",
                          selectedEmail?.id === email.id
                            ? "bg-muted/50 dark:bg-[#222222] border-blue-500"
                            : "border-transparent hover:bg-muted/30 dark:hover:bg-[#1a1a1a]"
                        )}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className={cn("text-[13px] font-bold truncate", !email.isRead ? "text-foreground" : "text-muted-foreground")}>
                            {email.from?.emailAddress?.name || "System"}
                          </span>
                          <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                            {formatDate(email.receivedDateTime)}
                          </span>
                        </div>
                        <div className={cn("text-[12px] truncate w-full", !email.isRead ? "font-semibold text-foreground" : "text-muted-foreground/90")}>
                          {email.subject}
                        </div>
                        <div className="line-clamp-1 text-[11px] text-muted-foreground leading-snug w-full">
                          {email.bodyPreview || getSnippet(email.body?.content)}
                        </div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </>
            ) : (
              <div className="flex flex-col items-center py-4 gap-4">
                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted dark:hover:bg-[#222222] text-muted-foreground" onClick={() => resizablePanelRef.current?.expand()}>
                  <PanelLeftOpen className="h-4 w-4" />
                </Button>
                <div className="flex flex-col gap-4 mt-4">
                  <MailIcon className="h-5 w-5 text-muted-foreground" />
                  <Search className="h-5 w-5 text-muted-foreground" />
                </div>
              </div>
            )}
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle className="bg-border dark:bg-[#222222] w-[1px] hover:bg-blue-500/30 transition-colors" />

        {/* Right Pane: Content Detail */}
        <ResizablePanel
          defaultSize={70}
          className={cn(
            "bg-background dark:bg-[#000000]",
            !showMailOnMobile ? "hidden sm:block" : "block"
          )}
        >
          {selectedEmail ? (
            <div className="flex flex-col h-full">
              {/* Action Bar (Top) */}
              <TooltipProvider>
                <div className="h-12 border-b border-border dark:border-[#222222] flex items-center justify-between px-4 bg-muted/30 dark:bg-[#111111]">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="sm:hidden h-8 w-8 text-muted-foreground" onClick={() => setShowMailOnMobile(false)}>
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted dark:hover:bg-[#222222]"><Sun className="h-4 w-4 text-blue-500" /></Button>
                      </TooltipTrigger>
                      <TooltipContent>Light mode</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted dark:hover:bg-[#222222]"><Smile className="h-4 w-4 text-blue-500" /></Button>
                      </TooltipTrigger>
                      <TooltipContent>Emoji</TooltipContent>
                    </Tooltip>
                    <Separator orientation="vertical" className="mx-1 h-5 bg-border dark:bg-[#333333]" />

                    <Button variant="ghost" className="h-8 text-[11px] px-2 gap-2 text-foreground hover:bg-muted dark:hover:bg-[#222222]"><Reply className="h-3.5 w-3.5 text-[#0078d4]" /> Reply</Button>
                    <Button variant="ghost" className="hidden sm:flex h-8 text-[11px] px-2 gap-2 text-foreground hover:bg-muted dark:hover:bg-[#222222]"><ReplyAll className="h-3.5 w-3.5 text-[#5c2d91]" /> Reply all</Button>
                    <Button variant="ghost" className="hidden sm:flex h-8 text-[11px] px-2 gap-2 text-foreground hover:bg-muted dark:hover:bg-[#222222]"><Forward className="h-3.5 w-3.5 text-[#0078d4]" /> Forward</Button>

                    <Separator orientation="vertical" className="mx-1 h-5 bg-border dark:bg-[#333333]" />

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-foreground hover:bg-muted dark:hover:bg-[#222222]"><Trash className="h-4 w-4 text-[#d83b01]" /></Button>
                      </TooltipTrigger>
                      <TooltipContent>Delete</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-foreground hover:bg-muted dark:hover:bg-[#222222]"><Archive className="h-4 w-4 text-[#0078d4]" /></Button>
                      </TooltipTrigger>
                      <TooltipContent>Archive</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-foreground hover:bg-muted dark:hover:bg-[#222222]"><LayoutGrid className="h-4 w-4 text-blue-500" /></Button>
                      </TooltipTrigger>
                      <TooltipContent>Apps</TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted dark:hover:bg-[#222222]"><MoreHorizontal className="h-4 w-4" /></Button>
                  </div>
                </div>
              </TooltipProvider>

              <ScrollArea className="flex-1">
                <div className="p-6 max-w-5xl mx-auto">
                  {/* Email Title Section */}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start gap-4">
                      <div className="relative">
                        <Avatar className="h-10 w-10 border border-border dark:border-[#333333] shadow-sm">
                          <AvatarImage src={senderPhoto || undefined} alt={selectedEmail.from?.emailAddress?.name} />
                          <AvatarFallback className="bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 text-foreground text-xs font-bold">
                            {getInitials(selectedEmail.from?.emailAddress?.name || "??")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="absolute -bottom-0.5 -right-0.5 bg-emerald-500 rounded-full p-0.5 border-2 border-background dark:border-[#000000] flex items-center justify-center">
                          <Check className="h-2 w-2 text-white stroke-[4px]" />
                        </div>
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[15px] font-bold text-foreground">{selectedEmail.from?.emailAddress?.name}</span>
                        </div>

                        {/* Recipients Section */}
                        <div className="space-y-1 mt-1">
                          <div className="flex items-baseline gap-1.5 text-[12px]">
                            <span className="text-muted-foreground font-medium">To:</span>
                            <div className="flex flex-wrap gap-x-2 items-center">
                              {selectedEmail.toRecipients?.map((rec, i) => (
                                <div key={i} className="flex items-center gap-1">
                                  <div className="bg-emerald-500 rounded-full p-0.5 flex items-center justify-center">
                                    <Check className="h-2 w-2 text-white stroke-[4px]" />
                                  </div>
                                  <span className="text-foreground font-medium">{rec.emailAddress.name}</span>
                                  {i < (selectedEmail.toRecipients?.length || 0) - 1 && <span className="text-muted-foreground">;</span>}
                                </div>
                              )) || <span className="text-foreground">{userEmail}</span>}
                            </div>
                          </div>

                          {selectedEmail.ccRecipients && selectedEmail.ccRecipients.length > 0 && (
                            <div className="flex items-baseline gap-1.5 text-[12px]">
                              <span className="text-muted-foreground font-medium">Cc:</span>
                              <div className="flex flex-wrap gap-x-2 items-center">
                                {selectedEmail.ccRecipients.map((rec, i) => (
                                  <div key={i} className="flex items-center gap-1">
                                    <div className="bg-emerald-500 rounded-full p-0.5 flex items-center justify-center">
                                      <Check className="h-2 w-2 text-white stroke-[4px]" />
                                    </div>
                                    <span className="text-foreground font-medium">{rec.emailAddress.name || rec.emailAddress.address}</span>
                                    {i < (selectedEmail.ccRecipients?.length || 0) - 1 && <span className="text-muted-foreground">;</span>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground font-medium pt-1">
                      {formatFullDate(selectedEmail.receivedDateTime)}
                    </div>
                  </div>

                  {/* Thread Navigation Pill Bar */}
                  {threadMessages.length > 1 && (
                    <div className="mb-4 pl-14">
                      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0 flex items-center gap-1.5 mr-1">
                          <MessageSquare className="h-3.5 w-3.5 text-blue-500" />
                          Thread ({threadMessages.length}):
                        </span>
                        {threadMessages.map((msg, i) => {
                          const isCurrent = msg.id === selectedEmail.id;
                          return (
                            <button
                              key={msg.id || i}
                              onClick={() => setSelectedEmail(msg)}
                              className={cn(
                                "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 transition-all border",
                                isCurrent
                                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                                  : "bg-muted/40 hover:bg-muted text-foreground border-border/50"
                              )}
                            >
                              <span className="truncate max-w-[120px]">{msg.from?.emailAddress?.name?.split(' ')[0] || "Reply"}</span>
                              <span className="text-[10px] opacity-75">{formatDate(msg.receivedDateTime)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="mb-4 pl-14">
                    <h1 className="text-lg font-bold text-foreground leading-tight">{selectedEmail.subject}</h1>
                  </div>

                  {/* Top Attachments Section - Prominently shown before email body so user never has to scroll */}
                  {currentAttachments.length > 0 && (
                    <div className="mb-6 pl-14">
                      <div className="p-3.5 rounded-2xl bg-muted/40 dark:bg-[#161616] border border-border/60 dark:border-[#262626] shadow-sm">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center">
                              <Paperclip className="h-3.5 w-3.5" />
                            </div>
                            <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                              {currentAttachments.length} Attachment{currentAttachments.length > 1 ? 's' : ''} in Thread
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => currentAttachments.forEach(att => downloadAttachment(att))}
                            className="text-[11px] h-7 text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 font-semibold"
                          >
                            <Download className="h-3.5 w-3.5 mr-1" /> Download all
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {currentAttachments.map((att) => (
                            <div
                              key={att.id}
                              onClick={() => downloadAttachment(att)}
                              className="group flex items-center gap-2.5 p-2 rounded-xl bg-background dark:bg-[#1e1e1e] border border-border/50 dark:border-[#2a2a2a] hover:border-blue-500/50 hover:shadow-md transition-all cursor-pointer"
                            >
                              <div className="h-8 w-8 rounded-lg bg-muted dark:bg-[#252525] flex items-center justify-center shrink-0 group-hover:bg-blue-500/10 group-hover:text-blue-500 transition-colors">
                                {att.contentType?.startsWith('image/') ? (
                                  <FileImage className="h-4 w-4 text-purple-500" />
                                ) : att.name?.match(/\.(pdf)$/i) ? (
                                  <FileText className="h-4 w-4 text-red-500" />
                                ) : att.name?.match(/\.(xlsx|xls|csv)$/i) ? (
                                  <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                                ) : (
                                  <FileText className="h-4 w-4 text-blue-500" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[12px] font-semibold text-foreground truncate group-hover:text-blue-500 transition-colors" title={att.name}>
                                  {att.name}
                                </p>
                                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                  <span>{formatFileSize(att.size)}</span>
                                  {att.senderName && (
                                    <>
                                      <span>•</span>
                                      <span className="truncate max-w-[120px]">From: {att.senderName}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" className="h-7 w-7 opacity-70 group-hover:opacity-100 group-hover:bg-blue-500 group-hover:text-white transition-all shrink-0">
                                <Download className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Message Content Container */}
                  <div className="bg-transparent min-h-[500px]">
                    {processedBody ? (
                      <iframe
                        className="w-full min-h-[600px] border-none"
                        srcDoc={`
                          <style>
                            html, body { 
                              margin: 0; 
                              padding: 0; 
                              background-color: ${isDark ? '#000000' : '#ffffff'} !important;
                            }
                            body { 
                              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
                              line-height: 1.6; 
                              padding: 0;
                              color: ${isDark ? '#e0e0e0' : '#333333'}; 
                            }
                            img { max-width: 100%; height: auto; border-radius: 4px; }
                            a { color: #0078d4; text-decoration: none; }
                            a:hover { text-decoration: underline; }
                          </style>
                          ${processedBody}
                          <script>
                            document.addEventListener('click', (e) => {
                              const link = e.target.closest('a');
                              if (link && link.getAttribute('data-mail-download') === 'true') {
                                e.preventDefault();
                                const url = link.getAttribute('href');
                                const name = link.getAttribute('data-filename');
                                if (window.parent && window.parent.handleMailDownload) {
                                  window.parent.handleMailDownload(url, name);
                                }
                              }
                            }, true);
                          </script>
                        `}
                        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads allow-scripts"
                        title="Email Body"
                      />
                    ) : loadingBody ? (
                      <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground gap-3">
                        <Loader2 className="h-7 w-7 animate-spin text-blue-500" />
                        <p className="text-xs font-medium">Loading full email message...</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {bodyLoadFailed && (
                          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
                            <div className="flex items-center gap-2">
                              <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
                              <span>Exchange Online body request delayed (Upstream MS 365 incident). Showing text preview below.</span>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-amber-500/30 hover:bg-amber-500/10 shrink-0 font-semibold"
                              onClick={retryLoadBody}
                            >
                              <RefreshCw className="h-3 w-3 mr-1" /> Retry
                            </Button>
                          </div>
                        )}
                        {selectedEmail?.bodyPreview ? (
                          <div className="p-6 rounded-2xl bg-muted/20 border border-border/40 text-sm text-foreground/90 leading-relaxed font-sans">
                            <p className="whitespace-pre-wrap">{selectedEmail.bodyPreview}</p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground border-2 border-dashed border-border/40 rounded-3xl m-4">
                            <ShieldAlert className="h-10 w-10 mb-4 opacity-20" />
                            <p className="text-sm font-medium">This email has no displayable content.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </ScrollArea>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-[#333333] gap-6">
              <div className="h-24 w-24 rounded-full bg-[#111111] flex items-center justify-center border border-[#222222]">
                <MailIcon className="h-12 w-12 text-[#222222]" />
              </div>
              <p className="font-bold text-xl uppercase tracking-tighter opacity-50">Select an item to read</p>
            </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </Card>
  );
};

export default MailTab;
