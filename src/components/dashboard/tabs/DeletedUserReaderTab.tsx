"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Loader2, Search, ShieldCheck, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  fetchDeletedUserSingleChat,
  searchDeletedUserTeamsMessages,
} from "@/services/deleted-user-teams";
import type { TeamsGlobalSearchResult } from "@/lib/deleted-user-recovery";
import { Chat, GraphUser } from "@/types/user";

const TeamsTab = dynamic(() => import("@/components/dashboard/tabs/TeamsTab"), { ssr: false });

const DEFAULT_DELETED_USER_UPN = "vishnu.vishwakarma@wpsgp.com";
const DEFAULT_DELETED_USER_ID = "e82a4ce8-3ecc-4090-9d4d-0b28706f78c1";

const QUICK_SEARCHES = [
  "supabase",
  "DATABASE_URL DIRECT_URL",
  "postgresql pooler",
  "VITE_TEAMS",
  ".env",
];

export default function DeletedUserReaderTab() {
  const [deletedUserUpn, setDeletedUserUpn] = useState(DEFAULT_DELETED_USER_UPN);
  const [deletedUserId, setDeletedUserId] = useState(DEFAULT_DELETED_USER_ID);
  const [searchQuery, setSearchQuery] = useState("supabase DATABASE_URL");
  const [selfChatOnly, setSelfChatOnly] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpeningChat, setIsOpeningChat] = useState(false);
  const [searchStats, setSearchStats] = useState<{ pages: number; scanned: number } | null>(null);
  const [results, setResults] = useState<TeamsGlobalSearchResult[]>([]);
  const [teamsUser, setTeamsUser] = useState<GraphUser | null>(null);
  const [teamsChats, setTeamsChats] = useState<Chat[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | undefined>();
  const [highlightMessageId, setHighlightMessageId] = useState<string | undefined>();
  const [errors, setErrors] = useState<string[]>([]);

  const runSearch = async (query = searchQuery) => {
    if (!query.trim()) {
      toast.error("Enter a search term");
      return;
    }

    setIsSearching(true);
    setResults([]);
    setSearchStats(null);
    setTeamsUser(null);
    setTeamsChats([]);
    setSelectedChatId(undefined);
    setHighlightMessageId(undefined);
    setErrors([]);

    try {
      const data = await searchDeletedUserTeamsMessages({
        deletedUserId,
        deletedUserUpn,
        query,
        selfChatOnly,
      });

      setResults(data.results);
      setSearchStats({ pages: data.pagesScanned, scanned: data.messagesScanned });
      setErrors(data.errors);

      if (data.results.length === 0) {
        toast.info("No matches found", {
          description: selfChatOnly
            ? "Try turning off self-chat only to search all chats."
            : "Try terms like supabase, DATABASE_URL, DIRECT_URL, or postgresql.",
        });
      } else {
        toast.success(`Found ${data.results.length} match(es)`, {
          description: `Scanned ${data.messagesScanned} messages across ${data.pagesScanned} pages.`,
        });
      }
    } catch (error: unknown) {
      toast.error("Search failed", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const openResultInTeams = async (result: TeamsGlobalSearchResult) => {
    setIsOpeningChat(true);
    setSelectedChatId(result.chatId);
    setHighlightMessageId(result.messageId);

    try {
      const data = await fetchDeletedUserSingleChat({
        deletedUserId,
        deletedUserUpn,
        chatId: result.chatId,
      });

      setTeamsUser(data.user);
      setTeamsChats(
        data.chats.map(({ isSelfChat, ...chat }) => ({
          ...chat,
          memberName: isSelfChat ? `${data.user.displayName} (You)` : chat.memberName,
        })),
      );
      setErrors(data.errors);
    } catch (error: unknown) {
      toast.error("Failed to open chat", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setIsOpeningChat(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Card className="border-primary/30">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Global Teams Search</CardTitle>
              <CardDescription>
                Search all recovered chats for env variables, secrets, or notes you sent yourself.
                Read-only — nothing is changed in Azure.
              </CardDescription>
            </div>
            <Badge variant="outline" className="gap-1 shrink-0">
              <ShieldCheck className="h-3 w-3" />
              GET only
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="deleted-upn">Deleted user UPN</Label>
              <Input
                id="deleted-upn"
                value={deletedUserUpn}
                onChange={(event) => setDeletedUserUpn(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deleted-id">Deleted user object ID</Label>
              <Input
                id="deleted-id"
                value={deletedUserId}
                onChange={(event) => setDeletedUserId(event.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="global-search">Search all Teams messages</Label>
            <div className="flex gap-2">
              <Input
                id="global-search"
                placeholder="e.g. supabase DATABASE_URL DIRECT_URL postgresql"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && runSearch()}
              />
              <Button onClick={() => runSearch()} disabled={isSearching} className="shrink-0">
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Space-separated terms match any message containing those words. First search may take 30–90 seconds.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_SEARCHES.map((term) => (
              <Button
                key={term}
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  setSearchQuery(term);
                  runSearch(term);
                }}
                disabled={isSearching}
              >
                {term}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="self-chat-only"
              checked={selfChatOnly}
              onCheckedChange={setSelfChatOnly}
            />
            <Label htmlFor="self-chat-only">Self-chat only (You)</Label>
          </div>

          {searchStats && (
            <p className="text-xs text-muted-foreground">
              Scanned {searchStats.scanned} messages across {searchStats.pages} Graph pages.
            </p>
          )}

          {errors.length > 0 && (
            <div className="text-xs text-amber-600 space-y-1">
              {errors.map((error) => (
                <div key={error}>{error}</div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card className="border-border/40">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <MessageSquareText className="h-4 w-4" />
              Search results ({results.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-72">
              <div className="space-y-2 pr-4">
                {results.map((result) => (
                  <button
                    key={`${result.chatId}-${result.messageId}`}
                    type="button"
                    onClick={() => openResultInTeams(result)}
                    disabled={isOpeningChat}
                    className="w-full text-left rounded-xl border border-border/40 p-4 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge variant={result.isSelfChat ? "default" : "secondary"}>
                        {result.chatLabel}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {format(new Date(result.createdDateTime), "MMM d, yyyy h:mm a")}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {result.senderName}
                      </span>
                    </div>
                    <p className="text-sm line-clamp-4 whitespace-pre-wrap break-all">
                      {result.content || "(empty message)"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {result.matchedTerms.map((term) => (
                        <Badge key={term} variant="outline" className="text-[10px]">
                          {term}
                        </Badge>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {teamsUser && teamsChats.length > 0 && (
        <TeamsTab
          teams={[]}
          chats={teamsChats}
          user={teamsUser}
          readOnly
          useDeletedUserObjectId
          initialChatId={selectedChatId}
          highlightMessageId={highlightMessageId}
        />
      )}
    </div>
  );
}
