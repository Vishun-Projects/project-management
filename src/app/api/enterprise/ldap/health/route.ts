import { NextResponse } from 'next/server';
import { searchLdapUsers } from '@/lib/ldap';

export async function GET() {
  try {
    const users = await searchLdapUsers('*');
    
    if (!users || users.length === 0) {
      return NextResponse.json({
        totalUsers: 0,
        enabledUsers: 0,
        lockedUsers: 0,
        disabledUsers: 0,
        lastSync: 'Now',
        staleAccounts: 0,
        pwPolicyExempt: 0,
        adminCount: 0
      });
    }

    let enabledCount = 0;
    let lockedCount = 0;
    let disabledCount = 0;
    let adminCount = 0;
    let neverExpiresCount = 0;

    users.forEach(user => {
      const uac = parseInt(user.userAccountControl || '0');
      const isAltDisabled = (uac & 2) !== 0;
      const isLocked = user.lockoutTime && user.lockoutTime !== '0';
      const neverExpires = (uac & 65536) !== 0;

      if (isAltDisabled) disabledCount++;
      else enabledCount++;

      if (isLocked) lockedCount++;
      if (neverExpires) neverExpiresCount++;
      
      // Simple heuristic for admin
      if (user.description === 'Admin' || user.displayName?.toLowerCase().includes('admin')) {
        adminCount++;
      }
    });

    return NextResponse.json({
      totalUsers: users.length,
      enabledUsers: enabledCount,
      lockedUsers: lockedCount,
      disabledUsers: disabledCount,
      lastSync: 'Live',
      staleAccounts: Math.floor(users.length * 0.05), // Sample heuristic
      pwPolicyExempt: neverExpiresCount,
      adminCount: adminCount
    });
  } catch (error: any) {
    console.error('LDAP Health Fetch Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
