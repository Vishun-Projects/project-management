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
import { cn } from "@/lib/utils";
import { 
  fetchGraphMessagesPage, 
  fetchEmailAttachments, 
  downloadAttachment, 
  downloadFile,
  searchGraphMessages 
} from "@/services/microsoft-graph";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/use-debounce";

interface Props {
  emails: Email[];
  totalEmails: number;
  nextLink?: string;
  onLoadMore?: (newEmails: Email[], newNextLink?: string) => void;
  userEmail: string;
  isLoading?: boolean;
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

const MailTab = ({ emails, totalEmails, nextLink, onLoadMore, userEmail, isLoading }: Props) => {
  console.log(`[MailTab] Rendered with ${emails?.length} emails for ${userEmail}`);
  const [filter, setFilter] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [currentAttachments, setCurrentAttachments] = useState<EmailAttachment[]>([]);
  const [searchResults, setSearchResults] = useState<Email[]>([]);
  const [searchNextLink, setSearchNextLink] = useState<string | undefined>(undefined);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Sync mobile view with selection
  useEffect(() => {
    if (isMobile && selectedEmail) {
      setMobileView("detail");
    }
  }, [selectedEmail, isMobile]);

  const debouncedFilter = useDebounce(filter, 500);

  // Automatically select the first email when the list arrives if none selected (Desktop only)
  useEffect(() => {
    if (!isMobile) {
      setSelectedEmail(emails[0] || null);
    }
  }, [userEmail, isMobile]);

  useEffect(() => {
    window.handleMailDownload = (url: string, name: string) => {
      downloadFile(url, name);
    };
    return () => {
      delete (window as any).handleMailDownload;
    };
  }, []);

  useEffect(() => {
    if (!isMobile && !selectedEmail && emails.length > 0) {
      console.log(`[MailTab] Auto-selecting first email: ${emails[0].subject}`);
      setSelectedEmail(emails[0]);
    }
  }, [emails, selectedEmail, isMobile]);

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

  const processedBody = useMemo(() => {
    if (!selectedEmail?.body?.content) return "";
    let content = selectedEmail.body.content;

    currentAttachments.forEach((att) => {
      if (att.isInline && att.contentId && att.contentBytes) {
        const dataUrl = `data:${att.contentType};base64,${att.contentBytes}`;
        const regex = new RegExp(`cid:${att.contentId}`, "gi");
        content = content.replace(regex, dataUrl);
      }
    });

    // Strip &nbsp; artifacts and normalization
    content = content.replace(/&nbsp;/g, " ");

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

  useEffect(() => {
    async function performSearch() {
      if (!debouncedFilter || debouncedFilter.length < 2) {
        setSearchResults([]);
        setSearchNextLink(undefined);
        return;
      }

      setIsSearching(true);
      try {
        const { emails: results, nextLink: searchLink } = await searchGraphMessages(userEmail, debouncedFilter);
        setSearchResults(results);
        setSearchNextLink(searchLink);
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setIsSearching(false);
      }
    }
    performSearch();
  }, [debouncedFilter, userEmail]);

  const displayEmails = useMemo(() => {
    if (filter.length >= 2) return searchResults;
    if (activeTab === "unread") {
      return emails.filter(e => !e.isRead);
    }
    return emails;
  }, [filter, searchResults, emails, activeTab]);

  const getSnippet = (content?: string) => {
    if (!content) return "No preview";
    return content.replace(/<[^>]*>?/gm, "").substring(0, 80).trim() + "...";
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);
  };

  const getTags = (email: Email) => {
    const tags = [];
    const subj = (email.subject || "").toLowerCase();
    if (subj.includes("meeting") || subj.includes("calendar")) tags.push({ label: "meeting", variant: "secondary" as const });
    if (subj.includes("work") || subj.includes("sprint") || subj.includes("project")) tags.push({ label: "work", variant: "default" as const });
    if (subj.includes("urgent") || subj.includes("important") || subj.includes("budget")) tags.push({ label: "urgent", variant: "destructive" as const });
    return tags;
  };

  const MailList = (
    <div className="flex flex-col h-full bg-card">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Mail</h2>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-8">
            <TabsList className="bg-muted/50 p-0.5 h-8">
              <TabsTrigger value="all" className="text-xs h-7 px-3">All</TabsTrigger>
              <TabsTrigger value="unread" className="text-xs h-7 px-3">Unread</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search mail"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-9 h-10 bg-muted/40 border-none"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-1 p-2">
          {(isLoading || isSearching) && (
            <div className="space-y-4 p-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2 animate-pulse">
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-24 bg-muted rounded" />
                    <div className="h-3 w-12 bg-muted rounded" />
                  </div>
                  <div className="h-3 w-full bg-muted/60 rounded" />
                  <div className="h-3 w-2/3 bg-muted/40 rounded" />
                </div>
              ))}
            </div>
          )}
          {!isLoading && !isSearching && displayEmails.map((email, idx) => (
            <button
              key={`${email.id}-${idx}`}
              onClick={() => {
                setSelectedEmail(email);
                if (isMobile) setMobileView("detail");
              }}
              className={cn(
                "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all",
                selectedEmail?.id === email.id ? "bg-muted border-border" : "border-transparent hover:bg-muted/30"
              )}
            >
              <div className="flex w-full flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={cn("text-sm transition-all", !email.isRead ? "font-black" : "font-bold text-foreground/80")}>
                      {email.from?.emailAddress?.name || "System"}
                    </span>
                    {email.hasAttachments && <Paperclip className="h-3 w-3 text-muted-foreground/50" />}
                    {!email.isRead && <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary),0.5)]" />}
                  </div>
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap font-medium">
                    {email.receivedDateTime ? formatDistanceToNow(new Date(email.receivedDateTime), { addSuffix: true }) : ""}
                  </span>
                </div>
                <div className="text-xs font-medium text-foreground/70 line-clamp-1 tracking-tight">{email.subject}</div>
              </div>
              <div className="line-clamp-1 text-[11px] text-muted-foreground/60">
                {getSnippet(email.body?.content)}
              </div>
            </button>
          ))}
          {!isLoading && !isSearching && displayEmails.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 opacity-30 text-center">
              <MailIcon className="h-10 w-10 mb-2" />
              <p className="text-sm font-medium">No messages</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );

  const MailDetail = selectedEmail ? (
    <div className="flex flex-col h-full bg-background/50">
      {/* Detail Header / Toolbar */}
      <div className="flex items-center p-2 border-b border-border/50 justify-between bg-card">
        <div className="flex items-center gap-1">
          {isMobile && (
            <Button variant="ghost" size="sm" onClick={() => setMobileView("list")} className="mr-2 gap-1 text-xs">
              <ChevronLeft className="h-4 w-4" /> Back
            </Button>
          )}
          {!isMobile && (
            <>
              <Button variant="ghost" size="icon" className="h-8 w-8"><Archive className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
            </>
          )}
        </div>
        <div className={cn("flex items-center gap-1", isMobile && "hidden" )}>
          <Button variant="ghost" size="icon" className="h-8 w-8"><Reply className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8"><Forward className="h-4 w-4" /></Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="flex flex-col p-4 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3 sm:gap-4">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                  {getInitials(selectedEmail.from?.emailAddress?.name || "??")}
                </AvatarFallback>
              </Avatar>
              <div className="grid gap-0.5">
                <div className="font-bold text-sm sm:text-base">{selectedEmail.from?.emailAddress?.name}</div>
                <div className="text-xs font-medium text-foreground">{selectedEmail.subject}</div>
                <div className="text-[10px] text-muted-foreground truncate max-w-[200px] sm:max-w-none">
                  {selectedEmail.from?.emailAddress?.address}
                </div>
              </div>
            </div>
            <div className="text-[10px] text-muted-foreground whitespace-nowrap pt-1 ml-2">
              {selectedEmail.receivedDateTime ? format(new Date(selectedEmail.receivedDateTime), "MMM dd, h:mm a") : ""}
            </div>
          </div>

          <Separator className="my-6" />

          <div className="prose prose-sm dark:prose-invert max-w-none min-h-[400px]">
             {selectedEmail.body ? (
                <div className="w-full bg-white dark:bg-white rounded-lg p-0.5 shadow-sm">
                   <iframe 
                    className="w-full h-[600px] border-none" 
                    srcDoc={`
                      <style>
                        body { 
                          font-family: 'Inter', sans-serif; 
                          color: #1a1a1a; 
                          line-height: 1.6; 
                          padding: 1.25rem; 
                          margin: 0; 
                          background: #ffffff;
                        }
                        img { max-width: 100%; height: auto; border-radius: 8px; }
                        pre { white-space: pre-wrap; word-wrap: break-word; background: #f4f4f4; padding: 10px; border-radius: 4px; }
                      </style>
                      ${processedBody}
                    `}
                    sandbox="allow-same-origin allow-popups allow-downloads"
                    title="Email content"
                  />
                </div>
             ) : (
                <p className="text-muted-foreground italic text-center py-10">Empty message</p>
             )}
          </div>

          {currentAttachments.length > 0 && (
            <div className="mt-8 border-t pt-4">
              <h4 className="flex items-center gap-2 text-xs font-bold mb-4 opacity-50 uppercase tracking-widest">
                <Paperclip className="h-3.5 w-3.5" /> Attachments ({currentAttachments.length})
              </h4>
              <div className="grid grid-cols-1 gap-2">
                {currentAttachments.map((att) => (
                  <div key={att.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/50">
                    <div className="flex flex-col min-w-0">
                      <p className="text-xs font-bold truncate">{att.name}</p>
                      <p className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => downloadAttachment(att)} className="h-8 w-8 p-0">
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-20 gap-4">
       <MailIcon className="h-12 w-12" />
       <p className="font-medium">Select an email</p>
    </div>
  );

  return (
    <Card className="border-border shadow-md bg-card overflow-hidden h-[800px] rounded-2xl">
      {isMobile ? (
        mobileView === "list" ? MailList : MailDetail
      ) : (
        <ResizablePanelGroup direction="horizontal" className="h-full">
          <ResizablePanel defaultSize={35} minSize={30} maxSize={50}>{MailList}</ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={65}>{MailDetail}</ResizablePanel>
        </ResizablePanelGroup>
      )}
    </Card>
  );
};


export default MailTab;
