import { getAzureAccessToken } from "@/app/actions";
import type { ChatMessage } from "@/types/user";

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

const DEFAULT_DELETED_USER_ID = "e82a4ce8-3ecc-4090-9d4d-0b28706f78c1";
const DEFAULT_DELETED_USER_UPN = "vishnu.vishwakarma@wpsgp.com";

function stripHtml(html: string) {
  if (!html) return "";
  return html.replace(/<[^>]*>?/gm, "").trim();
}

function envValue(key: string): string | undefined {
  const raw = process.env[key];
  if (!raw) return undefined;
  return raw.replace(/^['"]|['"]$/g, "").trim();
}

/** Read-only Graph GET requests only — no Azure mutations. */
async function graphGet<T = unknown>(
  endpoint: string,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  const tokenData = await getAzureAccessToken();
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${GRAPH_BASE}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/json",
      ...extraHeaders,
    },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`Graph ${response.status} for ${endpoint}: ${errorText}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

export interface DeletedDirectoryUser {
  id: string;
  displayName?: string;
  userPrincipalName?: string;
  mail?: string;
  deletedDateTime?: string;
  jobTitle?: string;
  officeLocation?: string;
  mobilePhone?: string;
  givenName?: string;
  surname?: string;
}

export interface RecoveredChatMessage {
  id: string;
  chatId: string;
  sourceUser: string;
  senderName: string;
  content: string;
  createdDateTime: string;
}

export interface DeletedUserRecoveryReport {
  generatedAt: string;
  readOnly: true;
  deletedUser: DeletedDirectoryUser | null;
  deletedUserLookupErrors: string[];
  channelMessages: Array<{
    id: string;
    senderName: string;
    content: string;
    createdDateTime: string;
  }>;
  channelMessageCount: number;
  participantChats: Array<{
    participantEmail: string;
    chatId: string;
    chatType?: string;
    topic?: string | null;
    memberNames: string[];
    messageCount: number;
    messages: RecoveredChatMessage[];
    error?: string;
  }>;
  participantScanErrors: string[];
  selfChats: Array<{
    chatId: string;
    chatType?: string;
    label: string;
    messageCount: number;
    messages: RecoveredChatMessage[];
    error?: string;
  }>;
  deletedUserChats: Array<{
    chatId: string;
    chatType?: string;
    label: string;
    memberNames: string[];
    isSelfChat: boolean;
    messageCount: number;
    messages: RecoveredChatMessage[];
    error?: string;
  }>;
  summary: {
    channelMessagesFound: number;
    participantChatsFound: number;
    participantMessagesFound: number;
    selfChatsFound: number;
    selfChatMessagesFound: number;
    deletedUserChatsFound: number;
    deletedUserChatMessagesFound: number;
  };
}

type GraphChat = {
  id: string;
  chatType?: string;
  topic?: string | null;
  members?: Array<{ userId?: string; email?: string; displayName?: string }>;
};

function isSelfChat(chat: GraphChat, deletedUserId: string): boolean {
  const members = chat.members || [];
  if (members.length === 0) return false;
  return members.every((member) => member.userId === deletedUserId);
}

function chatLabel(chat: GraphChat, deletedUserId: string, deletedUserDisplayName?: string): string {
  if (isSelfChat(chat, deletedUserId)) {
    return `${deletedUserDisplayName || "User"} (You)`;
  }

  const otherMembers = (chat.members || []).filter((member) => member.userId !== deletedUserId);
  if (chat.topic) return chat.topic;
  if (otherMembers.length > 0) {
    return otherMembers
      .map((member) => member.displayName || member.email || "Unknown")
      .join(", ");
  }

  return chat.id;
}

async function fetchAllDeletedUserChats(deletedUserId: string, maxPages = 20): Promise<GraphChat[]> {
  const chats: GraphChat[] = [];
  let endpoint: string | undefined =
    `/users/${encodeURIComponent(deletedUserId)}/chats?$expand=members&$top=50`;
  let pages = 0;

  while (endpoint && pages < maxPages) {
    const currentEndpoint: string = endpoint;
    const data = await graphGet<{
      value: GraphChat[];
      "@odata.nextLink"?: string;
    }>(currentEndpoint);

    chats.push(...(data.value || []));
    endpoint = data["@odata.nextLink"]?.replace(GRAPH_BASE, "");
    pages += 1;
  }

  return chats;
}

async function fetchDeletedUserChatMessages(
  deletedUserId: string,
  chatId: string,
  maxPages = 20,
): Promise<{ messages: RecoveredChatMessage[]; nextLink?: string }> {
  const recovered: RecoveredChatMessage[] = [];
  let endpoint: string | undefined =
    `/users/${encodeURIComponent(deletedUserId)}/chats/${encodeURIComponent(chatId)}/messages?$top=50`;
  let pages = 0;
  let nextLink: string | undefined;

  while (endpoint && pages < maxPages) {
    const currentEndpoint: string = endpoint;
    const data = await graphGet<{
      value: Array<{
        id: string;
        from?: {
          user?: { displayName?: string };
          application?: { displayName?: string };
        };
        body?: { content?: string };
        createdDateTime: string;
      }>;
      "@odata.nextLink"?: string;
    }>(currentEndpoint);

    for (const message of data.value || []) {
      recovered.push({
        id: message.id,
        chatId,
        sourceUser: deletedUserId,
        senderName:
          message.from?.user?.displayName ||
          message.from?.application?.displayName ||
          "System",
        content: stripHtml(message.body?.content || ""),
        createdDateTime: message.createdDateTime,
      });
    }

    nextLink = data["@odata.nextLink"];
    endpoint = nextLink?.replace(GRAPH_BASE, "");
    pages += 1;
  }

  return { messages: recovered, nextLink: pages >= maxPages ? nextLink : undefined };
}

export async function fetchDeletedUserSelfChats(options: {
  deletedUserId: string;
  deletedUserDisplayName?: string;
  maxMessagesPerChat?: number;
}) {
  const chats = await fetchAllDeletedUserChats(options.deletedUserId);
  const selfChats = chats.filter((chat) => isSelfChat(chat, options.deletedUserId));
  const results: DeletedUserRecoveryReport["selfChats"] = [];

  for (const chat of selfChats) {
    try {
      const { messages, nextLink } = await fetchDeletedUserChatMessages(
        options.deletedUserId,
        chat.id,
        Math.ceil((options.maxMessagesPerChat || 500) / 50),
      );

      results.push({
        chatId: chat.id,
        chatType: chat.chatType,
        label: chatLabel(chat, options.deletedUserId, options.deletedUserDisplayName),
        messageCount: messages.length,
        messages,
      });
    } catch (error: unknown) {
      results.push({
        chatId: chat.id,
        chatType: chat.chatType,
        label: chatLabel(chat, options.deletedUserId, options.deletedUserDisplayName),
        messageCount: 0,
        messages: [],
        error: error instanceof Error ? error.message : "Failed to read self-chat messages",
      });
    }
  }

  return results;
}

export async function fetchAllDeletedUserChatHistories(options: {
  deletedUserId: string;
  deletedUserDisplayName?: string;
  maxMessagesPerChat?: number;
  maxChatPages?: number;
}) {
  const chats = await fetchAllDeletedUserChats(options.deletedUserId, options.maxChatPages);
  const results: DeletedUserRecoveryReport["deletedUserChats"] = [];

  for (const chat of chats) {
    const selfChat = isSelfChat(chat, options.deletedUserId);
    try {
      const { messages } = await fetchDeletedUserChatMessages(
        options.deletedUserId,
        chat.id,
        Math.ceil((options.maxMessagesPerChat || 200) / 50),
      );

      results.push({
        chatId: chat.id,
        chatType: chat.chatType,
        label: chatLabel(chat, options.deletedUserId, options.deletedUserDisplayName),
        memberNames: (chat.members || [])
          .map((member) => member.displayName || member.email || member.userId)
          .filter(Boolean) as string[],
        isSelfChat: selfChat,
        messageCount: messages.length,
        messages,
      });
    } catch (error: unknown) {
      results.push({
        chatId: chat.id,
        chatType: chat.chatType,
        label: chatLabel(chat, options.deletedUserId, options.deletedUserDisplayName),
        memberNames: (chat.members || [])
          .map((member) => member.displayName || member.email || member.userId)
          .filter(Boolean) as string[],
        isSelfChat: selfChat,
        messageCount: 0,
        messages: [],
        error: error instanceof Error ? error.message : "Failed to read chat messages",
      });
    }
  }

  return results;
}

export async function fetchDeletedUsers(): Promise<DeletedDirectoryUser[]> {
  const data = await graphGet<{ value: DeletedDirectoryUser[] }>(
    "/directory/deletedItems/microsoft.graph.user?$top=999&$select=id,displayName,userPrincipalName,mail,deletedDateTime,jobTitle,officeLocation,mobilePhone,givenName,surname",
  );
  return data.value || [];
}

export async function fetchDeletedUserById(
  userId: string,
): Promise<DeletedDirectoryUser | null> {
  try {
    return await graphGet<DeletedDirectoryUser>(
      `/directory/deletedItems/${userId}?$select=id,displayName,userPrincipalName,mail,deletedDateTime,jobTitle,officeLocation,mobilePhone,givenName,surname`,
    );
  } catch {
    return null;
  }
}

export async function resolveDeletedUser(options: {
  deletedUserId?: string;
  deletedUserUpn?: string;
}): Promise<{ user: DeletedDirectoryUser | null; errors: string[] }> {
  const errors: string[] = [];
  const userId = options.deletedUserId || DEFAULT_DELETED_USER_ID;
  const upn = options.deletedUserUpn || DEFAULT_DELETED_USER_UPN;

  const byId = await fetchDeletedUserById(userId);
  if (byId) {
    return { user: byId, errors };
  }
  errors.push(`Deleted user not found by ID: ${userId}`);

  try {
    const filtered = await graphGet<{ value: DeletedDirectoryUser[] }>(
      `/directory/deletedItems/microsoft.graph.user?$filter=userPrincipalName eq '${upn}'&$select=id,displayName,userPrincipalName,mail,deletedDateTime,jobTitle,officeLocation,mobilePhone,givenName,surname`,
    );
    if (filtered.value?.[0]) {
      return { user: filtered.value[0], errors };
    }
    errors.push(`Deleted user not found by UPN: ${upn}`);
  } catch (error: unknown) {
    errors.push(error instanceof Error ? error.message : "Failed to query deleted users by UPN");
  }

  return { user: null, errors };
}

export async function fetchAllChannelMessages(options?: {
  teamId?: string;
  channelId?: string;
  maxPages?: number;
}) {
  const teamId = options?.teamId || envValue("VITE_TEAMS_TEAM_ID");
  const channelId = options?.channelId || envValue("VITE_TEAMS_CHANNEL_ID");
  const maxPages = options?.maxPages ?? 50;

  if (!teamId || !channelId) {
    throw new Error("Missing VITE_TEAMS_TEAM_ID or VITE_TEAMS_CHANNEL_ID in environment.");
  }

  const messages: Array<{
    id: string;
    senderName: string;
    content: string;
    createdDateTime: string;
  }> = [];

  let endpoint: string | undefined =
    `/teams/${encodeURIComponent(teamId)}/channels/${encodeURIComponent(channelId)}/messages?$top=50`;
  let pages = 0;

  while (endpoint && pages < maxPages) {
    const currentEndpoint: string = endpoint;
    const data = await graphGet<{
      value: Array<{
        id: string;
        from?: { user?: { displayName?: string }; application?: { displayName?: string } };
        body?: { content?: string };
        createdDateTime: string;
      }>;
      "@odata.nextLink"?: string;
    }>(currentEndpoint);

    for (const message of data.value || []) {
      messages.push({
        id: message.id,
        senderName:
          message.from?.user?.displayName ||
          message.from?.application?.displayName ||
          "System",
        content: stripHtml(message.body?.content || ""),
        createdDateTime: message.createdDateTime,
      });
    }

    endpoint = data["@odata.nextLink"]?.replace(GRAPH_BASE, "");
    pages += 1;
  }

  return { teamId, channelId, messages, pagesFetched: pages };
}

async function fetchAllChatMessagesForUser(
  participantEmail: string,
  chatId: string,
  maxPages = 20,
): Promise<RecoveredChatMessage[]> {
  const recovered: RecoveredChatMessage[] = [];
  let endpoint: string | undefined =
    `/users/${encodeURIComponent(participantEmail)}/chats/${encodeURIComponent(chatId)}/messages?$top=50`;
  let pages = 0;

  while (endpoint && pages < maxPages) {
    const currentEndpoint: string = endpoint;
    const data = await graphGet<{
      value: Array<{
        id: string;
        from?: {
          user?: { displayName?: string };
          emailAddress?: { name?: string };
          application?: { displayName?: string };
        };
        body?: { content?: string };
        createdDateTime: string;
      }>;
      "@odata.nextLink"?: string;
    }>(currentEndpoint);

    for (const message of data.value || []) {
      recovered.push({
        id: message.id,
        chatId,
        sourceUser: participantEmail,
        senderName:
          message.from?.user?.displayName ||
          message.from?.emailAddress?.name ||
          message.from?.application?.displayName ||
          "System",
        content: stripHtml(message.body?.content || ""),
        createdDateTime: message.createdDateTime,
      });
    }

    endpoint = data["@odata.nextLink"]?.replace(GRAPH_BASE, "");
    pages += 1;
  }

  return recovered;
}

export async function findChatsWithDeletedUser(options: {
  deletedUserId: string;
  deletedUserUpn?: string;
  participantEmails: string[];
  maxMessagesPerChat?: number;
}) {
  const participantChats: DeletedUserRecoveryReport["participantChats"] = [];
  const scanErrors: string[] = [];
  const upn = (options.deletedUserUpn || DEFAULT_DELETED_USER_UPN).toLowerCase();

  for (const participantEmail of options.participantEmails) {
    try {
      const chatList = await graphGet<{
        value: Array<{
          id: string;
          chatType?: string;
          topic?: string;
          members?: Array<{ userId?: string; email?: string; displayName?: string }>;
        }>
      }>(
        `/users/${encodeURIComponent(participantEmail)}/chats?$expand=members&$top=50`,
      );

      for (const chat of chatList.value || []) {
        const members = chat.members || [];
        const includesDeletedUser = members.some(
          (member) =>
            member.userId === options.deletedUserId ||
            member.email?.toLowerCase() === upn,
        );

        if (!includesDeletedUser) continue;

        const memberNames = members
          .map((member) => member.displayName || member.email || member.userId)
          .filter(Boolean) as string[];

        try {
          const messages = await fetchAllChatMessagesForUser(
            participantEmail,
            chat.id,
            Math.ceil((options.maxMessagesPerChat || 200) / 50),
          );

          participantChats.push({
            participantEmail,
            chatId: chat.id,
            chatType: chat.chatType,
            topic: chat.topic ?? null,
            memberNames,
            messageCount: messages.length,
            messages,
          });
        } catch (error: unknown) {
          participantChats.push({
            participantEmail,
            chatId: chat.id,
            chatType: chat.chatType,
            topic: chat.topic ?? null,
            memberNames,
            messageCount: 0,
            messages: [],
            error: error instanceof Error ? error.message : "Failed to read chat messages",
          });
        }
      }
    } catch (error: unknown) {
      scanErrors.push(
        `${participantEmail}: ${error instanceof Error ? error.message : "Failed to scan chats"}`,
      );
    }
  }

  return { participantChats, scanErrors };
}

export async function buildDeletedUserRecoveryReport(options?: {
  deletedUserId?: string;
  deletedUserUpn?: string;
  participantEmails?: string[];
  includeChannel?: boolean;
  includeSelfChat?: boolean;
  includeAllDeletedUserChats?: boolean;
  maxChannelPages?: number;
  maxMessagesPerChat?: number;
  maxChatPages?: number;
}): Promise<DeletedUserRecoveryReport> {
  const includeChannel = options?.includeChannel !== false;
  const includeSelfChat = options?.includeSelfChat !== false;
  const includeAllDeletedUserChats = options?.includeAllDeletedUserChats === true;
  const { user, errors } = await resolveDeletedUser({
    deletedUserId: options?.deletedUserId,
    deletedUserUpn: options?.deletedUserUpn,
  });

  let channelMessages: DeletedUserRecoveryReport["channelMessages"] = [];
  const participantScanErrors: string[] = [...errors];
  let selfChats: DeletedUserRecoveryReport["selfChats"] = [];
  let deletedUserChats: DeletedUserRecoveryReport["deletedUserChats"] = [];

  if (includeChannel) {
    try {
      const channelResult = await fetchAllChannelMessages({
        maxPages: options?.maxChannelPages,
      });
      channelMessages = channelResult.messages;
    } catch (error: unknown) {
      participantScanErrors.push(
        error instanceof Error ? error.message : "Failed to read channel messages",
      );
    }
  }

  if (user?.id && includeSelfChat) {
    try {
      selfChats = await fetchDeletedUserSelfChats({
        deletedUserId: user.id,
        deletedUserDisplayName: user.displayName,
        maxMessagesPerChat: options?.maxMessagesPerChat,
      });
    } catch (error: unknown) {
      participantScanErrors.push(
        error instanceof Error ? error.message : "Failed to read self-chat messages",
      );
    }
  }

  if (user?.id && includeAllDeletedUserChats) {
    try {
      deletedUserChats = await fetchAllDeletedUserChatHistories({
        deletedUserId: user.id,
        deletedUserDisplayName: user.displayName,
        maxMessagesPerChat: options?.maxMessagesPerChat,
        maxChatPages: options?.maxChatPages,
      });
    } catch (error: unknown) {
      participantScanErrors.push(
        error instanceof Error ? error.message : "Failed to read deleted user chat histories",
      );
    }
  }

  let participantChats: DeletedUserRecoveryReport["participantChats"] = [];
  if (user && options?.participantEmails?.length) {
    const participantResult = await findChatsWithDeletedUser({
      deletedUserId: user.id,
      deletedUserUpn: options.deletedUserUpn,
      participantEmails: options.participantEmails,
      maxMessagesPerChat: options?.maxMessagesPerChat,
    });
    participantChats = participantResult.participantChats;
    participantScanErrors.push(...participantResult.scanErrors);
  }

  const participantMessagesFound = participantChats.reduce(
    (total, chat) => total + chat.messageCount,
    0,
  );
  const selfChatMessagesFound = selfChats.reduce(
    (total, chat) => total + chat.messageCount,
    0,
  );
  const deletedUserChatMessagesFound = deletedUserChats.reduce(
    (total, chat) => total + chat.messageCount,
    0,
  );

  return {
    generatedAt: new Date().toISOString(),
    readOnly: true,
    deletedUser: user,
    deletedUserLookupErrors: errors,
    channelMessages,
    channelMessageCount: channelMessages.length,
    participantChats,
    participantScanErrors,
    selfChats,
    deletedUserChats,
    summary: {
      channelMessagesFound: channelMessages.length,
      participantChatsFound: participantChats.length,
      participantMessagesFound,
      selfChatsFound: selfChats.length,
      selfChatMessagesFound,
      deletedUserChatsFound: deletedUserChats.length,
      deletedUserChatMessagesFound,
    },
  };
}

export async function listActiveUsersForParticipantScan(limit = 25): Promise<string[]> {
  const data = await graphGet<{ value: Array<{ mail?: string; userPrincipalName?: string }> }>(
    `/users?$top=${limit}&$select=mail,userPrincipalName&$filter=accountEnabled eq true`,
    { ConsistencyLevel: "eventual" },
  );

  return (data.value || [])
    .map((user) => user.mail || user.userPrincipalName)
    .filter((email): email is string => Boolean(email));
}

export interface DeletedUserTeamsUiPayload {
  readOnly: true;
  user: {
    id: string;
    displayName: string;
    mail: string;
    userPrincipalName: string;
    jobTitle: string | null;
    department: null;
    officeLocation: string | null;
    mobilePhone: string | null;
    accountEnabled: false;
    createdDateTime: string;
  };
  chats: Array<{
    id: string;
    topic: string | null;
    chatType: string;
    lastMessagePreview: string;
    memberName: string;
    messages: ChatMessage[];
    isSelfChat: boolean;
  }>;
  errors: string[];
}

function mapRecoveredMessages(messages: RecoveredChatMessage[]): ChatMessage[] {
  return messages.map((message) => ({
    id: message.id,
    senderName: message.senderName,
    content: message.content,
    createdDateTime: message.createdDateTime,
  }));
}

function toTeamsUiChat(entry: {
  chatId: string;
  chatType?: string;
  topic?: string | null;
  label: string;
  messages: RecoveredChatMessage[];
  isSelfChat?: boolean;
}) {
  const ordered = [...entry.messages].sort(
    (a, b) => new Date(a.createdDateTime).getTime() - new Date(b.createdDateTime).getTime(),
  );
  const lastMessage = ordered[ordered.length - 1];

  return {
    id: entry.chatId,
    topic: entry.topic ?? null,
    chatType: entry.chatType || "oneOnOne",
    lastMessagePreview: lastMessage?.content || "No messages",
    memberName: entry.label,
    messages: mapRecoveredMessages(ordered),
    isSelfChat: Boolean(entry.isSelfChat),
  };
}

export async function buildDeletedUserTeamsUi(options?: {
  deletedUserId?: string;
  deletedUserUpn?: string;
  maxMessagesPerChat?: number;
  maxChatPages?: number;
}): Promise<DeletedUserTeamsUiPayload> {
  const { user, errors } = await resolveDeletedUser({
    deletedUserId: options?.deletedUserId,
    deletedUserUpn: options?.deletedUserUpn,
  });

  if (!user?.id) {
    return {
      readOnly: true,
      user: {
        id: options?.deletedUserId || DEFAULT_DELETED_USER_ID,
        displayName: "Deleted User",
        mail: options?.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
        userPrincipalName: options?.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
        jobTitle: null,
        department: null,
        officeLocation: null,
        mobilePhone: null,
        accountEnabled: false,
        createdDateTime: "",
      },
      chats: [],
      errors,
    };
  }

  const deletedUserChats = await fetchAllDeletedUserChatHistories({
    deletedUserId: user.id,
    deletedUserDisplayName: user.displayName,
    maxMessagesPerChat: options?.maxMessagesPerChat ?? 500,
    maxChatPages: options?.maxChatPages ?? 20,
  });

  const chats = deletedUserChats
    .map((chat) =>
      toTeamsUiChat({
        chatId: chat.chatId,
        chatType: chat.chatType,
        topic: (chat as any).topic ?? null,
        label: chat.label,
        messages: chat.messages,
        isSelfChat: chat.isSelfChat,
      }),
    )
    .sort((a, b) => {
      if (a.isSelfChat !== b.isSelfChat) return a.isSelfChat ? -1 : 1;
      const aTime = a.messages[a.messages.length - 1]?.createdDateTime || "";
      const bTime = b.messages[b.messages.length - 1]?.createdDateTime || "";
      return new Date(bTime).getTime() - new Date(aTime).getTime();
    });

  return {
    readOnly: true,
    user: {
      id: user.id,
      displayName: user.displayName || "Deleted User",
      mail: user.mail || options?.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
      userPrincipalName: user.userPrincipalName || options?.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
      jobTitle: user.jobTitle ?? null,
      department: null,
      officeLocation: user.officeLocation ?? null,
      mobilePhone: user.mobilePhone ?? null,
      accountEnabled: false,
      createdDateTime: user.deletedDateTime || "",
    },
    chats,
    errors,
  };
}

export async function fetchDeletedUserChatMessagesPage(options: {
  deletedUserId: string;
  chatId: string;
  nextLink?: string;
  maxPages?: number;
}) {
  if (options.nextLink) {
    const data = await graphGet<{
      value: Array<{
        id: string;
        from?: {
          user?: { displayName?: string };
          application?: { displayName?: string };
        };
        body?: { content?: string };
        createdDateTime: string;
      }>;
      "@odata.nextLink"?: string;
    }>(options.nextLink.startsWith("http") ? options.nextLink.replace(GRAPH_BASE, "") : options.nextLink);

    return {
      messages: (data.value || []).map((message) => ({
        id: message.id,
        senderName:
          message.from?.user?.displayName ||
          message.from?.application?.displayName ||
          "System",
        content: stripHtml(message.body?.content || ""),
        createdDateTime: message.createdDateTime,
      })),
      nextLink: data["@odata.nextLink"],
    };
  }

  const { messages, nextLink } = await fetchDeletedUserChatMessages(
    options.deletedUserId,
    options.chatId,
    options.maxPages ?? 1,
  );

  return {
    messages: messages.map(({ id, senderName, content, createdDateTime }) => ({
      id,
      senderName,
      content,
      createdDateTime,
    })),
    nextLink,
  };
}

export interface TeamsGlobalSearchResult {
  messageId: string;
  chatId: string;
  chatLabel: string;
  isSelfChat: boolean;
  senderName: string;
  content: string;
  createdDateTime: string;
  matchedTerms: string[];
}

function parseSearchTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[\s,]+/)
    .map((term) => term.trim())
    .filter(Boolean);
}

function messageMatchesTerms(content: string, terms: string[]): string[] {
  const haystack = content.toLowerCase();
  return terms.filter((term) => haystack.includes(term));
}

async function buildChatLabelMap(deletedUserId: string, deletedUserDisplayName?: string) {
  const chats = await fetchAllDeletedUserChats(deletedUserId, 20);
  const map = new Map<string, { label: string; isSelfChat: boolean }>();

  for (const chat of chats) {
    map.set(chat.id, {
      label: chatLabel(chat, deletedUserId, deletedUserDisplayName),
      isSelfChat: isSelfChat(chat, deletedUserId),
    });
  }

  return map;
}

export async function searchDeletedUserTeamsMessages(options: {
  deletedUserId: string;
  deletedUserUpn?: string;
  query: string;
  maxPages?: number;
  maxResults?: number;
  selfChatOnly?: boolean;
}) {
  const terms = parseSearchTerms(options.query);
  if (terms.length === 0) {
    throw new Error("Enter at least one search term.");
  }

  const { user, errors } = await resolveDeletedUser({
    deletedUserId: options.deletedUserId,
    deletedUserUpn: options.deletedUserUpn,
  });

  if (!user?.id) {
    return {
      readOnly: true as const,
      query: options.query,
      terms,
      results: [] as TeamsGlobalSearchResult[],
      pagesScanned: 0,
      messagesScanned: 0,
      errors,
    };
  }

  const chatLabels = await buildChatLabelMap(user.id, user.displayName);
  const selfChatIds = new Set(
    [...chatLabels.entries()]
      .filter(([, meta]) => meta.isSelfChat)
      .map(([chatId]) => chatId),
  );

  const results: TeamsGlobalSearchResult[] = [];
  let pagesScanned = 0;
  let messagesScanned = 0;
  const maxPages = options.maxPages ?? 100;
  const maxResults = options.maxResults ?? 50;

  let endpoint: string | undefined =
    `/users/${encodeURIComponent(user.id)}/chats/getAllMessages?$top=50`;

  while (endpoint && pagesScanned < maxPages && results.length < maxResults) {
    const currentEndpoint: string = endpoint;
    const data = await graphGet<{
      value: Array<{
        id: string;
        chatId?: string;
        from?: {
          user?: { displayName?: string };
          application?: { displayName?: string };
        };
        body?: { content?: string };
        createdDateTime: string;
      }>;
      "@odata.nextLink"?: string;
    }>(currentEndpoint);

    for (const message of data.value || []) {
      messagesScanned += 1;
      if (!message.chatId) continue;
      if (options.selfChatOnly && !selfChatIds.has(message.chatId)) continue;

      const content = stripHtml(message.body?.content || "");
      const matchedTerms = messageMatchesTerms(content, terms);
      if (matchedTerms.length === 0) continue;

      const chatMeta = chatLabels.get(message.chatId);
      results.push({
        messageId: message.id,
        chatId: message.chatId,
        chatLabel: chatMeta?.label || message.chatId,
        isSelfChat: chatMeta?.isSelfChat ?? false,
        senderName:
          message.from?.user?.displayName ||
          message.from?.application?.displayName ||
          "System",
        content,
        createdDateTime: message.createdDateTime,
        matchedTerms,
      });

      if (results.length >= maxResults) break;
    }

    pagesScanned += 1;
    endpoint = data["@odata.nextLink"]?.replace(GRAPH_BASE, "");
  }

  results.sort(
    (a, b) => new Date(b.createdDateTime).getTime() - new Date(a.createdDateTime).getTime(),
  );

  return {
    readOnly: true as const,
    query: options.query,
    terms,
    results,
    pagesScanned,
    messagesScanned,
    errors,
  };
}

export async function buildSingleDeletedUserChatTeamsUi(options: {
  deletedUserId: string;
  deletedUserUpn?: string;
  chatId: string;
  maxMessagesPerChat?: number;
}): Promise<DeletedUserTeamsUiPayload> {
  const { user, errors } = await resolveDeletedUser({
    deletedUserId: options.deletedUserId,
    deletedUserUpn: options.deletedUserUpn,
  });

  if (!user?.id) {
    return {
      readOnly: true,
      user: {
        id: options.deletedUserId,
        displayName: "Deleted User",
        mail: options.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
        userPrincipalName: options.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
        jobTitle: null,
        department: null,
        officeLocation: null,
        mobilePhone: null,
        accountEnabled: false,
        createdDateTime: "",
      },
      chats: [],
      errors,
    };
  }

  const chats = await fetchAllDeletedUserChats(user.id, 20);
  const chat = chats.find((entry) => entry.id === options.chatId);
  if (!chat) {
    return {
      readOnly: true,
      user: {
        id: user.id,
        displayName: user.displayName || "Deleted User",
        mail: user.mail || options.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
        userPrincipalName: user.userPrincipalName || options.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
        jobTitle: user.jobTitle ?? null,
        department: null,
        officeLocation: user.officeLocation ?? null,
        mobilePhone: user.mobilePhone ?? null,
        accountEnabled: false,
        createdDateTime: user.deletedDateTime || "",
      },
      chats: [],
      errors: [...errors, `Chat not found: ${options.chatId}`],
    };
  }

  const { messages } = await fetchDeletedUserChatMessages(
    user.id,
    chat.id,
    Math.ceil((options.maxMessagesPerChat ?? 500) / 50),
  );

  const teamsChat = toTeamsUiChat({
    chatId: chat.id,
    chatType: chat.chatType,
    topic: chat.topic,
    label: chatLabel(chat, user.id, user.displayName),
    messages,
    isSelfChat: isSelfChat(chat, user.id),
  });

  return {
    readOnly: true,
    user: {
      id: user.id,
      displayName: user.displayName || "Deleted User",
      mail: user.mail || options.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
      userPrincipalName: user.userPrincipalName || options.deletedUserUpn || DEFAULT_DELETED_USER_UPN,
      jobTitle: user.jobTitle ?? null,
      department: null,
      officeLocation: user.officeLocation ?? null,
      mobilePhone: user.mobilePhone ?? null,
      accountEnabled: false,
      createdDateTime: user.deletedDateTime || "",
    },
    chats: [teamsChat],
    errors,
  };
}
