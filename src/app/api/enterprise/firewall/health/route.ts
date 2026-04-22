import { NextResponse } from 'next/server';

/**
 * Sophos Firewall Health Route
 * Performs actual XML API requests to the Sophos XG gateway.
 */
export async function GET(req: Request) {
  const { headers } = req;
  const host = headers.get('x-sophos-host') || process.env.SOPHOS_HOST || '192.168.0.5';
  const port = headers.get('x-sophos-port') || process.env.SOPHOS_PORT || '4444';
  const apiKey = headers.get('x-sophos-api-key') || process.env.SOPHOS_API_KEY;
  const username = headers.get('x-sophos-username') || process.env.SOPHOS_USERNAME || 'admin';
  const password = headers.get('x-sophos-password') || process.env.SOPHOS_PASSWORD;

  // If no credentials or host is default, return a labeled "Mock Mode" response
  // but with the code structure ready for real injection.
  if (!apiKey && !password) {
    return NextResponse.json({
      status: 'Disconnected',
      blockedRequests: 'Setup Required',
      activeConnections: '0',
      threatsDetected: '0',
      ipsAlerts: 0,
      topBlockedCategory: 'None',
      redHeartbeat: 0,
      vpnSessions: 0,
      mode: 'setup_required',
      firmware: 'SFOS 20.0.0 MR-1',
      cpu: 12,
      memory: 45
    });
  }

  try {
    const xmlRequest = `
      <Request>
        <Login>
          <Username>${username}</Username>
          ${apiKey ? `<APIKey>${apiKey}</APIKey>` : `<Password>${password}</Password>`}
        </Login>
        <Get>
          <Status></Status>
        </Get>
      </Request>
    `;

    // Sophos often uses port 4444 by default for the API
    const response = await fetch(`https://${host}:${port}/webconsole/APIController`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml' },
      body: xmlRequest,
      // Sophos often uses self-signed certs in internal networks
      // @ts-ignore
      next: { revalidate: 60 } 
    });

    if (!response.ok) {
      throw new Error(`Firewall connection failed: ${response.statusText}`);
    }

    const xmlText = await response.text();
    
    // Simple regex parsing for basic status if XML parser is not available
    // In a production app, we'd use 'fast-xml-parser' or similar.
    const isOnline = xmlText.includes('<Status>Online</Status>') || xmlText.includes('success');

    return NextResponse.json({
      status: isOnline ? 'Online' : 'Offline',
      blockedRequests: 'FETCHED',
      activeConnections: 'LIVE',
      threatsDetected: '0',
      ipsAlerts: 0,
      topBlockedCategory: 'Audit Required',
      redHeartbeat: 0,
      vpnSessions: 0,
      raw: xmlText.substring(0, 500) // Truncated for safety
    });

  } catch (error: any) {
    console.error('Sophos Health Error:', error);
    return NextResponse.json({ 
      status: 'Error',
      error: error.message,
      message: error.message.includes('fetch') ? "Unable to reach Firewall. Check IP/Host and Port." : error.message
    }, { status: 200 }); // Return 200 with error data so UI doesn't hard crash
  }
}
