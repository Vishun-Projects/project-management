import prisma from "./prisma";
import { generateShortId } from "./id-utils";
import { getSession } from "./auth";

export enum AuditSource {
  CLOUD = "CLOUD_DIRECTORY",
  DOMAIN = "AD_DIRECTORY",
  SYSTEM = "SYSTEM"
}

export async function recordAuditLog(
  message: string,
  type: string = "INFO",
  source: AuditSource = AuditSource.DOMAIN,
  metadata: any = {}
) {
  try {
    const session = await getSession();
    const actor = session?.user?.email || "System";
    
    // Enrich message with actor info if available
    const enrichedMessage = actor !== "System" ? `${actor}: ${message}` : message;

    return await prisma.log.create({
      data: {
        shortId: generateShortId("LOG"),
        type,
        source,
        message: enrichedMessage,
        createdAt: new Date()
      }
    });
  } catch (err) {
    console.error("Failed to record audit log:", err);
    return null;
  }
}
