/**
 * DIRECT GRAPH INTERFACE
 * No-package implementation using native fetch to avoid "limiting" SDKs.
 * Uses the Client Credentials flow to utilize the full "Application" permissions granted.
 */

export async function getGraphAccessToken(): Promise<string> {
  const tenantId = process.env.AZURE_TENANT_ID;
  const clientId = process.env.AZURE_CLIENT_ID;
  const clientSecret = process.env.AZURE_CLIENT_SECRET;

  if (!tenantId || !clientId || !clientSecret) {
    throw new Error("Missing Azure AD credentials (TenantID, ClientID, or ClientSecret).");
  }

  const url = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;
  
  const params = new URLSearchParams();
  params.append('client_id', clientId);
  params.append('client_secret', clientSecret);
  params.append('scope', 'https://graph.microsoft.com/.default');
  params.append('grant_type', 'client_credentials');

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
    next: { revalidate: 3500 } // Cache token for 1 hour (minus buffer)
  });

  if (!response.ok) {
     const err = await response.text();
     throw new Error(`Graph Auth Failed: ${err}`);
  }

  const data = await response.json();
  return data.access_token;
}

export async function callGraph(endpoint: string, method: string = 'GET', body: any = null) {
  const token = await getGraphAccessToken();
  const url = `https://graph.microsoft.com/v1.0${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const options: RequestInit = {
    method,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    }
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Graph API Error (${endpoint}): ${err}`);
  }

  return await response.json();
}
