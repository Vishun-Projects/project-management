import { useState, useEffect, useMemo } from "react";
import { Email, EmailAttachment } from "@/types/user";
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
  ArchiveX
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { fetchGraphMessagesPage, fetchEmailAttachments, downloadAttachment, downloadFile, searchGraphMessages } from "@/services/microsoft-graph";
import { toast } from "sonner";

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
  const [currentAttachments, setCurrentAttachments] = useState<EmailAttachment[]>([]);
  const [showMailOnMobile, setShowMailOnMobile] = useState(false);

  // Deep Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Email[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchNextLink, setSearchNextLink] = useState<string | undefined>();

  // Automatically select the first email when the list arrives if none selected
  // RESET selected email if the userEmail has changed to prevent mailbox mismatch errors
  useEffect(() => {
    setSelectedEmail(emails[0] || null);
  }, [userEmail]);

  useEffect(() => {
    // Register global handler so the iframe script can trigger downloads in the parent context
    window.handleMailDownload = (url: string, name: string) => {
      downloadFile(url, name);
    };
    return () => {
      delete (window as any).handleMailDownload;
    };
  }, []);

  useEffect(() => {
    if (!selectedEmail && emails.length > 0) {
      setSelectedEmail(emails[0]);
    }
  }, [emails, selectedEmail]);

  useEffect(() => {
    if (selectedEmail) {
      const loadAttachments = async () => {
        if (!selectedEmail.id) return;
        setLoadingAttachments(true);
        try {
          const atts = await fetchEmailAttachments(userEmail, selectedEmail.id);
          setCurrentAttachments(atts);
        } catch (error) {
          console.error("Failed to load attachments:", error);
        } finally {
          setLoadingAttachments(false);
        }
      };
      loadAttachments();
    } else {
      setCurrentAttachments([]);
    }
  }, [selectedEmail, userEmail]);

  // Debounced Remote Search Effect
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length > 0) {
        setIsSearching(true);
        try {
          const { emails: results, nextLink: moreResults } = await searchGraphMessages(userEmail, searchQuery);
          setSearchResults(results);
          setSearchNextLink(moreResults);
          
          // Auto-select first search result if available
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
    }, 600); // 600ms debounce

    return () => clearTimeout(timer);
  }, [searchQuery, userEmail]);

  const processedBody = useMemo(() => {
    if (!selectedEmail?.body?.content) return "";
    let content = selectedEmail.body.content;

    // First replace inline images (cid:)
    currentAttachments.forEach((att) => {
      if (att.isInline && att.contentId && att.contentBytes) {
        const cleanContentId = att.contentId.replace(/[<>]/g, "");
        const dataUrl = `data:${att.contentType};base64,${att.contentBytes}`;
        const regex = new RegExp(`cid:${cleanContentId}`, "gi");
        content = content.replace(regex, dataUrl);
      }
    });

    // SANITIZATION:
    // 1. Remove iframes to prevent CSP/framing violations (SharePoint embeds)
    // 2. Force all links to open in a new tab (_blank)
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, "text/html");
    
    // Remove iframes
    doc.querySelectorAll("iframe").forEach(el => el.remove());
    
    // Force target="_blank" on links and tag files for interception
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

  // Mock tags generator for UI fidelity
  const getTags = (email: Email) => {
    const tags = [];
    const subj = (email.subject || "").toLowerCase();
    if (subj.includes("meeting") || subj.includes("calendar")) tags.push({ label: "meeting", variant: "secondary" as const });
    if (subj.includes("work") || subj.includes("sprint") || subj.includes("project")) tags.push({ label: "work", variant: "default" as const });
    if (subj.includes("urgent") || subj.includes("important") || subj.includes("budget")) tags.push({ label: "important", variant: "destructive" as const });
    return tags;
  };

  return (
    <Card className="border-border shadow-lg bg-card overflow-hidden h-[85vh] sm:h-[800px]">
      <ResizablePanelGroup direction="horizontal" className="h-full">
        {/* Left Pane: Inbox List */}
        <ResizablePanel 
          defaultSize={35} 
          minSize={30} 
          maxSize={50} 
          className={`bg-card ${showMailOnMobile ? "hidden sm:block" : "block"}`}
        >
          <div className="flex flex-col h-full border-r border-border/50">
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold tracking-tight">Inbox</h2>
                <Tabs value={activeTab} onValueChange={setActiveTab} className="h-8">
                  <TabsList className="bg-muted/50 p-0.5 h-8">
                    <TabsTrigger value="all" className="text-xs h-7 px-3">All</TabsTrigger>
                    <TabsTrigger value="unread" className="text-xs h-7 px-3">Unread</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              <div className="relative">
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${isSearching ? "text-primary animate-pulse" : "text-muted-foreground"}`} />
                <Input
                  placeholder="Search across all messages..."
                  value={searchQuery || filter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    setFilter(val); // Keep local filter in sync for visual consistency while typing
                  }}
                  className="pl-9 h-10 bg-muted/30 border-none focus-visible:ring-1 focus-visible:ring-primary/20"
                />
              </div>
            </div>

            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-1 p-2">
                {displayedEmails.map((email, idx) => (
                  <button
                    key={`${email.id}-${idx}`}
                    onClick={() => {
                      setSelectedEmail(email);
                      setShowMailOnMobile(true);
                    }}
                    className={`flex flex-col items-start gap-2 rounded-lg border p-3 sm:p-4 text-left text-sm transition-all hover:bg-muted/50 ${
                      selectedEmail?.id === email.id ? "bg-muted border-primary/20 shadow-sm" : "border-transparent"
                    }`}
                  >
                    <div className="flex w-full flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{email.from?.emailAddress?.name || "System"}</span>
                          {email.hasAttachments && (
                            <Paperclip className="h-3 w-3 text-muted-foreground/70" />
                          )}
                          {!email.isRead && (
                            <span className="flex h-2 w-2 rounded-full bg-blue-600" />
                          )}
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          {(() => {
                            try {
                              if (!email.receivedDateTime) return "";
                              const d = new Date(email.receivedDateTime);
                              return isNaN(d.getTime()) ? "" : formatDistanceToNow(d, { addSuffix: true });
                            } catch (e) {
                              return "";
                            }
                          })()}
                        </span>
                      </div>
                      <div className="text-xs font-medium">{email.subject}</div>
                    </div>
                    <div className="line-clamp-2 text-[11px] text-muted-foreground leading-relaxed">
                      {getSnippet(email.body?.content)}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {getTags(email).map((tag, idx) => (
                        <Badge key={idx} variant={tag.variant} className="text-[9px] px-1.5 py-0 uppercase tracking-wider font-semibold">
                          {tag.label}
                        </Badge>
                      ))}
                    </div>
                  </button>
                ))}
                {displayedEmails.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 opacity-40 text-center">
                    <MailIcon className="h-10 w-10 mb-2" />
                    <p className="text-sm">{isSearching ? "Searching..." : "No results found"}</p>
                  </div>
                )}
                {currentNextLink && (
                   <Button 
                    variant="ghost" 
                    size="sm" 
                    className="m-2 text-xs text-muted-foreground"
                    onClick={async () => {
                      setIsLoadingMore(true);
                      try {
                        const { emails: newEmails, nextLink: newNextLink } = await fetchGraphMessagesPage(currentNextLink);
                        if (searchResults !== null) {
                          setSearchResults([...searchResults, ...newEmails]);
                          setSearchNextLink(newNextLink);
                        } else if (onLoadMore) {
                          onLoadMore(newEmails, newNextLink);
                        }
                      } catch (e) {
                        toast.error("Failed to load more emails");
                      } finally {
                        setIsLoadingMore(false);
                      }
                    }}
                  >
                    {isLoadingMore ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <ChevronRight className="h-3 w-3 mr-2" />}
                    Load older messages
                  </Button>
                )}
              </div>
            </ScrollArea>
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle className="hidden sm:flex" />

        {/* Right Pane: Content Detail */}
        <ResizablePanel 
          defaultSize={65} 
          className={`bg-card ${!showMailOnMobile ? "hidden sm:block" : "block"}`}
        >
          {selectedEmail ? (
            <div className="flex flex-col h-full bg-background/50">
              {/* Toolbar */}
              <div className="flex items-center p-2 border-b border-border/50 justify-between bg-card">
                <div className="flex items-center gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="sm:hidden h-8 w-8 mr-1" 
                    onClick={() => setShowMailOnMobile(false)}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8"><Archive className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8"><ArchiveX className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  <Separator orientation="vertical" className="mx-1 h-6" />
                  <Button variant="ghost" size="icon" className="h-8 w-8"><Clock className="h-4 w-4" /></Button>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8"><Reply className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="hidden sm:inline-flex h-8 w-8"><ReplyAll className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="hidden sm:inline-flex h-8 w-8"><Forward className="h-4 w-4" /></Button>
                  <Separator orientation="vertical" className="hidden sm:block mx-1 h-6" />
                  <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                </div>
              </div>

              <ScrollArea className="flex-1">
                <div className="flex flex-col p-6">
                  {/* Message Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-8 w-8 sm:h-10 sm:w-10 border border-border">
                        <AvatarImage src="" alt={selectedEmail.from?.emailAddress?.name} />
                        <AvatarFallback className="bg-primary/10 text-primary text-[10px] sm:text-xs font-bold">
                          {getInitials(selectedEmail.from?.emailAddress?.name || "??")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="grid gap-0.5 sm:gap-1 min-w-0">
                        <div className="font-semibold text-sm sm:text-base truncate">{selectedEmail.from?.emailAddress?.name}</div>
                        <div className="text-[11px] sm:text-xs text-foreground font-medium truncate">{selectedEmail.subject}</div>
                        <div className="text-[9px] sm:text-[11px] text-muted-foreground truncate">Reply-To: {selectedEmail.from?.emailAddress?.address}</div>
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground whitespace-nowrap pt-1">
                      {(() => {
                        try {
                          if (!selectedEmail.receivedDateTime) return "";
                          const d = new Date(selectedEmail.receivedDateTime);
                          return isNaN(d.getTime()) ? "" : format(d, "MMM dd, yyyy, h:mm:ss a");
                        } catch (e) {
                          return "";
                        }
                      })()}
                    </div>
                  </div>

                  <Separator className="my-6" />

                  {/* Message Content */}
                  <div className="prose prose-sm dark:prose-invert max-w-none min-h-[400px]">
                    {selectedEmail.body ? (
                      <div className="w-full bg-card rounded-xl overflow-hidden border border-border shadow-inner">
                         <iframe 
                          className="w-full h-[600px] border-none" 
                          srcDoc={`
                            <style>
                              html, body { 
                                margin: 0; 
                                padding: 0; 
                                background-color: ${isDark ? "#0a0e17" : "#ffffff"} !important;
                              }
                              body { 
                                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; 
                                line-height: 1.6; 
                                padding: 24px;
                                color: ${isDark ? "#f8fafc" : "#334155"}; 
                              }
                            </style>
                            ${processedBody}
                            <style>
                              ${isDark ? `
                                * { 
                                  color: #f8fafc !important; 
                                  background-color: transparent !important;
                                }
                                a, a * { color: #38bdf8 !important; text-decoration: underline !important; }
                                img, video { background-color: initial !important; }
                              ` : ""}
                              img { max-width: 100%; height: auto; border-radius: 12px; margin: 16px 0; }
                              hr { border: 0; border-top: 1px solid rgba(0,0,0,0.1); margin: 24px 0; }
                              blockquote { border-left: 4px solid #e2e8f0; padding-left: 16px; color: #64748b; font-italic: italic; }
                            </style>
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
                          title="Detailed Message Viewer"
                        />
                      </div>
                    ) : (
                      <p className="text-muted-foreground italic text-center py-10">No message body available.</p>
                    )}
                  </div>

                  {/* Attachments */}
                  {(loadingAttachments || currentAttachments.length > 0) && (
                    <div className="mt-8 border-t border-border pt-4">
                      <h4 className="flex items-center gap-2 text-xs font-semibold mb-4 text-muted-foreground uppercase tracking-wider">
                        <Paperclip className="h-3.5 w-3.5" /> Attachments ({currentAttachments.length})
                        {loadingAttachments && <Loader2 className="h-3 w-3 animate-spin" />}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {currentAttachments.map((att) => (
                          <div key={att.id} className="group flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border hover:border-primary/20 transition-all">
                            <div className="flex flex-col min-w-0">
                              <p className="text-sm font-medium truncate">{att.name}</p>
                              <p className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</p>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => downloadAttachment(att)} className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Reply Section Footer */}
              <div className="p-4 border-t border-border/50 bg-card">
                <div className="flex flex-col gap-4">
                  <Textarea 
                    placeholder={`Reply ${selectedEmail.from?.emailAddress?.name}...`} 
                    className="min-h-[100px] bg-muted/20 border-border/50 resize-none focus-visible:ring-primary/20"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <Switch id="mute" className="h-4 w-7" />
                       <Label htmlFor="mute" className="text-xs text-muted-foreground cursor-pointer">Mute this thread</Label>
                    </div>
                    <Button size="sm" className="px-6 font-semibold shadow-md active:scale-95 transition-transform" onClick={() => toast.success("Draft saved — backend integration pending")}>
                      Send
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-30 gap-4">
               <MailIcon className="h-16 w-16" strokeWidth={1} />
               <p className="font-medium text-lg">Select an email to view</p>
            </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </Card>
  );
};

export default MailTab;
