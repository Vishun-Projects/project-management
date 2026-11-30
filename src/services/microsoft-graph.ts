import { UserData, GraphUser, Email, CalendarEvent, Team, Chat, DriveItem, GroupMembership, EmailAttachment } from "@/types/user";
import { toast } from "sonner";

const CLIENT_ID = process.env.NEXT_PUBLIC_VITE_TEAMS_CLIENT_ID || process.env.VITE_TEAMS_CLIENT_ID;
const CLIENT_SECRET = process.env.NEXT_PUBLIC_VITE_TEAMS_CLIENT_SECRET || process.env.VITE_TEAMS_CLIENT_SECRET;
const TENANT_ID = process.env.NEXT_PUBLIC_VITE_TEAMS_TENANT_ID || process.env.VITE_TEAMS_TENANT_ID;

let accessToken: string | null = null;
let tokenExpiry: number = 0;

import { getAzureAccessToken } from "@/app/actions";

async function getAccessToken() {
  const now = Date.now();
  if (accessToken && now < tokenExpiry) {
    return accessToken;
  }

  const data = await getAzureAccessToken();
  accessToken = data.access_token;
  tokenExpiry = now + data.expires_in * 1000 - 60000;
  return accessToken;
}

async function graphFetch(endpoint: string, silent: boolean = false, maxRetries: number = 2) {
  const token = await getAccessToken();
  const url = endpoint.startsWith("http")
    ? endpoint.replace("https://graph.microsoft.com/v1.0", "/microsoft-graph/v1.0")
    : `/microsoft-graph/v1.0${endpoint}`;

  if (!silent) console.log(`[MS Graph] Requesting: ${endpoint}`);

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Prefer": 'outlook.body-content-type="html"',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errMsg = errorData.error?.message || `Graph API error: ${response.statusText || response.status}`;

        // Retry transient upstream server errors (500, 502, 503, 504)
        if ([500, 502, 503, 504].includes(response.status) && attempt < maxRetries) {
          const delay = (attempt + 1) * 1200;
          if (!silent) console.warn(`[MS Graph] Transient ${response.status} for ${endpoint}. Retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})...`);
          await new Promise(r => setTimeout(r, delay));
          continue;
        }

        if (!silent) {
          console.error(`[MS Graph] Error ${response.status} for ${endpoint}:`, errMsg);
        }
        throw new Error(errMsg);
      }

      const data = await response.json();
      if (!silent) console.log(`[MS Graph] SUCCESS for ${endpoint}. Received ${data.value ? data.value.length + ' items' : 'object'}.`);
      return data;
    } catch (err: any) {
      if (attempt < maxRetries && (err.name === 'TypeError' || err.message?.includes('socket') || err.message?.includes('hang up') || err.message?.includes('network') || err.message?.includes('ECONNRESET'))) {
        const delay = (attempt + 1) * 1200;
        if (!silent) console.warn(`[MS Graph] Network connection reset for ${endpoint}: ${err.message}. Retrying in ${delay}ms...`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      throw err;
    }
  }
}

export const stripHtml = (html: string) => {
  if (!html) return "";
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<attachment id="[^"]*"><\/attachment>/gi, "")
    .replace(/<br\s*[\/]?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(dec))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
};

export const fetchHostedContent = async (chatId: string, messageId: string, contentId: string) => {
  const token = await getAccessToken();
  const encodedContentId = contentId.includes('/') ? encodeURIComponent(contentId) : contentId;
  const url = `/microsoft-graph/v1.0/chats/${chatId}/messages/${messageId}/hostedContents/${encodedContentId}/$value`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) return null;
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

export const fetchChatMessages = async (email: string, chatId: string, nextLink?: string, silent: boolean = false) => {
  const endpoint = nextLink || `/users/${email}/chats/${chatId}/messages?$top=20`;
  const data = await graphFetch(endpoint, silent);

  const messages = data.value.map((m: any) => {
    // 1. Detect and extract quote / replyTo metadata from messageReference OR forwardedMessageReference
    let replyTo: any = undefined;
    const messageRefAttachment = m.attachments?.find((a: any) => a.contentType === "messageReference");
    const forwardedRefAttachment = m.attachments?.find((a: any) => a.contentType === "forwardedMessageReference");

    if (messageRefAttachment) {
      let refContent = messageRefAttachment.content;
      if (typeof refContent === "string") {
        try { refContent = JSON.parse(refContent); } catch (e) { }
      }
      if (refContent) {
        replyTo = {
          messageId: refContent.messageId,
          senderName: refContent.messageSender?.user?.displayName || refContent.messageSender?.application?.displayName || "Reply",
          contentPreview: stripHtml(refContent.messagePreview || ""),
          isForwarded: false,
        };
      }
    } else if (forwardedRefAttachment) {
      let refContent = forwardedRefAttachment.content;
      if (typeof refContent === "string") {
        try { refContent = JSON.parse(refContent); } catch (e) { }
      }
      if (refContent) {
        replyTo = {
          messageId: refContent.originalMessageId,
          senderName: refContent.originalMessageSender?.user?.displayName || "Forwarded Message",
          contentPreview: stripHtml(refContent.originalMessageContent || ""),
          isForwarded: true,
        };
      }
    }

    // 2. Clean content: remove <attachment id="..."></attachment> and format mentions
    let cleanHtml = m.body?.content || "";
    cleanHtml = cleanHtml.replace(/<attachment id="[^"]*"><\/attachment>/gi, "");
    cleanHtml = cleanHtml.replace(/<at id="[^"]*">([^<]+)<\/at>/gi, "@$1");

    // 3. Extract hosted/inline images from body content
    const hostedImages: any[] = [];
    const hostedRegex = /src="https:\/\/graph\.microsoft\.com\/v1\.0\/chats\/([^\/]+)\/messages\/([^\/]+)\/hostedContents\/(.+?)\/\$value"/g;
    let match;
    const rawContent = m.body?.content || "";
    while ((match = hostedRegex.exec(rawContent)) !== null) {
      hostedImages.push({
        id: match[3],
        contentType: "image/hosted",
        contentUrl: match[0].replace('src="', '').replace('"', ''),
        name: "Image",
        extension: "PNG",
        isHosted: true,
        hostedInfo: {
          chatId: match[1],
          messageId: match[2],
          contentId: match[3],
        },
      });
    }

    const relativeHostedRegex = /hostedContents\/(.+?)\/\$value/g;
    while ((match = relativeHostedRegex.exec(rawContent)) !== null) {
      const contentId = match[1];
      if (!hostedImages.some(img => img.id === contentId)) {
        hostedImages.push({
          id: contentId,
          contentType: "image/hosted",
          contentUrl: null,
          name: "Image",
          extension: "PNG",
          isHosted: true,
          hostedInfo: {
            chatId: chatId,
            messageId: m.id,
            contentId: contentId,
          },
        });
      }
    }

    // Remove inline hosted image tags from body text so they don't leave raw text URLs
    cleanHtml = cleanHtml.replace(/<img [^>]*src="[^"]*hostedContents[^"]*"[^>]*>/gi, "");
    const textContent = stripHtml(cleanHtml);

    // 4. Map regular attachments, excluding non-file reference types (messageReference, forwardedMessageReference)
    const nonFileContentTypes = new Set(["messageReference", "forwardedMessageReference"]);
    const regularAttachments = (m.attachments || [])
      .filter((a: any) => !nonFileContentTypes.has(a.contentType))
      .map((a: any) => {
        let content = a.content;
        if (typeof content === "string") {
          try {
            content = JSON.parse(content);
          } catch (e) {
            console.warn("Failed to parse attachment content string", e);
          }
        }

        let name = (a.name || "").trim();

        // If name is missing or generic "Attachment" / "file"
        if (!name || name.toLowerCase() === "attachment" || name.toLowerCase() === "file") {
          if (content) {
            name = content.name || content.title || content.fileName || content.displayName || content.item?.name || "";
          }
        }

        // If still missing or generic, extract filename from contentUrl
        if ((!name || name.toLowerCase() === "attachment" || name.toLowerCase() === "file") && a.contentUrl) {
          try {
            const cleanUrl = a.contentUrl.split("?")[0].split("#")[0];
            const lastSegment = cleanUrl.split("/").pop();
            if (lastSegment && lastSegment.includes(".")) {
              name = decodeURIComponent(lastSegment);
            }
          } catch (e) { }
        }

        // Check if message body contains an anchor with a filename
        if ((!name || name.toLowerCase() === "attachment" || name.toLowerCase() === "file") && m.body?.content) {
          const anchorMatch = m.body.content.match(/<a [^>]*href="[^"]*"[^>]*>([^<]+)<\/a>/i);
          if (anchorMatch && anchorMatch[1]?.trim()?.includes(".")) {
            name = anchorMatch[1].trim();
          }
        }

        if (!name || name.toLowerCase() === "attachment" || name.toLowerCase() === "file") {
          name = "Attached Document";
        }

        // Determine extension
        let extension = "";
        if (name.includes(".")) {
          extension = name.split(".").pop()?.toUpperCase() || "";
        } else if (content?.fileType) {
          extension = String(content.fileType).toUpperCase();
          name = `${name}.${extension.toLowerCase()}`;
        } else if (a.contentType && a.contentType.includes("/")) {
          const sub = a.contentType.split("/")[1]?.toUpperCase();
          if (sub && sub !== "OCTET-STREAM" && sub !== "REFERENCE") {
            extension = sub;
          }
        }

        if (!extension) {
          extension = "FILE";
        }

        return {
          id: a.id,
          contentType: a.contentType,
          contentUrl: a.contentUrl,
          name,
          extension,
          thumbnailUrl: a.thumbnailUrl,
          content: content,
          raw: a,
        };
      });

    return {
      id: m.id,
      senderName: m.from?.user?.displayName || m.from?.emailAddress?.name || m.from?.application?.displayName || "System",
      content: textContent,
      createdDateTime: m.createdDateTime,
      replyToId: m.replyToId,
      replyTo,
      attachments: [...hostedImages, ...regularAttachments],
    };
  });

  return {
    messages,
    nextLink: data["@odata.nextLink"],
  };
};



const encodeGraphShareUrl = (url: string) => {
  // Strip query parameters for cleaner encoding which Graph shares API prefers
  const cleanUrl = url.split('?')[0];
  const base64 = btoa(unescape(encodeURIComponent(cleanUrl)));
  return "u!" + base64.replace(/=/g, "").replace(/\//g, "_").replace(/\+/g, "-");
};

export const fetchGraphImage = async (url: string) => {
  const token = await getAccessToken();
  let requestUrl = url;

  if (url.includes("sharepoint.com")) {
    requestUrl = `/microsoft-graph/v1.0/shares/${encodeGraphShareUrl(url)}/driveItem/content`;
  } else if (url.startsWith("http")) {
    requestUrl = url.replace("https://graph.microsoft.com/v1.0", "/microsoft-graph/v1.0");
  } else {
    requestUrl = `/microsoft-graph/v1.0${url.startsWith('/') ? '' : '/'}${url}`;
  }

  const response = await fetch(requestUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) throw new Error("Image fetch failed");
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

export const fetchFileBlob = async (url: string): Promise<Blob> => {
  const token = await getAccessToken();
  let requestUrl = url;

  if (url.includes("sharepoint.com")) {
    requestUrl = `/microsoft-graph/v1.0/shares/${encodeGraphShareUrl(url)}/driveItem/content`;
  } else if (url.startsWith("https://graph.microsoft.com/")) {
    requestUrl = url.replace("https://graph.microsoft.com/v1.0", "/microsoft-graph/v1.0");
  } else if (!url.startsWith("http")) {
    requestUrl = `/microsoft-graph/v1.0${url.startsWith('/') ? '' : '/'}${url}`;
  }

  const response = await fetch(requestUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) throw new Error(`Failed to fetch file blob (HTTP ${response.status})`);
  return await response.blob();
};

export const downloadFile = async (url: string, fileName: string) => {
  if (!url) return;
  let requestUrl = url;

  if (url.includes("sharepoint.com")) {
    requestUrl = `/microsoft-graph/v1.0/shares/${encodeGraphShareUrl(url)}/driveItem/content`;
  } else if (url.startsWith("https://graph.microsoft.com/")) {
    requestUrl = url.replace("https://graph.microsoft.com/v1.0", "/microsoft-graph/v1.0");
  } else if (!url.startsWith("http")) {
    // Relative path or nested Graph fragment
    requestUrl = `/microsoft-graph/v1.0${url.startsWith('/') ? '' : '/'}${url}`;
  }

  const token = await getAccessToken();

  try {
    console.log(`[Download] Resolving file name: ${fileName}`);
    console.log(`[Download] Requesting URL: ${requestUrl}`);

    const response = await fetch(requestUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error(`[Download] Error ${response.status}: ${errText}`);
      throw new Error(`Failed to download file (HTTP ${response.status})`);
    }

    const blob = await response.blob();
    console.log(`[Download] Successfully received blob (${blob.size} bytes)`);
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.setAttribute("download", fileName);
    a.target = "_blank"; // Force a new context to help some browsers
    document.body.appendChild(a);
    a.click();

    // Increased timeout significantly to 5000ms to ensure the browser has definitely started the save operation
    setTimeout(() => {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
      window.URL.revokeObjectURL(blobUrl);
    }, 5000);
  } catch (error) {
    console.error("Error fetching drive item:", error);
    if (url && typeof window !== "undefined") {
      window.open(url, "_blank");
      return;
    }
    throw error;
  }
};

export const fetchEmailAttachments = async (email: string, messageId: string): Promise<EmailAttachment[]> => {
  const data = await graphFetch(`/users/${email}/messages/${messageId}/attachments`);
  return data.value.map((a: any) => ({
    id: a.id,
    name: a.name,
    contentType: a.contentType,
    size: a.size,
    contentBytes: a.contentBytes,
    contentId: a.contentId,
    isInline: a.isInline,
  }));
};

export const downloadAttachment = async (attachment: EmailAttachment) => {
  if (attachment.contentBytes) {
    const byteCharacters = atob(attachment.contentBytes);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: attachment.contentType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = attachment.name;
    document.body.appendChild(a);
    a.click();

    // Increased timeout to ensure the browser has definitely started the save operation
    setTimeout(() => {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
      window.URL.revokeObjectURL(url);
    }, 5000);
  } else if ((attachment as any).sourceUrl) {
    // For Reference Attachments (SharePoint/OneDrive links), use our robust downloadFile logic
    // which handles token resolution and direct stream fetching.
    downloadFile((attachment as any).sourceUrl, attachment.name);
  } else {
    toast.error("Attachment content not available");
  }
};

export const fetchCoreProfile = async (email: string): Promise<GraphUser> => {
  let user: GraphUser;

  try {
    // Attempt 1: Direct ID/UPN Get (Fastest)
    user = await graphFetch(`/users/${email}?$select=id,displayName,mail,jobTitle,department,officeLocation,mobilePhone,accountEnabled,createdDateTime,userPrincipalName,streetAddress,city,postalCode,mailNickname`);
  } catch (error: any) {
    // Attempt 2: Search Fallback (Robust for Aliases/Alternate catch-alls)
    console.warn(`Direct Graph fetch failed for ${email}, attempting filter search...`);
    const searchResult = await graphFetch(`/users?$filter=mail eq '${email}' or userPrincipalName eq '${email}'&$select=id,displayName,mail,jobTitle,department,officeLocation,mobilePhone,accountEnabled,createdDateTime,userPrincipalName,streetAddress,city,postalCode,mailNickname`);

    if (searchResult.value && searchResult.value.length > 0) {
      user = searchResult.value[0];
    } else {
      throw error; // Re-throw if search find nothing
    }
  }

  try {
    const managerData = await graphFetch(`/users/${user.id}/manager`, true);
    user.manager = {
      displayName: managerData.displayName,
      mail: managerData.mail || managerData.userPrincipalName,
    };
  } catch (e) {
    user.manager = null;
  }
  return user;
};

export const fetchUserProfilePhoto = async (userId: string): Promise<string | null> => {
  try {
    const token = await getAccessToken();
    const response = await fetch(`/microsoft-graph/v1.0/users/${userId}/photo/$value`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) return null;
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
};

export const fetchUserEmails = async (email: string) => {
  // Use a lean select with bodyPreview for rapid, timeout-resistant list loading.
  // Requesting full body for 50 items simultaneously triggers Exchange Online timeout (500/502).
  // The full body is lazy-loaded when an email is opened.
  const mailData = await graphFetch(`/users/${email}/messages?$top=25&$select=id,conversationId,subject,from,toRecipients,ccRecipients,receivedDateTime,isRead,bodyPreview,hasAttachments`);
  const emails = mailData.value.map((m: any) => ({
    id: m.id,
    conversationId: m.conversationId,
    subject: m.subject || "(No subject)",
    from: m.from,
    toRecipients: m.toRecipients,
    ccRecipients: m.ccRecipients,
    receivedDateTime: m.receivedDateTime,
    isRead: m.isRead,
    body: m.body,
    bodyPreview: m.bodyPreview,
    hasAttachments: m.hasAttachments,
    attachments: [],
  }));
  return {
    emails,
    totalEmails: mailData["@odata.count"] || emails.length,
    nextLink: mailData["@odata.nextLink"]
  };
};

export const fetchConversationAttachments = async (
  email: string,
  messageId: string,
  conversationId?: string
): Promise<EmailAttachment[]> => {
  const primaryPromise = fetchEmailAttachments(email, messageId).catch(() => []);

  if (!conversationId) {
    return await primaryPromise;
  }

  try {
    // Query other messages in this conversation thread that have attachments
    const threadData = await graphFetch(
      `/users/${email}/messages?$filter=conversationId eq '${encodeURIComponent(conversationId)}' and hasAttachments eq true&$select=id,subject,from,receivedDateTime&$top=15`,
      true
    ).catch(() => ({ value: [] }));

    const threadMessages = threadData.value || [];
    const otherMsgIds = threadMessages
      .map((m: any) => m.id)
      .filter((id: string) => id !== messageId);

    if (otherMsgIds.length === 0) {
      return await primaryPromise;
    }

    const otherAttsPromises = otherMsgIds.map(async (msgId: string) => {
      const msgMeta = threadMessages.find((m: any) => m.id === msgId);
      const atts = await fetchEmailAttachments(email, msgId).catch(() => []);
      return atts.map((a: EmailAttachment) => ({
        ...a,
        messageId: msgId,
        messageSubject: msgMeta?.subject,
        senderName: msgMeta?.from?.emailAddress?.name || msgMeta?.from?.emailAddress?.address,
      }));
    });

    const [primaryAtts, ...otherAttsLists] = await Promise.all([
      primaryPromise,
      ...otherAttsPromises,
    ]);

    const combined = [...primaryAtts, ...otherAttsLists.flat()];
    const seen = new Set<string>();
    const deduplicated: EmailAttachment[] = [];
    for (const att of combined) {
      const key = att.id || `${att.name}-${att.size}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(att);
      }
    }
    return deduplicated;
  } catch (err) {
    console.warn("Failed to fetch full thread attachments, returning primary message attachments:", err);
    return await primaryPromise;
  }
};

export const fetchConversationThread = async (email: string, conversationId: string): Promise<Email[]> => {
  if (!conversationId) return [];
  try {
    const data = await graphFetch(
      `/users/${email}/messages?$filter=conversationId eq '${encodeURIComponent(conversationId)}'&$select=id,conversationId,subject,from,toRecipients,ccRecipients,receivedDateTime,isRead,bodyPreview,body,hasAttachments&$orderby=receivedDateTime asc`,
      true
    );
    return (data.value || []).map((m: any) => ({
      id: m.id,
      conversationId: m.conversationId,
      subject: m.subject || "(No subject)",
      from: m.from,
      toRecipients: m.toRecipients,
      ccRecipients: m.ccRecipients,
      receivedDateTime: m.receivedDateTime,
      isRead: m.isRead,
      body: m.body,
      bodyPreview: m.bodyPreview,
      hasAttachments: m.hasAttachments,
      attachments: [],
    }));
  } catch (err) {
    console.warn("Failed to fetch conversation thread from Graph:", err);
    return [];
  }
};

export const fetchEmailBody = async (email: string, messageId: string): Promise<{ contentType: string; content: string } | null> => {
  try {
    const data = await graphFetch(`/users/${email}/messages/${messageId}?$select=id,body`, true);
    if (data?.body?.content) return data.body;
  } catch (error) {
    console.warn(`Primary body fetch for ${messageId} failed, trying full message:`, error);
  }

  try {
    const fallback = await graphFetch(`/users/${email}/messages/${messageId}`, true);
    return fallback?.body || null;
  } catch (fallbackError) {
    console.error(`Failed to fetch body for email ${messageId}:`, fallbackError);
    return null;
  }
};

export const fetchUserFiles = async (email: string) => {
  const filesData = await graphFetch(`/users/${email}/drive/root/children?$top=999&$select=id,name,lastModifiedDateTime,webUrl,size,file,folder,@microsoft.graph.downloadUrl`);
  return filesData.value.map((f: any) => ({
    id: f.id,
    name: f.name,
    lastModifiedDateTime: f.lastModifiedDateTime,
    webUrl: f.webUrl,
    size: f.size,
    file: f.file,
    folder: f.folder,
    downloadUrl: f["@microsoft.graph.downloadUrl"],
  }));
};

export const fetchUserTeams = async (email: string) => {
  const teamsData = await graphFetch(`/users/${email}/joinedTeams?$select=id,displayName,description`);
  return teamsData.value.map((t: any) => ({
    id: t.id,
    displayName: t.displayName,
    description: t.description,
  }));
};

export const fetchUserChats = async (email: string, user: GraphUser) => {
  const chatListData = await graphFetch(`/users/${email}/chats?$top=20&$expand=members`);

  const chats = await Promise.all(
    chatListData.value.map(async (c: any) => {
      const otherMembers = c.members?.filter((m: any) => m.userId !== user.id && m.displayName !== user.displayName && m.email !== user.mail) || [];

      let memberName = "Group Chat";
      if (c.members && c.members.length > 0 && otherMembers.length === 0) {
        memberName = `${user.displayName} (You)`; // Self message/notes
      } else if (c.chatType === "oneOnOne" && otherMembers.length > 0) {
        memberName = otherMembers[0]?.displayName || otherMembers[0]?.email || "Private Chat";
      } else if (c.topic) {
        memberName = c.topic;
      } else if (otherMembers.length > 0) {
        memberName = otherMembers.map((m: any) => m.displayName || "Unknown").join(", ");
      }

      // Automatically fetch the last message preview to make the UI "Proper"
      let lastMessagePreview = "Click to load messages";
      let messages: any[] = [];
      try {
        const msgResult = await fetchChatMessages(email, c.id, undefined, true);
        messages = msgResult.messages.reverse();
        if (messages.length > 0) {
          lastMessagePreview = messages[messages.length - 1].content || "Sent an attachment";
        }
      } catch (e) {
        console.warn(`Failed to fetch preview for chat ${c.id}`);
      }

      return {
        id: c.id,
        topic: c.topic || null,
        chatType: c.chatType,
        memberName: memberName || "Teams Chat",
        lastMessagePreview,
        messages,
        nextLink: null,
      };
    })
  );
  return { chats, nextLink: chatListData["@odata.nextLink"] };
};

export const fetchUserMemberships = async (email: string) => {
  const membershipData = await graphFetch(`/users/${email}/transitiveMemberOf?$select=id,displayName`);
  return membershipData.value
    .filter((m: any) => m["@odata.type"] === "#microsoft.graph.group" || m["@odata.type"] === "#microsoft.graph.directoryRole")
    .map((m: any) => ({
      id: m.id,
      displayName: m.displayName,
      "@odata.type": m["@odata.type"],
    }));
};

export const fetchAllUserData = async (email: string): Promise<UserData> => {
  // DEPRECATED: Please use granular fetchers for SWR.
  // This remains for backward compatibility but is highly inefficient.
  const user = await fetchCoreProfile(email);
  const [mailData, files, teams, memberships] = await Promise.all([
    fetchUserEmails(email),
    fetchUserFiles(email),
    fetchUserTeams(email),
    fetchUserMemberships(email)
  ]);

  return {
    user,
    emails: mailData.emails,
    emailsNextLink: mailData.nextLink,
    totalEmails: mailData.totalEmails,
    events: [],
    teams,
    chats: [], // Chats are heavy, fetch separately
    chatsNextLink: undefined,
    files,
    memberships,
  };
};

export const fetchGraphChatsPage = async (url: string, user: GraphUser) => {
  const token = await getAccessToken();
  const requestUrl = url.startsWith("https://graph.microsoft.com/")
    ? url.replace("https://graph.microsoft.com/v1.0", "/microsoft-graph/v1.0")
    : url;

  const response = await fetch(requestUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) throw new Error("Failed to fetch chats");
  const chatListData = await response.json();

  const chats: Chat[] = await Promise.all(
    chatListData.value.map(async (c: any) => {
      const otherMembers = c.members?.filter(
        (m: any) => m.userId !== user.id && m.displayName !== user.displayName && m.email !== user.mail
      ) || [];

      let memberName = "Group Chat";
      if (c.members && c.members.length > 0 && otherMembers.length === 0) {
        memberName = `${user.displayName} (You)`; // Self message/notes
      } else if (c.chatType === "oneOnOne" && otherMembers.length > 0) {
        memberName = otherMembers[0].displayName || otherMembers[0].email || "Unknown User";
      } else if (c.topic) {
        memberName = c.topic;
      } else if (otherMembers.length > 0) {
        memberName = otherMembers.map((m: any) => m.displayName).filter(Boolean).join(", ") || "Group Chat";
      }

      try {
        const { messages, nextLink } = await fetchChatMessages(user.mail, c.id, undefined, true);

        return {
          id: c.id,
          topic: c.topic,
          chatType: c.chatType,
          lastMessagePreview: messages[0]?.content || "Click to view messages",
          memberName,
          messages: messages.reverse(),
          nextLink,
        };
      } catch (msgError) {
        return {
          id: c.id,
          topic: c.topic,
          chatType: c.chatType,
          lastMessagePreview: "Restricted Access",
          memberName: `${memberName} (Restricted)`,
          messages: [],
        };
      }
    })
  );

  return {
    chats,
    nextLink: chatListData["@odata.nextLink"]
  };
};

export const fetchGraphMessagesPage = async (url: string) => {
  const token = await getAccessToken();
  const requestUrl = url.startsWith("https://graph.microsoft.com/")
    ? url.replace("https://graph.microsoft.com/v1.0", "/microsoft-graph/v1.0")
    : url;

  const response = await fetch(requestUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) throw new Error("Failed to fetch messages page");
  const data = await response.json();

  return {
    emails: data.value.map((m: any) => ({
      id: m.id,
      subject: m.subject || "(No subject)",
      from: m.from,
      toRecipients: m.toRecipients,
      ccRecipients: m.ccRecipients,
      receivedDateTime: m.receivedDateTime,
      isRead: m.isRead,
      body: m.body,
      bodyPreview: m.bodyPreview,
      hasAttachments: m.hasAttachments,
      attachments: [],
    })),
    nextLink: data["@odata.nextLink"]
  };
};

export const searchGraphMessages = async (email: string, query: string) => {
  const token = await getAccessToken();
  // Using $search parameter with bodyPreview for fast responsive searching
  const endpoint = `/users/${email}/messages?$search="${encodeURIComponent(query)}"&$top=25&$select=id,subject,from,toRecipients,ccRecipients,receivedDateTime,isRead,bodyPreview,hasAttachments`;
  const data = await graphFetch(endpoint);

  return {
    emails: data.value.map((m: any) => ({
      id: m.id,
      subject: m.subject || "(No subject)",
      from: m.from,
      toRecipients: m.toRecipients,
      ccRecipients: m.ccRecipients,
      receivedDateTime: m.receivedDateTime,
      isRead: m.isRead,
      body: m.body,
      bodyPreview: m.bodyPreview,
      hasAttachments: m.hasAttachments,
      attachments: [],
    })),
    nextLink: data["@odata.nextLink"]
  };
};

export const fetchDriveFolderContents = async (email: string, folderId: string): Promise<DriveItem[]> => {
  const data = await graphFetch(`/users/${email}/drive/items/${folderId}/children?$select=id,name,lastModifiedDateTime,webUrl,size,file,folder,@microsoft.graph.downloadUrl`);
  return data.value.map((f: any) => ({
    id: f.id,
    name: f.name,
    lastModifiedDateTime: f.lastModifiedDateTime,
    webUrl: f.webUrl,
    size: f.size,
    file: f.file,
    folder: f.folder,
    downloadUrl: f["@microsoft.graph.downloadUrl"],
  }));
};

export const fetchDriveItem = async (email: string, itemId: string): Promise<DriveItem> => {
  const f = await graphFetch(`/users/${email}/drive/items/${itemId}?$select=id,name,lastModifiedDateTime,webUrl,size,file,folder,@microsoft.graph.downloadUrl`);
  return {
    id: f.id,
    name: f.name,
    lastModifiedDateTime: f.lastModifiedDateTime,
    webUrl: f.webUrl,
    size: f.size,
    file: f.file,
    folder: f.folder,
    downloadUrl: f["@microsoft.graph.downloadUrl"],
  };
};

export const fetchDriveItemThumbnail = async (email: string, itemId: string): Promise<string | null> => {
  try {
    const response = await graphFetch(`/users/${email}/drive/items/${itemId}/thumbnails`);
    if (response && response.value && response.value.length > 0) {
      const thumbs = response.value[0];
      return thumbs.large?.url || thumbs.medium?.url || thumbs.small?.url || null;
    }
  } catch (e) {
    console.error("Failed to fetch thumbnails", e);
  }
  return null;
};

export const fetchGraphUsers = async (): Promise<GraphUser[]> => {
  try {
    const data = await graphFetch("/users?$top=500&$select=id,displayName,mail,userPrincipalName,jobTitle,department,accountEnabled");
    // Ensure that users returned have basic attributes required by the type
    return data.value || [];
  } catch (error) {
    console.error("Error fetching users list:", error);
    return [];
  }
};

/**
 * Fetches directory audit logs from Microsoft Graph.
 * Max $top for audit logs is 999 per Graph API docs.
 * filterFrom / filterTo are ISO 8601 date-time strings (e.g. '2024-04-01T00:00:00Z').
 */
export const fetchDirectoryAudits = async (
  nextLink?: string,
  filterFrom?: string,
  filterTo?: string,
): Promise<{ value: any[], nextLink?: string }> => {
  try {
    let url: string;
    if (nextLink) {
      url = nextLink;
    } else {
      const filters: string[] = [];
      if (filterFrom) filters.push(`activityDateTime ge ${filterFrom}`);
      if (filterTo) filters.push(`activityDateTime le ${filterTo}`);

      const filterClause = filters.length > 0
        ? `&$filter=${encodeURIComponent(filters.join(" and "))}`
        : "";

      url = `/auditLogs/directoryAudits?$top=999&$orderby=activityDateTime desc${filterClause}`;
    }

    const data = await graphFetch(url);
    const value = data.value || [];

    return {
      value,
      nextLink: data["@odata.nextLink"]
    };
  } catch (error) {
    console.error("Error fetching Audit Logs:", error);
    return { value: [] };
  }
};

export const sendGraphMail = async (fromEmail: string, toEmail: string, subject: string, body: string, options: { saveToSentItems?: boolean } = {}) => {
  const token = await getAccessToken();
  const url = `/microsoft-graph/v1.0/users/${fromEmail}/sendMail`;

  // Preserve line breaks for raw body delivery
  const htmlBody = body.replace(/\n/g, "<br>");

  const payload = {
    message: {
      subject: subject,
      body: {
        contentType: "HTML",
        content: htmlBody,
      },
      toRecipients: [
        {
          emailAddress: {
            address: toEmail,
          },
        },
      ],
    },
    saveToSentItems: options.saveToSentItems !== undefined ? options.saveToSentItems.toString() : "false",
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Graph API error: ${response.statusText}`);
  }

  return true;
};

export const scanChatHistory = async (email: string, chatId: string, query: string, maxPages: number = 5): Promise<any[]> => {
  let messages: any[] = [];
  let currentNextLink: string | undefined = `/users/${email}/chats/${chatId}/messages?$top=50`;
  let pagesProcessed = 0;
  const lowercaseQuery = query.toLowerCase();

  try {
    while (currentNextLink && pagesProcessed < maxPages) {
      const data = await fetchChatMessages(email, chatId, currentNextLink);

      const matches = data.messages.filter((msg: any) =>
        msg.content.toLowerCase().includes(lowercaseQuery) ||
        msg.senderName.toLowerCase().includes(lowercaseQuery)
      );

      messages = [...messages, ...matches];
      currentNextLink = data.nextLink;
      pagesProcessed++;

      // If we already found a good number of results, we can stop early to be responsive
      if (messages.length >= 20) break;
    }

    return messages;
  } catch (error) {
    console.error("History scan failed:", error);
    throw error;
  }
};

export const fetchDevices = async (): Promise<any[]> => {
  try {
    let allDevices: any[] = [];
    let endpoint: string | undefined = "/devices?$top=100&$select=id,displayName,deviceId,operatingSystem,operatingSystemVersion,model,manufacturer,isManaged,isCompliant,approximateLastSignInDateTime,accountEnabled,trustType,complianceState";

    while (endpoint) {
      const data = await graphFetch(endpoint);
      if (data.value) {
        allDevices = [...allDevices, ...data.value];
      }
      endpoint = data["@odata.nextLink"];
    }

    return allDevices;
  } catch (error) {
    console.error("Error fetching devices list:", error);
    return [];
  }
};

export const fetchDirectoryRoles = async (): Promise<any[]> => {
  try {
    const data = await graphFetch("/directoryRoles?$select=id,displayName,description,roleTemplateId");
    return data.value || [];
  } catch (error) {
    console.error("Error fetching directory roles:", error);
    return [];
  }
};

export const fetchRoleDefinitions = async (): Promise<any[]> => {
  try {
    // Fetches all available directory roles, not just activated ones
    const data = await graphFetch("/roleManagement/directory/roleDefinitions?$select=id,displayName,description");
    return data.value || [];
  } catch (error) {
    console.error("Error fetching role definitions:", error);
    return [];
  }
};

export const fetchTeamChannels = async (teamId: string) => {
  const data = await graphFetch(`/teams/${teamId}/channels?$select=id,displayName,description`);
  return data.value.map((c: any) => ({
    id: c.id,
    displayName: c.displayName,
    description: c.description,
  }));
};

export const fetchChannelMessages = async (teamId: string, channelId: string, nextLink?: string) => {
  const endpoint = nextLink || `/teams/${teamId}/channels/${channelId}/messages?$top=20`;
  const data = await graphFetch(endpoint);

  const messages = data.value.map((m: any) => {
    let content = stripHtml(m.body?.content || "");

    // Handle System Messages (Event Details)
    if (!content && m.eventDetail) {
      const detail = m.eventDetail;
      const type = detail["@odata.type"] || "";

      if (type.includes("membersAdded")) {
        content = "Members were added to the channel.";
      } else if (type.includes("membersDeleted")) {
        content = "Members were removed from the channel.";
      } else if (type.includes("channelRenamed")) {
        content = `Channel was renamed to: ${detail.channelDisplayName}`;
      } else if (type.includes("channelAdded")) {
        content = "Channel was created.";
      } else if (type.includes("tabUpdated")) {
        content = "A tab was updated.";
      } else {
        content = "System Event";
      }
    }

    // Final fallback for blank messages
    if (!content && !m.attachments?.length) {
      content = "Message content unavailable";
    }

    const nonFileContentTypes = new Set(["messageReference", "forwardedMessageReference"]);
    const mappedAttachments = (m.attachments || [])
      .filter((a: any) => !nonFileContentTypes.has(a.contentType))
      .map((a: any) => {
        let name = (a.name || "").trim();
        if ((!name || name.toLowerCase() === "attachment" || name.toLowerCase() === "file") && a.contentUrl) {
          try {
            const cleanUrl = a.contentUrl.split("?")[0].split("#")[0];
            const lastSegment = cleanUrl.split("/").pop();
            if (lastSegment && lastSegment.includes(".")) {
              name = decodeURIComponent(lastSegment);
            }
          } catch (e) { }
        }
        if (!name || name.toLowerCase() === "attachment" || name.toLowerCase() === "file") {
          name = "Attached Document";
        }
        const extension = name.includes(".") ? name.split(".").pop()?.toUpperCase() || "FILE" : "FILE";
        return {
          id: a.id,
          contentType: a.contentType,
          contentUrl: a.contentUrl,
          name,
          extension,
        };
      });

    return {
      id: m.id,
      senderName: m.from?.user?.displayName || "System",
      content,
      createdDateTime: m.createdDateTime,
      attachments: [
        ...mappedAttachments,
        // Detect hosted content (inline images) in channel messages
        ...(m.body?.content?.matchAll(/src="https:\/\/graph\.microsoft\.com\/v1\.0\/teams\/([^\/]+)\/channels\/([^\/]+)\/messages\/([^\/]+)\/hostedContents\/([^\/]+)\/\$value"/g) || []).map((match: any) => ({
          id: match[4],
          contentType: "image/hosted",
          contentUrl: match[0].split('"')[1],
          name: "Inline Image",
          extension: "PNG",
          isHosted: true,
          hostedInfo: {
            teamId: match[1],
            channelId: match[2],
            messageId: match[3],
            contentId: match[4]
          }
        }))
      ],
    };
  });

  return {
    messages,
    nextLink: data["@odata.nextLink"],
  };
};

export const fetchChannelHostedContent = async (teamId: string, channelId: string, messageId: string, contentId: string) => {
  const token = await getAccessToken();
  const url = `/microsoft-graph/v1.0/teams/${teamId}/channels/${channelId}/messages/${messageId}/hostedContents/${contentId}/$value`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) return null;
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

export const fetchRoleMembers = async (roleId: string): Promise<any[]> => {
  try {
    const data = await graphFetch(`/directoryRoles/${roleId}/members?$select=id,displayName,mail,userPrincipalName`);
    return data.value || [];
  } catch (error) {
    console.error(`Error fetching members for role ${roleId}:`, error);
    return [];
  }
};

export const assignRoleToUser = async (roleId: string, userId: string): Promise<boolean> => {
  const token = await getAccessToken();

  let roleDefinitionId = roleId;
  let isLegacy = false;

  if (!roleId.startsWith("definition:")) {
    try {
      const roleResp = await fetch(`/microsoft-graph/v1.0/directoryRoles/${roleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (roleResp.ok) {
        const roleData = await roleResp.json();
        roleDefinitionId = roleData.roleTemplateId;
      } else {
        isLegacy = true;
      }
    } catch (e) {
      isLegacy = true;
    }
  } else {
    roleDefinitionId = roleId.replace("definition:", "");
  }

  if (roleDefinitionId && !isLegacy) {
    try {
      const payload = {
        "@odata.type": "#microsoft.graph.unifiedRoleAssignment",
        "roleDefinitionId": roleDefinitionId,
        "principalId": userId,
        "directoryScopeId": "/"
      };

      const response = await fetch(`/microsoft-graph/v1.0/roleManagement/directory/roleAssignments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) return true;

      const errorData = await response.json().catch(() => ({}));
      if (response.status === 403) {
        throw new Error(`Insufficient Privileges: Your Azure App Registration is missing the 'RoleManagement.ReadWrite.Directory' Application permission. Please grant this and apply Admin Consent.`);
      }
      throw new Error(errorData.error?.message || `Graph API error: ${response.statusText}`);
    } catch (e: any) {
      if (e.message.includes("Insufficient Privileges")) throw e;
      console.warn("Unified role assignment failed, falling back to legacy endpoint", e);
    }
  }

  const cleanRoleId = roleId.startsWith("definition:") ? roleId.replace("definition:", "") : roleId;
  const url = `/microsoft-graph/v1.0/directoryRoles/${cleanRoleId}/members/$ref`;
  const payload = {
    "@odata.id": `https://graph.microsoft.com/v1.0/directoryObjects/${userId}`
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (response.status === 403) {
      throw new Error(`Insufficient Privileges: Azure App requires 'RoleManagement.ReadWrite.Directory' or 'Directory.ReadWrite.All' Application permissions.`);
    }
    throw new Error(errorData.error?.message || `Graph API error: ${response.statusText}`);
  }

  return true;
};

export const removeRoleFromUser = async (roleId: string, userId: string): Promise<boolean> => {
  const token = await getAccessToken();

  try {
    const roleResp = await fetch(`/microsoft-graph/v1.0/directoryRoles/${roleId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const roleData = await roleResp.json();
    const roleTemplateId = roleData.roleTemplateId;

    if (roleTemplateId) {
      const assignmentsResp = await fetch(`/microsoft-graph/v1.0/roleManagement/directory/roleAssignments?$filter=principalId eq '${userId}' and roleDefinitionId eq '${roleTemplateId}'`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const assignmentsData = await assignmentsResp.json();

      if (assignmentsData && assignmentsData.value && assignmentsData.value.length > 0) {
        const assignmentId = assignmentsData.value[0].id;

        const delResp = await fetch(`/microsoft-graph/v1.0/roleManagement/directory/roleAssignments/${assignmentId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` }
        });

        if (delResp.ok) return true;

        if (delResp.status === 403) {
          throw new Error(`Insufficient Privileges: Your Azure App Registration is missing the 'RoleManagement.ReadWrite.Directory' Application permission.`);
        }
      }
    }
  } catch (e: any) {
    if (e.message.includes("Insufficient Privileges")) throw e;
    console.warn("Unified role assignment removal failed, falling back to directoryRoles endpoint", e);
  }

  const url = `/microsoft-graph/v1.0/directoryRoles/${roleId}/members/${userId}/$ref`;

  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (response.status === 403) {
      throw new Error(`Insufficient Privileges: Azure App requires 'RoleManagement.ReadWrite.Directory' or 'Directory.ReadWrite.All' Application permissions.`);
    }
    throw new Error(errorData.error?.message || `Graph API error: ${response.statusText}`);
  }

  return true;
};

export const fetchUserRoles = async (userId: string): Promise<any[]> => {
  try {
    const data = await graphFetch(`/users/${userId}/memberOf?$select=id,displayName,@odata.type`);
    const memberships = data.value || [];
    return memberships.filter((m: any) => m["@odata.type"] === "#microsoft.graph.directoryRole");
  } catch (error) {
    console.error(`Error fetching roles for user ${userId}:`, error);
    return [];
  }
};

