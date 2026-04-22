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
  ChevronLeft
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { fetchChatMessages, downloadFile, fetchGraphImage, fetchGraphChatsPage } from "@/services/microsoft-graph";
import { toast } from "sonner";

interface Props {
  teams: Team[];
  chats: Chat[];
  user: GraphUser;
  nextLink?: string;
  onLoadMore?: (newChats: Chat[], newNextLink?: string) => void;
  isLoading?: boolean;
}

const CHAT_PAGE_SIZE = 15;

const AuthenticatedImage = ({ url, className }: { url: string; className?: string }) => {
  const [src, setSrc] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadImage = async () => {
      try {
        const objectUrl = await fetchGraphImage(url);
        if (mounted) {
          setSrc(objectUrl);
          setLoading(false);
        }
      } catch (e) {
        if (mounted) setLoading(false);
      }
    };
    loadImage();
    return () => { mounted = false; };
  }, [url]);

  if (loading) return <div className={`animate-pulse bg-primary/20 shrink-0 ${className}`} />;
  if (!src) return <div className={`bg-primary/10 shrink-0 flex items-center justify-center ${className}`}><UserIcon className="h-4 w-4 text-primary opacity-50" /></div>;
  
  return <img src={src} className={`${className} object-cover`} />;
};

const TeamsTab = ({ teams, chats, user, nextLink, onLoadMore, isLoading }: Props) => {
  console.log(`[TeamsTab] Initialized with ${teams?.length} teams and ${chats?.length} chats for ${user?.displayName}`);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [nextLinkState, setNextLinkState] = useState<string | undefined>(undefined);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [chatFilter, setChatFilter] = useState("");
  const [isLoadingMoreChats, setIsLoadingMoreChats] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);

  const unifiedList = useMemo(() => {
    const list: any[] = [];
    
    // Add real chats
    (chats || []).forEach(c => list.push({ ...c, type: 'chat' }));
    
    // Add teams as fallback or if specifically wanting to show them
    (teams || []).forEach(t => {
      // Avoid duplicates if a team shows up as a chat (though rare in Graph models)
      if (!list.find(item => item.id === t.id)) {
        list.push({
          id: t.id,
          memberName: t.displayName,
          lastMessagePreview: t.description || "Group Team",
          type: 'team',
          messages: []
        });
      }
    });

    return list.filter(item => 
      item.memberName?.toLowerCase().includes(chatFilter.toLowerCase())
    );
  }, [chats, teams, chatFilter]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Sync mobile view with selection
  useEffect(() => {
    if (isMobile && selectedChat) {
      setMobileView("detail");
    }
  }, [selectedChat, isMobile]);

  const filteredChats = chats.filter((c) => {
    const name = c.memberName || "Unknown Chat";
    return name.toLowerCase().includes(chatFilter.toLowerCase());
  });

  const getMockStatus = (name: string) => {
    const statuses = ["Online", "Offline", "Away", "Online"];
    const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return statuses[hash % statuses.length];
  };

  const getMockUnread = (name: string) => {
    const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return hash % 10 > 7 ? hash % 5 + 1 : 0;
  };

  const getMockRecentTime = (name: string) => {
    const times = ["10m", "40m", "Yesterday", "2d", "3h", "1d"];
    const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return times[hash % times.length];
  };

  useEffect(() => {
    if (selectedChat) {
      setActiveMessages(selectedChat.messages || []);
      setNextLinkState(selectedChat.nextLink);
      
      setTimeout(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTo({
            top: scrollContainerRef.current.scrollHeight,
            behavior: "instant"
          });
        }
      }, 50);
    }
  }, [selectedChat]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && nextLinkState && !isLoadingMore) {
          handleLoadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (topSentinelRef.current) observer.observe(topSentinelRef.current);
    return () => observer.disconnect();
  }, [nextLinkState, isLoadingMore, selectedChat]);

  const handleLoadMore = async () => {
    if (!selectedChat || !nextLinkState || isLoadingMore) return;

    setIsLoadingMore(true);
    try {
      const { messages, nextLink: newNextLink } = await fetchChatMessages(
        user.mail,
        selectedChat.id,
        nextLinkState
      );
      
      const prevHeight = scrollContainerRef.current?.scrollHeight || 0;
      setActiveMessages((prev) => [...messages.reverse(), ...prev]);
      setNextLinkState(newNextLink);

      setTimeout(() => {
        if (scrollContainerRef.current) {
          const newHeight = scrollContainerRef.current.scrollHeight;
          scrollContainerRef.current.scrollTop = newHeight - prevHeight;
        }
      }, 0);
    } catch (e) {
      toast.error("Failed to load history");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);
  };

  const ChatList = (
    <div className="flex flex-col h-full bg-card">
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Chats</h2>
          <Button variant="ghost" size="icon" className="h-8 w-8 bg-muted/50 rounded-full">
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search chats"
            value={chatFilter}
            onChange={(e) => setChatFilter(e.target.value)}
            className="pl-9 h-10 bg-muted/40 border-none"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="flex flex-col p-2 space-y-1">
          {isLoading && (
            <div className="space-y-4 p-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <div className="h-10 w-10 bg-muted rounded-xl" />
                  <div className="flex-1 space-y-2">
                     <div className="h-3 w-20 bg-muted rounded" />
                     <div className="h-3 w-full bg-muted/60 rounded" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {!isLoading && unifiedList.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setSelectedChat(item);
                if (isMobile) setMobileView("detail");
              }}
              className={cn(
                "flex items-start gap-3 rounded-xl p-3 text-left transition-all",
                selectedChat?.id === item.id ? "bg-muted shadow-sm" : "hover:bg-muted/40"
              )}
            >
               <div className="relative">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className={cn(
                      "text-[10px] font-bold",
                      item.type === 'team' ? "bg-blue-500/10 text-blue-500" : "bg-primary/5 text-primary"
                    )}>
                      {getInitials(item.memberName)}
                    </AvatarFallback>
                  </Avatar>
                  {item.type === 'chat' && getMockStatus(item.memberName) === "Online" && (
                     <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
                  )}
                  {item.type === 'team' && (
                     <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-blue-500 flex items-center justify-center border-2 border-background">
                       <MessageSquare className="h-2 w-2 text-white" />
                     </div>
                  )}
               </div>
               <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                     <span className="font-bold text-xs truncate">{item.memberName}</span>
                     <span className="text-[10px] text-muted-foreground opacity-70">
                       {item.type === 'chat' ? getMockRecentTime(item.memberName) : "Team"}
                     </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                     <p className="text-[11px] text-muted-foreground truncate opacity-70">
                       {item.lastMessagePreview}
                     </p>
                     {item.type === 'chat' && getMockUnread(item.memberName) > 0 && (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-bold text-white shrink-0">
                          {getMockUnread(item.memberName)}
                        </span>
                     )}
                  </div>
               </div>
            </button>
          ))}
          
          {nextLink && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs text-muted-foreground"
              onClick={async () => {
                setIsLoadingMoreChats(true);
                try {
                  const { chats: newChats, nextLink: newNextLink } = await fetchGraphChatsPage(nextLink, user);
                  if (onLoadMore) onLoadMore(newChats, newNextLink);
                } catch (e) {
                   toast.error("Failed to load chats");
                } finally {
                  setIsLoadingMoreChats(false);
                }
              }}
            >
              {isLoadingMoreChats ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <ChevronRight className="h-3 w-3 mr-2" />}
              Load more
            </Button>
          )}
        </div>
      </ScrollArea>
    </div>
  );

  const ChatDetail = selectedChat ? (
    <div className="flex flex-col h-full bg-background/30">
      <div className="flex items-center justify-between p-3 border-b border-border/50 bg-card">
         <div className="flex items-center gap-3">
            {isMobile && (
              <Button variant="ghost" size="icon" onClick={() => setMobileView("list")} className="h-8 w-8 -ml-2">
                <ChevronLeft className="h-5 w-5" />
              </Button>
            )}
            <div className="relative">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary/5 text-primary text-[10px] font-bold">
                  {getInitials(selectedChat.memberName)}
                </AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border-2 border-background bg-emerald-500" />
            </div>
            <div>
               <div className="font-bold text-xs">{selectedChat.memberName}</div>
               <div className="text-[9px] text-emerald-500 font-medium lowercase">Online</div>
            </div>
         </div>
         <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8"><Video className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
         </div>
      </div>

      <ScrollArea className="flex-1" scrollHideDelay={0}>
        <div ref={scrollContainerRef} className="flex flex-col p-4 sm:p-6 space-y-4 sm:space-y-6">
          <div ref={topSentinelRef} className="h-1" />
          {isLoadingMore && (
            <div className="flex justify-center p-2"><Loader2 className="h-4 w-4 animate-spin opacity-30" /></div>
          )}

          {activeMessages.map((msg) => {
            const isSelf = msg.senderName === "Compass Admin" || (selectedChat?.memberName && msg.senderName !== selectedChat.memberName);
            return (
              <div key={msg.id} className={cn("flex flex-col", isSelf ? "items-end" : "items-start")}>
                <div className="flex items-end gap-3 max-w-[95%] lg:max-w-[90%]">
                  {!isSelf && (
                    <Avatar className="h-6 w-6 sm:h-8 sm:w-8 mb-1">
                      <AvatarFallback className="bg-primary/10 text-primary text-[8px] sm:text-[10px] font-black">
                        {getInitials(selectedChat.memberName)}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div className="relative group/bubble">
                    <div className={cn(
                      "px-4 py-2.5 sm:px-6 sm:py-4 rounded-2xl text-[12px] sm:text-[14px] leading-relaxed shadow-sm break-all whitespace-pre-wrap transition-all",
                      isSelf 
                         ? "bg-zinc-900 dark:bg-primary/90 text-white dark:text-primary-foreground rounded-br-none border border-white/5" 
                         : "bg-muted text-card-foreground rounded-bl-none border border-border/50",
                      // Detect code/config snippets and use monospace
                      (msg.content.includes("=") || msg.content.includes("{") || msg.content.length > 200) && "font-mono text-[11px] sm:text-[12px] opacity-90 tracking-tight"
                    )}>
                       {msg.content}
                       {msg.attachments?.map((att) => (
                          <div key={att.id} className="mt-2 rounded-lg overflow-hidden border border-border/20 cursor-pointer" onClick={() => att.contentUrl && downloadFile(att.contentUrl, att.name || "file")}>
                             <div className="flex items-center gap-2 p-2 bg-background/20">
                                <FolderOpen className="h-3.5 w-3.5 opacity-60" />
                                <span className="text-[10px] truncate">{att.name}</span>
                             </div>
                          </div>
                       ))}
                    </div>
                    {msg.content.length > 50 && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className={cn(
                          "absolute top-2 h-7 w-7 opacity-0 group-hover/bubble:opacity-100 transition-opacity rounded-lg bg-background/20 backdrop-blur-md",
                          isSelf ? "-left-10" : "-right-10"
                        )}
                        onClick={() => {
                          navigator.clipboard.writeText(msg.content);
                          toast.success("Content copied");
                        }}
                      >
                        <CheckCheck className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
                <div className="mt-1 px-1 text-[9px] text-muted-foreground opacity-50">
                   {msg.createdDateTime ? format(new Date(msg.createdDateTime), "h:mm a") : ""}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-border/50 bg-background/50 backdrop-blur-md">
         <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 bg-muted/20 border border-border/40 rounded-2xl p-1.5 focus-within:ring-1 focus-within:ring-primary/20 transition-all">
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground shrink-0 hover:bg-transparent">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Textarea 
                  placeholder="Review-only mode enabled..."
                  className="flex-1 min-h-[38px] max-h-[120px] bg-transparent border-none focus-visible:ring-0 resize-none py-2 text-[13px] leading-tight"
                  readOnly
                />
                <Button size="icon" className="h-9 w-9 rounded-xl shrink-0 opacity-50 cursor-not-allowed" onClick={() => toast.info("Directory is in Read-Only mode")}>
                   <Send className="h-4 w-4" />
                </Button>
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">Live Intelligence Feed • View Only</p>
            </div>
         </div>
      </div>
    </div>
  ) : (
     <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-20 gap-4">
        <MessageSquare className="h-12 w-12" />
        <p className="font-medium">Select a chat</p>
     </div>
  );

  return (
    <Card className="border-border shadow-md bg-card overflow-hidden h-[800px] rounded-2xl">
      {isMobile ? (
         mobileView === "list" ? ChatList : ChatDetail
      ) : (
        <ResizablePanelGroup direction="horizontal" className="h-full">
          <ResizablePanel defaultSize={30} minSize={25} maxSize={40}>{ChatList}</ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={70}>{ChatDetail}</ResizablePanel>
        </ResizablePanelGroup>
      )}
    </Card>
  );
};


export default TeamsTab;
