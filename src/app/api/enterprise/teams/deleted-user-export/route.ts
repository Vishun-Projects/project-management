import { NextRequest, NextResponse } from "next/server";
import {
  buildDeletedUserRecoveryReport,
  buildDeletedUserTeamsUi,
  fetchDeletedUsers,
  listActiveUsersForParticipantScan,
} from "@/lib/deleted-user-recovery";

function parseParticipantEmails(raw: string | null): string[] | undefined {
  if (!raw) return undefined;
  const emails = raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return emails.length > 0 ? emails : undefined;
}

/** Read-only endpoint — GET requests to Graph only, no Azure mutations. */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode");

    if (mode === "deleted-users") {
      const users = await fetchDeletedUsers();
      return NextResponse.json({ readOnly: true, users });
    }

    if (mode === "participants") {
      const limit = Number(searchParams.get("limit") || "25");
      const participants = await listActiveUsersForParticipantScan(
        Number.isFinite(limit) ? limit : 25,
      );
      return NextResponse.json({ readOnly: true, participants });
    }

    if (searchParams.get("format") === "teams-ui") {
      const payload = await buildDeletedUserTeamsUi({
        deletedUserId: searchParams.get("deletedUserId") || undefined,
        deletedUserUpn: searchParams.get("deletedUserUpn") || undefined,
        maxMessagesPerChat: Number(searchParams.get("maxMessagesPerChat") || "500"),
        maxChatPages: Number(searchParams.get("maxChatPages") || "20"),
      });
      return NextResponse.json(payload);
    }

    const participantEmails =
      parseParticipantEmails(searchParams.get("participants")) ||
      (searchParams.get("scanDirectory") === "true"
        ? await listActiveUsersForParticipantScan(
            Number(searchParams.get("participantLimit") || "25"),
          )
        : undefined);

    const report = await buildDeletedUserRecoveryReport({
      deletedUserId: searchParams.get("deletedUserId") || undefined,
      deletedUserUpn: searchParams.get("deletedUserUpn") || undefined,
      participantEmails,
      includeChannel: searchParams.get("includeChannel") !== "false",
      includeSelfChat: searchParams.get("includeSelfChat") !== "false",
      includeAllDeletedUserChats: searchParams.get("includeAllDeletedUserChats") === "true",
      maxChannelPages: Number(searchParams.get("maxChannelPages") || "50"),
      maxMessagesPerChat: Number(searchParams.get("maxMessagesPerChat") || "500"),
      maxChatPages: Number(searchParams.get("maxChatPages") || "20"),
    });

    return NextResponse.json(report);
  } catch (error: unknown) {
    console.error("Deleted user export failed:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to export deleted user Teams data",
      },
      { status: 500 },
    );
  }
}
