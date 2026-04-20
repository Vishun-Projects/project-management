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

const TeamsTab = ({ chats, user, nextLink, onLoadMore }: Props) => {
  const [selectedChat, setSelectedChat] = useState<Chat | null>(chats[0] || null);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [nextLinkState, setNextLinkState] = useState<string | undefined>(undefined);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [chatFilter, setChatFilter] = useState("");
  const [isLoadingMoreChats, setIsLoadingMoreChats] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Auto-select first chat when data arrives
  useEffect(() => {
    if (chats.length > 0 && !selectedChat) {
      setSelectedChat(chats[0]);
    }
  }, [chats, selectedChat]);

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
          {filteredChats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => {
                setSelectedChat(chat);
                if (isMobile) setMobileView("detail");
              }}
              className={cn(
                "flex items-start gap-3 rounded-xl p-3 text-left transition-all",
                selectedChat?.id === chat.id ? "bg-muted shadow-sm" : "hover:bg-muted/40"
              )}
            >
               <div className="relative">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/5 text-primary text-[10px] font-bold">
                      {getInitials(chat.memberName)}
                    </AvatarFallback>
                  </Avatar>
                  {getMockStatus(chat.memberName) === "Online" && (
                     <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
                  )}
               </div>
               <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                     <span className="font-bold text-xs truncate">{chat.memberName}</span>
                     <span className="text-[10px] text-muted-foreground opacity-70">
                       {getMockRecentTime(chat.memberName)}
                     </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                     <p className="text-[11px] text-muted-foreground truncate opacity-70">
                       {chat.lastMessagePreview}
                     </p>
                     {getMockUnread(chat.memberName) > 0 && (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[9px] font-bold text-white shrink-0">
                          {getMockUnread(chat.memberName)}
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
                <div className="flex items-end gap-2 max-w-[85%] sm:max-w-[70%]">
                  <div className={cn(
                    "px-3 py-2 sm:px-4 sm:py-3 rounded-2xl text-xs sm:text-[13px] leading-relaxed shadow-sm",
                    isSelf 
                       ? "bg-primary text-primary-foreground rounded-br-none" 
                       : "bg-muted text-card-foreground rounded-bl-none border border-border/50"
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
                </div>
                <div className="mt-1 px-1 text-[9px] text-muted-foreground opacity-50">
                   {msg.createdDateTime ? format(new Date(msg.createdDateTime), "h:mm a") : ""}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <div className="p-3 sm:p-4 border-t border-border/50 bg-card">
         <div className="flex flex-col gap-2">
            <div className="flex items-end gap-2 bg-muted/30 border border-border/40 rounded-xl p-1.5 focus-within:bg-muted/50 transition-colors">
                <Textarea 
                  placeholder="Type a message..."
                  className="flex-1 min-h-[40px] max-h-[100px] bg-transparent border-none focus-visible:ring-0 resize-none text-xs sm:text-sm"
                />
                <Button size="icon" className="h-9 w-9 rounded-lg shrink-0" onClick={() => toast.success("Read-Only")}>
                   <Send className="h-4 w-4" />
                </Button>
            </div>
            <p className="text-[8px] text-center text-muted-foreground uppercase tracking-widest opacity-40">View-Only Mode</p>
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
