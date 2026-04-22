import { NextRequest } from "next/server";
import { getAzureAccessToken } from "@/app/actions";

export const dynamic = "force-dynamic";

// ── Helpers ──────────────────────────────────────────────────────────────────
const csvCell = (v: unknown): string => {
  const s = String(v ?? "").replace(/"/g, '""');
  return /[,"\n\r]/.test(s) ? `"${s}"` : s;
};

const csvRow = (cells: unknown[]): string =>
  cells.map(csvCell).join(",") + "\n";

const HEADERS = [
  "Date & Time",
  "Level",
  "Activity",
  "Operation Type",
  "Target Name",
  "Target Type",
  "Actor",
  "Result",
];

function getTargetName(log: any): string {
  if (!log.targetResources?.length) return "N/A";
  const p = log.targetResources[0];
  return p.displayName || p.userPrincipalName || "Unknown Object";
}
function getTargetType(log: any): string {
  return log.targetResources?.[0]?.type || "";
}
function formatDt(iso: string): string {
  if (!iso) return "";
  try {
    return new Date(iso)
      .toISOString()
      .replace("T", " ")
      .replace(/\.\d+Z$/, "");
  } catch {
    return iso;
  }
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const filterFrom = searchParams.get("from") ?? undefined; // ISO date-time e.g. 2024-04-01T00:00:00Z
  const filterTo   = searchParams.get("to")   ?? undefined;

  // Get a fresh OAuth token server-side
  let token: string;
  try {
    const data = await getAzureAccessToken();
    token = data.access_token;
  } catch (err: any) {
    return new Response(`Authentication failed: ${err.message}`, { status: 401 });
  }

  // Build initial Graph URL
  const filters: string[] = [];
  if (filterFrom) filters.push(`activityDateTime ge ${filterFrom}`);
  if (filterTo)   filters.push(`activityDateTime le ${filterTo}`);
  const filterClause = filters.length
    ? `&$filter=${encodeURIComponent(filters.join(" and "))}`
    : "";
  const initialUrl = `https://graph.microsoft.com/v1.0/auditLogs/directoryAudits?$top=999&$orderby=activityDateTime desc${filterClause}`;

  // Filename based on range
  const from = filterFrom ? filterFrom.split("T")[0] : "all";
  const to   = filterTo   ? filterTo.split("T")[0]   : "now";
  const filename = `audit_logs_${from}_to_${to}.csv`;

  // ── Streaming response ─────────────────────────────────────────────────────
  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();

      // CSV header row
      controller.enqueue(enc.encode(csvRow(HEADERS)));

      let nextUrl: string | null = initialUrl;
      let pageCount = 0;

      while (nextUrl) {
        let data: any;
        try {
          const res = await fetch(nextUrl, {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          });

          if (!res.ok) {
            const err = await res.text().catch(() => res.statusText);
            controller.enqueue(enc.encode(`\n# Graph API error on page ${pageCount + 1}: ${err}\n`));
            break;
          }

          data = await res.json();
        } catch (fetchErr: any) {
          controller.enqueue(enc.encode(`\n# Network error: ${fetchErr.message}\n`));
          break;
        }

        const rows: any[] = data.value ?? [];
        for (const log of rows) {
          controller.enqueue(
            enc.encode(
              csvRow([
                formatDt(log.activityDateTime),
                log.category ?? "",
                log.activityDisplayName ?? "",
                log.operationType ?? "",
                getTargetName(log),
                getTargetType(log),
                log.initiatedBy?.user?.userPrincipalName ||
                  log.initiatedBy?.app?.displayName ||
                  "System",
                log.result ?? "",
              ])
            )
          );
        }

        pageCount++;
        nextUrl = data["@odata.nextLink"] ?? null;
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Transfer-Encoding": "chunked",
      // Prevent buffering in Vercel / nginx
      "X-Accel-Buffering": "no",
      "Cache-Control": "no-store",
    },
  });
}
