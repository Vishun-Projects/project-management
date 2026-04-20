'use server';

import prisma from "@/lib/prisma";
import { AuditSource } from "@/lib/audit";

export async function fetchLdapAuditLogsAction() {
  try {
    const logs = await prisma.log.findMany({
      where: {
        source: AuditSource.DOMAIN
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 100 // Last 100 logs
    });

    // Map Prisma logs to match the UI's expectations (Azure-like structure)
    return {
      success: true,
      value: logs.map(log => ({
        id: log.id,
        activityDateTime: log.createdAt.toISOString(),
        category: log.type, // INFO, ERROR, WARNING, SECURITY
        activityDisplayName: log.message.split(': ').slice(1).join(': ') || log.message,
        operationType: log.source,
        initiatedBy: {
          user: {
            userPrincipalName: log.message.split(': ')[0] || "System"
          }
        },
        result: log.type === 'ERROR' ? 'failure' : 'success',
        targetResources: [
          {
            displayName: "Domain Directory",
            type: "Domain Controller"
          }
        ]
      }))
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
