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
  ChevronRight
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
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
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);

  const filteredChats = chats.filter((c) => c.memberName.toLowerCase().includes(chatFilter.toLowerCase()));

  // Mock data generators for visual fidelity with mockup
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
    const times = ["10 minutes", "40 minutes", "Yesterday", "13 days", "2 days", "3 hours", "1 day"];
    const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return times[hash % times.length];
  };

  // Sync messages when selectedChat changes
  useEffect(() => {
    if (selectedChat) {
      setActiveMessages(selectedChat.messages || []);
      setNextLinkState(selectedChat.nextLink);
      
      // Auto-scroll to bottom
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

  // Infinite scroll-up observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && nextLinkState && !isLoadingMore) {
          handleLoadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (topSentinelRef.current) {
      observer.observe(topSentinelRef.current);
    }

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
      toast.error("Failed to load more history");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const scrollToBottom = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);
  };

  return (
    <Card className="border-border shadow-lg bg-card overflow-hidden h-[800px]">
      <ResizablePanelGroup direction="horizontal" className="h-full">
        {/* Left Pane: Chats List */}
        <ResizablePanel defaultSize={30} minSize={25} maxSize={40} className="bg-card">
          <div className="flex flex-col h-full border-r border-border/50">
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold tracking-tight">Chats</h2>
                <Button variant="ghost" size="icon" className="h-10 w-10 bg-muted/50 rounded-full">
                  <Plus className="h-5 w-5" />
                </Button>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Chats search..."
                  value={chatFilter}
                  onChange={(e) => setChatFilter(e.target.value)}
                  className="pl-9 h-11 bg-muted/40 border-none focus-visible:ring-1 focus-visible:ring-primary/20"
                />
              </div>
            </div>

            <ScrollArea className="flex-1">
              <div className="flex flex-col p-2 space-y-1">
                {filteredChats.map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => setSelectedChat(chat)}
                    className={`flex items-start gap-4 rounded-xl p-4 text-left transition-all hover:bg-muted/40 ${
                      selectedChat?.id === chat.id ? "bg-muted shadow-sm" : ""
                    }`}
                  >
                     <div className="relative">
                        <Avatar className="h-12 w-12 border border-border/50">
                          <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">
                            {getInitials(chat.memberName)}
                          </AvatarFallback>
                        </Avatar>
                        {getMockStatus(chat.memberName) === "Online" && (
                           <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-card bg-emerald-500" />
                        )}
                     </div>
                     <div className="flex flex-col flex-1 min-w-0 gap-1 mt-0.5">
                        <div className="flex items-center justify-between">
                           <span className="font-bold text-sm truncate">{chat.memberName}</span>
                           <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                             {getMockRecentTime(chat.memberName)}
                           </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                           <p className="text-xs text-muted-foreground truncate leading-relaxed">
                             {chat.lastMessagePreview}
                           </p>
                           {getMockUnread(chat.memberName) > 0 && (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white shrink-0">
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
                    className="m-2 text-xs text-muted-foreground"
                    onClick={async () => {
                      setIsLoadingMoreChats(true);
                      try {
                        const { chats: newChats, nextLink: newNextLink } = await fetchGraphChatsPage(nextLink, user);
                        if (onLoadMore) onLoadMore(newChats, newNextLink);
                      } catch (e) {
                         toast.error("Failed to load more chats");
                      } finally {
                        setIsLoadingMoreChats(false);
                      }
                    }}
                  >
                    {isLoadingMoreChats ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <ChevronRight className="h-3 w-3 mr-2" />}
                    Load more chats
                  </Button>
                )}
              </div>
            </ScrollArea>
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* Right Pane: Conversation History */}
        <ResizablePanel defaultSize={70} className="bg-card">
          {selectedChat ? (
            <div className="flex flex-col h-full bg-background/30">
              {/* Chat Header */}
              <div className="flex items-center justify-between p-4 border-b border-border/50 bg-card">
                 <div className="flex items-center gap-3">
                    <div className="relative">
                      <Avatar className="h-10 w-10 border border-border/50">
                        <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold font-mono">
                          {getInitials(selectedChat.memberName)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
                    </div>
                    <div>
                       <div className="font-bold text-sm leading-tight">{selectedChat.memberName}</div>
                       <div className="text-[10px] text-emerald-500 font-medium">Online</div>
                    </div>
                 </div>
                 <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg border border-border/20 shadow-sm"><Video className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg border border-border/20 shadow-sm"><Phone className="h-4 w-4" /></Button>
                    <Separator orientation="vertical" className="h-6 mx-1 opacity-20" />
                    <Button variant="ghost" size="icon" className="h-9 w-9"><MoreHorizontal className="h-4 w-4" /></Button>
                 </div>
              </div>

              {/* Messages Body */}
              <ScrollArea className="flex-1" scrollHideDelay={0}>
                <div 
                  ref={scrollContainerRef}
                   className="flex flex-col p-6 space-y-6"
                >
                  {/* Invisible sentinel for scroll-up pagination */}
                  <div ref={topSentinelRef} className="h-1" />

                  {isLoadingMore && (
                    <div className="flex justify-center p-2">
                       <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  )}

                  {activeMessages.map((msg, idx) => {
                    const isSelf = msg.senderName === "Compass Admin" || (selectedChat?.memberName && msg.senderName !== selectedChat.memberName);
                    return (
                      <div key={msg.id} className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}>
                        <div className={`flex items-end gap-2 max-w-[70%]`}>
                          {!isSelf && (
                             <Avatar className="h-6 w-6 hidden sm:flex shrink-0">
                               <AvatarFallback className="text-[8px]">{getInitials(msg.senderName)}</AvatarFallback>
                             </Avatar>
                          )}
                          <div className={`relative px-4 py-3 rounded-2xl text-[13px] leading-relaxed shadow-sm ${
                             isSelf 
                               ? "bg-primary text-primary-foreground rounded-br-none" 
                               : "bg-muted text-card-foreground rounded-bl-none border border-border/30"
                          }`}>
                             {msg.content}
                             
                             {/* Chat Attachments */}
                             {msg.attachments?.map((att) => {
                                const isImage = (att.contentType && att.contentType.startsWith("image/")) || !!att.name?.match(/\.(jpg|jpeg|png|gif|webp)$/i);
                                return (
                                  <div 
                                    key={att.id} 
                                    className="mt-3 overflow-hidden rounded-lg cursor-pointer"
                                    onClick={() => att.contentUrl && downloadFile(att.contentUrl, att.name || "file")}
                                  >
                                    {isImage ? (
                                      <AuthenticatedImage url={att.contentUrl || ""} className="max-h-[300px] w-full rounded border border-white/10" />
                                    ) : (
                                      <div className="flex items-center gap-3 p-3 bg-background/10 border border-white/5 rounded">
                                        <FolderOpen className="h-5 w-5 opacity-70" />
                                        <span className="text-xs font-medium truncate">{att.name}</span>
                                      </div>
                                    )}
                                  </div>
                                );
                             })}
                          </div>
                        </div>
                        <div className={`flex items-center gap-1.5 mt-2 px-1 text-[10px] text-muted-foreground`}>
                           {msg.createdDateTime && format(new Date(msg.createdDateTime), "h:mm a")}
                           {isSelf && <CheckCheck className="h-3 w-3 text-emerald-500" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>

              {/* Message Input Footer */}
              <div className="p-4 border-t border-border/50 bg-card">
                 <div className="flex flex-col gap-3">
                    <div className="flex items-end gap-2 bg-muted/30 border border-border/40 rounded-xl p-2 px-4 focus-within:bg-muted/50 transition-colors">
                        <Textarea 
                          placeholder="Enter message..."
                          className="flex-1 min-h-[44px] max-h-[120px] bg-transparent border-none focus-visible:ring-0 resize-none py-2.5 text-sm"
                        />
                        <div className="flex items-center gap-1 pb-1">
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-primary"><Smile className="h-5 w-5" /></Button>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-primary"><Paperclip className="h-5 w-5" /></Button>
                          <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-primary"><Mic className="h-5 w-5" /></Button>
                          <Button size="icon" className="h-10 w-10 rounded-xl ml-2 shadow-lg" onClick={() => toast.success("Feature is currently View-Only in Admin Context")}>
                             <Send className="h-5 w-5" />
                          </Button>
                        </div>
                    </div>
                    <div className="flex justify-center">
                       <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold opacity-60">Admin Read-Only Context</p>
                    </div>
                 </div>
              </div>
            </div>
          ) : (
             <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-30 gap-4">
                <MessageSquare className="h-16 w-16" strokeWidth={1} />
                <p className="font-medium text-lg">Select a conversation to begin</p>
             </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </Card>
  );
};

export default TeamsTab;
