export interface GraphUser {
  id: string;
  displayName: string;
  mail: string;
  jobTitle: string | null;
  department: string | null;
  officeLocation: string | null;
  mobilePhone: string | null;
  accountEnabled: boolean;
  createdDateTime: string;
  lastSignInDateTime?: string;
  userPrincipalName: string;
  streetAddress?: string | null;
  city?: string | null;
  postalCode?: string | null;
  mailNickname?: string | null;
  photo?: string;
  chatBackgroundImg?: string | null;
  chatBgSettings?: any;
  manager?: { displayName: string; mail: string } | null;
}

export interface EmailAttachment {
  id: string;
  name: string;
  contentType: string;
  size: number;
  contentBytes?: string;
  contentId?: string;
  isInline: boolean;
  messageId?: string;
  messageSubject?: string;
  senderName?: string;
}

export interface EmailRecipient {
  emailAddress: {
    name: string;
    address: string;
  };
}

export interface Email {
  id: string;
  conversationId?: string;
  subject: string;
  from: { emailAddress: { name: string; address: string } };
  toRecipients?: EmailRecipient[];
  ccRecipients?: EmailRecipient[];
  receivedDateTime: string;
  isRead: boolean;
  body?: { contentType: string; content: string };
  bodyPreview?: string;
  hasAttachments?: boolean;
  attachments?: EmailAttachment[];
}

export interface CalendarEvent {
  id: string;
  subject: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  onlineMeeting?: { joinUrl: string } | null;
  location?: { displayName: string };
}

export interface Team {
  id: string;
  displayName: string;
  description: string | null;
}

export interface Channel {
  id: string;
  displayName: string;
  description: string | null;
}

export interface ChatAttachment {
  id: string;
  contentType: string;
  contentUrl?: string;
  name?: string;
  extension?: string;
  size?: number;
  thumbnailUrl?: string;
  content?: any;
  raw?: any;
  isHosted?: boolean;
  hostedInfo?: {
    chatId?: string;
    teamId?: string;
    channelId?: string;
    messageId?: string;
    contentId?: string;
  };
}

export interface ChatReplyInfo {
  messageId?: string;
  senderName?: string;
  contentPreview?: string;
  isForwarded?: boolean;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  content: string;
  createdDateTime: string;
  replyToId?: string;
  replyTo?: ChatReplyInfo;
  attachments?: ChatAttachment[];
}

export interface Chat {
  id: string;
  topic: string | null;
  chatType: string;
  lastMessagePreview: string;
  memberName: string;
  messages: ChatMessage[];
  nextLink?: string;
}

export interface DriveItem {
  id: string;
  name: string;
  lastModifiedDateTime: string;
  webUrl: string;
  size: number;
  file?: { mimeType: string };
  folder?: { childCount: number };
  downloadUrl?: string;
}

export interface GroupMembership {
  id: string;
  displayName: string;
  "@odata.type": string;
}

export interface UserData {
  user: GraphUser;
  emails: Email[];
  emailsNextLink?: string;
  totalEmails: number;
  events: CalendarEvent[];
  teams: Team[];
  chats: Chat[];
  chatsNextLink?: string;
  files: DriveItem[];
  memberships: GroupMembership[];
}
