import { NextRequest, NextResponse } from "next/server";
import { fetchDeletedUserChatMessagesPage } from "@/lib/deleted-user-recovery";

/** Read-only message pagination for deleted user chats. */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const deletedUserId = searchParams.get("deletedUserId");
    const chatId = searchParams.get("chatId");

    if (!deletedUserId || !chatId) {
      return NextResponse.json(
        { error: "deletedUserId and chatId are required" },
        { status: 400 },
      );
    }

    const result = await fetchDeletedUserChatMessagesPage({
      deletedUserId,
      chatId,
      nextLink: searchParams.get("nextLink") || undefined,
      maxPages: Number(searchParams.get("maxPages") || "10"),
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Deleted user chat messages failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load deleted user chat messages",
      },
      { status: 500 },
    );
  }
}
