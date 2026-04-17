import ldap from 'ldapjs';

export interface LdapConfig {
  url: string;
  baseDn: string;
  serviceDn: string;
  servicePass: string;
}

export async function createLdapClient() {
  const url = process.env.LDAP_HOST ? `ldap://${process.env.LDAP_HOST}` : '';
  
  if (!url) {
    throw new Error('LDAP_HOST not configured in environment.');
  }

  const client = ldap.createClient({
    url: [url],
    timeout: 5000,
    connectTimeout: 5000,
  });

  return new Promise<ldap.Client>((resolve, reject) => {
    client.on('error', (err) => {
      reject(err);
    });

    client.on('connect', () => {
      resolve(client);
    });
  });
}

export async function testLdapConnection() {
  try {
    const client = await createLdapClient();
    
    return new Promise<{ success: boolean; message: string }>((resolve) => {
      client.bind(
        process.env.LDAP_SERVICE_DN || '',
        process.env.LDAP_SERVICE_PASS || '',
        (err) => {
          if (err) {
            client.unbind();
            resolve({ success: false, message: err.message });
          } else {
            client.unbind();
            resolve({ success: true, message: 'Successfully connected to LDAP directory.' });
          }
        }
      );
    });
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function searchLdapUsers(query: string = '*') {
  try {
    const client = await createLdapClient();
    await new Promise<void>((resolve, reject) => {
      client.bind(process.env.LDAP_SERVICE_DN || '', process.env.LDAP_SERVICE_PASS || '', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const opts: ldap.SearchOptions = {
      filter: `(|(cn=*${query}*)(mail=*${query}*)(sn=*${query}*))`,
      scope: 'sub',
      attributes: ['dn', 'cn', 'sn', 'mail', 'givenName']
    };

    return new Promise<any[]>((resolve, reject) => {
      const entries: any[] = [];
      client.search(process.env.LDAP_BASE_DN || '', opts, (err, res) => {
        if (err) {
          client.unbind();
          return reject(err);
        }

        res.on('searchEntry', (entry) => {
          entries.push(entry.pojo);
        });

        res.on('error', (err) => {
          client.unbind();
          reject(err);
        });

        res.on('end', () => {
          client.unbind();
          resolve(entries);
        });
      });
    });
  } catch (err) {
    console.error('LDAP Search Error:', err);
    return [];
  }
}
