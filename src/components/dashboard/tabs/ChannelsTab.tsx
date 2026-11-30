import React, { useState, useEffect } from "react";
import { Team, Channel, GraphUser, ChatMessage } from "@/types/user";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Hash, Users, MessageSquare, ChevronRight, RefreshCw, Loader2 } from "lucide-react";
import { fetchTeamChannels, fetchChannelMessages, fetchChannelHostedContent, fetchGraphImage } from "@/services/microsoft-graph";
import { format } from "date-fns";
import { toast } from "sonner";

interface Props {
  teams: Team[];
  user: GraphUser;
}

const HostedChannelImage = ({ teamId, channelId, messageId, contentId }: { teamId: string; channelId: string; messageId: string; contentId: string }) => {
  const [src, setSrc] = useState<string>("");
  useEffect(() => {
    fetchChannelHostedContent(teamId, channelId, messageId, contentId).then(url => url && setSrc(url));
  }, [teamId, channelId, messageId, contentId]);

  if (!src) return <div className="h-24 w-full animate-pulse bg-black/5 rounded-xl flex items-center justify-center"><Loader2 className="h-4 w-4 animate-spin opacity-10" /></div>;
  return <img src={src} className="max-w-full rounded-xl shadow-sm border border-white/10" alt="Inline" />;
};

const AttachmentImage = ({ url }: { url: string }) => {
  const [src, setSrc] = useState<string>("");
  useEffect(() => {
    fetchGraphImage(url).then(setSrc).catch(() => {});
  }, [url]);

  if (!src) return <div className="h-24 w-full animate-pulse bg-black/5 rounded-xl flex items-center justify-center"><Loader2 className="h-4 w-4 animate-spin opacity-10" /></div>;
  return <img src={src} className="max-w-full rounded-xl shadow-sm border border-white/10" alt="Attachment" />;
};

const ChannelsTab = ({ teams, user }: Props) => {
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [nextLinkState, setNextLinkState] = useState<string | undefined>(undefined);
  const [isLoadingChannels, setIsLoadingChannels] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const topSentinelRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedTeam) {
      const loadChannels = async () => {
        setIsLoadingChannels(true);
        setError(null);
        setSelectedChannel(null);
        setMessages([]);
        setNextLinkState(undefined);
        try {
          const fetchedChannels = await fetchTeamChannels(selectedTeam.id);
          setChannels(fetchedChannels);
          if (fetchedChannels.length > 0) {
            setSelectedChannel(fetchedChannels[0]);
          }
        } catch (e: any) {
          setError(e.message || "Failed to load channels");
          toast.error("Failed to load channels");
        } finally {
          setIsLoadingChannels(false);
        }
      };
      loadChannels();
    }
  }, [selectedTeam]);

  useEffect(() => {
    if (selectedTeam && selectedChannel) {
      const loadMessages = async () => {
        setIsLoadingMessages(true);
        setError(null);
        setMessages([]);
        setNextLinkState(undefined);
        try {
          const { messages: fetchedMessages, nextLink } = await fetchChannelMessages(selectedTeam.id, selectedChannel.id);
          setMessages([...fetchedMessages].reverse());
          setNextLinkState(nextLink);
          // Scroll to bottom
          setTimeout(() => {
            const viewport = scrollContainerRef.current?.querySelector('[data-radix-scroll-area-viewport]');
            if (viewport) viewport.scrollTop = viewport.scrollHeight;
          }, 100);
        } catch (e: any) {
          console.error("Failed to load channel messages", e);
          setError(e.message || "Failed to load messages");
        } finally {
          setIsLoadingMessages(false);
        }
      };
      loadMessages();
    }
  }, [selectedTeam, selectedChannel]);

  const handleLoadMore = async () => {
    if (!selectedTeam || !selectedChannel || !nextLinkState || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const firstMsgId = messages[0]?.id;
      const { messages: fetchedMessages, nextLink } = await fetchChannelMessages(selectedTeam.id, selectedChannel.id, nextLinkState);
      
      setMessages((prev) => [...fetchedMessages.reverse(), ...prev]);
      setNextLinkState(nextLink);

      // Preserve scroll position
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
      if (e.isIntersecting && nextLinkState && !isLoadingMore && !isLoadingMessages) handleLoadMore();
    }, { threshold: 0.1 });
    if (topSentinelRef.current) observer.observe(topSentinelRef.current);
    return () => observer.disconnect();
  }, [nextLinkState, isLoadingMore, isLoadingMessages]);

  const getInitials = (name: string | undefined | null) => {
    if (!name) return "??";
    return name.split(" ").filter(Boolean).map(n => n[0]).join("").toUpperCase().substring(0, 2);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[800px]">
      {/* Teams List */}
      <Card className="lg:col-span-3 border-border bg-card/50 backdrop-blur-sm overflow-hidden flex flex-col">
        <CardHeader className="py-4 border-b border-border/50">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" /> Joined Teams
          </CardTitle>
        </CardHeader>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {teams.map((team) => (
              <button
                key={team.id}
                onClick={() => setSelectedTeam(team)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all hover:bg-muted/50 ${selectedTeam?.id === team.id ? "bg-muted shadow-sm ring-1 ring-border" : ""}`}
              >
                <Avatar className="h-8 w-8 border border-border/50">
                  <AvatarFallback className="bg-primary/5 text-primary text-[10px] font-bold">
                    {getInitials(team.displayName)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs truncate">{team.displayName || "Unknown Team"}</div>
                </div>
                <ChevronRight className={`h-3 w-3 text-muted-foreground transition-transform ${selectedTeam?.id === team.id ? "rotate-90" : ""}`} />
              </button>
            ))}
          </div>
        </ScrollArea>
      </Card>

      {/* Channels List */}
      <Card className="lg:col-span-3 border-border bg-card/50 backdrop-blur-sm overflow-hidden flex flex-col">
        <CardHeader className="py-4 border-b border-border/50">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Hash className="h-4 w-4 text-primary" /> Channels
          </CardTitle>
        </CardHeader>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {!selectedTeam ? (
              <div className="flex flex-col items-center justify-center p-8 opacity-50 text-center">
                <Users className="h-8 w-8 mb-2" />
                <p className="text-[10px] font-medium">Select a team to see its channels</p>
              </div>
            ) : isLoadingChannels ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-5 w-5 animate-spin text-primary/50" />
              </div>
            ) : channels.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground p-8">No channels found.</p>
            ) : (
              channels.map((channel) => (
                <button
                  key={channel.id}
                  onClick={() => setSelectedChannel(channel)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all hover:bg-muted/50 ${selectedChannel?.id === channel.id ? "bg-muted shadow-sm ring-1 ring-border text-primary" : "text-muted-foreground"}`}
                >
                  <Hash className="h-4 w-4 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-xs truncate">{channel.displayName || "General"}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </Card>

      {/* Messages View */}
      <Card className="lg:col-span-6 border-border bg-card/50 backdrop-blur-sm overflow-hidden flex flex-col">
        <CardHeader className="py-4 border-b border-border/50 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary" /> 
              {selectedChannel ? `# ${selectedChannel.displayName}` : "Messages"}
            </CardTitle>
            {selectedChannel?.description && (
              <CardDescription className="text-[10px] mt-0.5 truncate max-w-[300px]">
                {selectedChannel.description}
              </CardDescription>
            )}
          </div>
        </CardHeader>
        <ScrollArea className="flex-1" ref={scrollContainerRef}>
          <div className="p-6 space-y-6">
            {!selectedChannel ? (
              <div className="flex flex-col items-center justify-center h-full p-20 opacity-30 text-center">
                <MessageSquare className="h-12 w-12 mb-4" />
                <h3 className="text-lg font-bold">No Channel Selected</h3>
                <p className="text-xs">Pick a channel to see the conversation history.</p>
              </div>
            ) : isLoadingMessages ? (
              <div className="flex flex-col items-center justify-center p-20 gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
                <p className="text-xs text-muted-foreground animate-pulse">Loading messages...</p>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center p-20 gap-4 text-center">
                <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
                  <RefreshCw className="h-6 w-6 text-destructive" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-destructive">Failed to load messages</h3>
                  <p className="text-[10px] text-muted-foreground max-w-[250px]">
                    {error.includes("ChannelMessage.Read.All") 
                      ? "The application requires 'ChannelMessage.Read.All' permissions to view channel history. Please grant this in Azure AD."
                      : error}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => {
                  setError(null);
                  if (selectedTeam && selectedChannel) {
                    fetchChannelMessages(selectedTeam.id, selectedChannel.id)
                      .then(({ messages }) => setMessages(messages.reverse()))
                      .catch(e => setError(e.message));
                  }
                }} className="h-8 text-[10px]">
                  Retry Fetch
                </Button>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-20 opacity-30 text-center">
                <RefreshCw className="h-12 w-12 mb-4" />
                <h3 className="text-lg font-bold">No Messages Found</h3>
                <p className="text-xs">This channel might be empty or restricted.</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div ref={topSentinelRef} className="h-1" />
                {isLoadingMore && <div className="flex justify-center p-4"><Loader2 className="h-4 w-4 animate-spin text-primary opacity-50" /></div>}
                
                {messages.map((msg) => (
                  <div key={msg.id} id={`msg-${msg.id}`} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-primary">{msg.senderName}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {format(new Date(msg.createdDateTime), "MMM d, HH:mm")}
                      </span>
                    </div>
                    <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                      
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
                          {msg.attachments.map((at, atIdx) => (
                            <div key={`${at.id}-${atIdx}`} className="flex flex-col gap-2">
                              {(at as any).isHosted && (at as any).hostedInfo ? (
                                <HostedChannelImage 
                                  teamId={(at as any).hostedInfo.teamId} 
                                  channelId={(at as any).hostedInfo.channelId} 
                                  messageId={(at as any).hostedInfo.messageId} 
                                  contentId={(at as any).hostedInfo.contentId} 
                                />
                              ) : at.contentType?.startsWith('image/') && at.contentUrl ? (
                                <AttachmentImage url={at.contentUrl} />
                              ) : (
                                <div className="flex items-center gap-3 p-2 rounded-xl bg-black/10 border border-white/5">
                                  <Hash className="h-4 w-4 opacity-70" />
                                  <div className="flex-1 min-w-0">
                                    <div className="text-[11px] font-bold truncate">{at.name || "Attachment"}</div>
                                    <div className="text-[9px] opacity-50 uppercase font-black">{at.contentType?.split('/')[1] || "file"}</div>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
};

export default ChannelsTab;
