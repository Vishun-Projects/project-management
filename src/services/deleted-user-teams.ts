import { ChatMessage } from "@/types/user";
import type { TeamsGlobalSearchResult } from "@/lib/deleted-user-recovery";

export async function searchDeletedUserTeamsMessages(options: {
  deletedUserId: string;
  deletedUserUpn: string;
  query: string;
  selfChatOnly?: boolean;
}) {
  const params = new URLSearchParams({
    q: options.query,
    deletedUserId: options.deletedUserId,
    deletedUserUpn: options.deletedUserUpn,
    maxPages: "100",
    maxResults: "50",
    selfChatOnly: String(Boolean(options.selfChatOnly)),
  });

  const response = await fetch(
    `/api/enterprise/teams/deleted-user-search?${params.toString()}`,
  );
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Search failed");
  }

  return data as {
    readOnly: true;
    query: string;
    terms: string[];
    results: TeamsGlobalSearchResult[];
    pagesScanned: number;
    messagesScanned: number;
    errors: string[];
  };
}

export async function fetchDeletedUserTeamsUi(options: {
  deletedUserId: string;
  deletedUserUpn: string;
}) {
  const params = new URLSearchParams({
    format: "teams-ui",
    deletedUserId: options.deletedUserId,
    deletedUserUpn: options.deletedUserUpn,
    maxMessagesPerChat: "500",
    maxChatPages: "20",
  });

  const response = await fetch(
    `/api/enterprise/teams/deleted-user-export?${params.toString()}`,
  );
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Failed to load deleted user Teams data");
  }

  return data as {
    readOnly: true;
    user: import("@/types/user").GraphUser;
    chats: Array<import("@/types/user").Chat & { isSelfChat?: boolean }>;
    errors: string[];
  };
}

export async function fetchDeletedUserSingleChat(options: {
  deletedUserId: string;
  deletedUserUpn: string;
  chatId: string;
}) {
  const params = new URLSearchParams({
    deletedUserId: options.deletedUserId,
    deletedUserUpn: options.deletedUserUpn,
    chatId: options.chatId,
  });

  const response = await fetch(
    `/api/enterprise/teams/deleted-user-search?${params.toString()}`,
  );
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Failed to load chat");
  }

  return data as {
    readOnly: true;
    user: import("@/types/user").GraphUser;
    chats: Array<import("@/types/user").Chat & { isSelfChat?: boolean }>;
    errors: string[];
  };
}

export async function fetchDeletedUserChatMessagesPage(options: {
  deletedUserId: string;
  chatId: string;
  nextLink?: string;
}): Promise<{ messages: ChatMessage[]; nextLink?: string }> {
  const params = new URLSearchParams({
    deletedUserId: options.deletedUserId,
    chatId: options.chatId,
  });

  if (options.nextLink) {
    params.set("nextLink", options.nextLink);
  }

  const response = await fetch(
    `/api/enterprise/teams/deleted-user-chats/messages?${params.toString()}`,
  );
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Failed to load chat messages");
  }

  return data;
}
