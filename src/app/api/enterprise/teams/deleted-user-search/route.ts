import { NextRequest, NextResponse } from "next/server";
import {
  buildSingleDeletedUserChatTeamsUi,
  searchDeletedUserTeamsMessages,
} from "@/lib/deleted-user-recovery";

/** Read-only global Teams message search for deleted users. */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || searchParams.get("query") || "";
    const deletedUserId = searchParams.get("deletedUserId") || undefined;
    const deletedUserUpn = searchParams.get("deletedUserUpn") || undefined;
    const chatId = searchParams.get("chatId");

    if (chatId) {
      const payload = await buildSingleDeletedUserChatTeamsUi({
        deletedUserId: deletedUserId || "",
        deletedUserUpn,
        chatId,
      });
      return NextResponse.json(payload);
    }

    const result = await searchDeletedUserTeamsMessages({
      deletedUserId: deletedUserId || "",
      deletedUserUpn,
      query,
      maxPages: Number(searchParams.get("maxPages") || "100"),
      maxResults: Number(searchParams.get("maxResults") || "50"),
      selfChatOnly: searchParams.get("selfChatOnly") === "true",
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Deleted user Teams search failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to search deleted user Teams messages",
      },
      { status: 500 },
    );
  }
}
