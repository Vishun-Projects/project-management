'use server';

import * as ldapLib from '@/lib/ldap';
import { revalidatePath } from 'next/cache';
import { recordAuditLog, AuditSource } from '@/lib/audit';

export async function fetchAllLdapUsersAction(query: string = '*') {
  try {
    const users = await ldapLib.searchLdapUsers(query);
    return { success: true, data: users };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function addLdapUserAction(formData: any) {
  try {
    const result = await ldapLib.addLdapUser(formData);
    if (result.success) {
      await recordAuditLog(
        `SUCCESS: Created Domain User [${formData.displayName}] (${formData.mail})`,
        "INFO",
        AuditSource.DOMAIN,
        { formData }
      );
      revalidatePath('/enterprise');
    } else {
      await recordAuditLog(
        `FAILURE: Failed to create Domain User [${formData.displayName}] - ${result.message}`,
        "ERROR",
        AuditSource.DOMAIN
      );
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function updateLdapUserAction(dn: string, attributes: any) {
  try {
    const result = await ldapLib.updateLdapUser(dn, attributes);
    if (result.success) {
      await recordAuditLog(
        `SUCCESS: Updated Domain User [${attributes.displayName || dn}]`,
        "INFO",
        AuditSource.DOMAIN,
        { dn, attributes }
      );
      revalidatePath('/enterprise');
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function deleteLdapUserAction(dn: string) {
  try {
    const result = await ldapLib.deleteLdapUser(dn);
    if (result.success) {
      await recordAuditLog(
        `SUCCESS: Deleted Domain User [${dn}]`,
        "WARNING",
        AuditSource.DOMAIN,
        { dn }
      );
      revalidatePath('/enterprise');
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function resetLdapPasswordAction(dn: string, password: string) {
  try {
    const result = await ldapLib.resetLdapPassword(dn, password);
    if (result.success) {
      await recordAuditLog(
        `SUCCESS: Password Reset for [${dn}]`,
        "SECURITY",
        AuditSource.DOMAIN,
        { dn }
      );
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function toggleLdapFlagAction(dn: string, type: string, on: boolean, currentUAC: number) {
  try {
    const result = await ldapLib.toggleLdapFlag(dn, type, on, currentUAC);
    if (result.success) {
      await recordAuditLog(
        `SUCCESS: Toggled Flag [${type}] to [${on ? 'ON' : 'OFF'}] for [${dn}]`,
        "INFO",
        AuditSource.DOMAIN,
        { dn, type, on }
      );
      revalidatePath('/enterprise');
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function testLdapConnectionAction() {
  return await ldapLib.testLdapConnection();
}
