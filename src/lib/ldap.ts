import ldap from 'ldapjs';

export interface LdapConfig {
  url: string;
  baseDn: string;
  serviceDn: string;
  servicePass: string;
}

export interface LdapUserEntry {
  dn: string;
  cn: string;
  sn: string;
  mail: string;
  givenName: string;
  displayName?: string;
  userPrincipalName?: string;
  sAMAccountName?: string;
  employeeID?: string;
  department?: string;
  title?: string;
  mobile?: string;
  physicalDeliveryOfficeName?: string;
  userAccountControl?: string;
  lockoutTime?: string;
  pwdLastSet?: string;
  manager?: string;
  [key: string]: any;
}

export async function createLdapClient() {
  const host = process.env.LDAP_HOST || 'localhost';
  const url = host.startsWith('ldap') ? host : `ldap://${host}`;
  
  if (!host) {
    throw new Error('LDAP_HOST not configured in environment.');
  }

  const client = ldap.createClient({
    url: [url],
    timeout: 5000,
    connectTimeout: 5000,
    tlsOptions: {
      rejectUnauthorized: false
    }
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
      filter: query === '*' 
        ? '(&(objectClass=user)(!(objectClass=computer)))'
        : `(&(objectClass=user)(!(objectClass=computer))(|(cn=*${query}*)(mail=*${query}*)(sn=*${query}*)(sAMAccountName=*${query}*)))`,
      scope: 'sub',
      attributes: [
        'dn', 'cn', 'sn', 'mail', 'givenName', 'displayName', 
        'userPrincipalName', 'sAMAccountName', 'employeeID', 
        'department', 'title', 'mobile', 'physicalDeliveryOfficeName',
        'userAccountControl', 'lockoutTime', 'pwdLastSet', 'manager', 'description',
        'wpBirthDate', 'wpJoinDate', 'wpGender', 'wpMaritalStatus', 'wpLevel', 'wpWorkType', 'wppersonalemail',
        'wpbirthdate', 'wpjoindate', 'wpgender', 'wpmaritalstatus', 'wplevel', 'wpworktype'
      ]
    };

    return new Promise<LdapUserEntry[]>((resolve, reject) => {
      const entries: LdapUserEntry[] = [];
      client.search(process.env.LDAP_BASE_DN || '', opts, (err, res) => {
        if (err) {
          client.unbind();
          return reject(err);
        }

        res.on('searchEntry', (entry) => {
          const pojo = entry.pojo;
          const attributes = pojo.attributes.reduce((acc: any, attr: any) => {
            acc[attr.type] = attr.values.length === 1 ? attr.values[0] : attr.values;
            return acc;
          }, {});
          
          if (attributes.description !== 'Admin') {
            entries.push({
              dn: pojo.objectName,
              ...attributes
            } as LdapUserEntry);
          }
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

export async function addLdapUser(attributes: any) {
  const client = await createLdapClient();
  const dn = `CN=${attributes.displayName},CN=Users,${process.env.LDAP_BASE_DN}`;
  
  await new Promise<void>((resolve, reject) => {
    client.bind(process.env.LDAP_SERVICE_DN || '', process.env.LDAP_SERVICE_PASS || '', (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  const entry = {
    objectClass: ['top', 'person', 'organizationalPerson', 'user'],
    ...attributes
  };

  const { password, ...cleanEntry } = entry;
  Object.keys(cleanEntry).forEach(key => {
    if (cleanEntry[key] === '' || cleanEntry[key] === null) delete cleanEntry[key];
  });

  return new Promise<{ success: boolean; message: string }>((resolve) => {
    client.add(dn, cleanEntry, async (err) => {
      if (err) {
        client.unbind();
        return resolve({ success: false, message: `Failed to create user: ${err.message}` });
      }

      try {
        if (password) {
          await resetLdapPasswordInternal(client, dn, password);
          const currentUACValue = parseInt(attributes.userAccountControl || '514');
          const finalUAC = currentUACValue - 2; // Ported from ad.php
          await modifyLdapAttributeInternal(client, dn, 'userAccountControl', finalUAC.toString());
          await modifyLdapAttributeInternal(client, dn, 'pwdLastSet', '0');
        }
        client.unbind();
        resolve({ success: true, message: 'User created successfully' });
      } catch (pwdErr: any) {
        client.unbind();
        resolve({ success: true, message: `User created but password/UAC failed: ${pwdErr.message}` });
      }
    });
  });
}

export async function updateLdapUser(dn: string, attributes: any) {
  const client = await createLdapClient();
  await new Promise<void>((resolve, reject) => {
    client.bind(process.env.LDAP_SERVICE_DN || '', process.env.LDAP_SERVICE_PASS || '', (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  const changes: ldap.Change[] = Object.keys(attributes).map(key => {
    return new ldap.Change({
      operation: 'replace',
      modification: {
        [key]: attributes[key]
      }
    });
  });

  return new Promise<{ success: boolean; message: string }>((resolve) => {
    client.modify(dn, changes, (err) => {
      client.unbind();
      if (err) resolve({ success: false, message: `Failed to update user: ${err.message}` });
      else resolve({ success: true, message: 'User updated successfully' });
    });
  });
}

export async function deleteLdapUser(dn: string) {
  const client = await createLdapClient();
  await new Promise<void>((resolve, reject) => {
    client.bind(process.env.LDAP_SERVICE_DN || '', process.env.LDAP_SERVICE_PASS || '', (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  return new Promise<{ success: boolean; message: string }>((resolve) => {
    client.del(dn, (err) => {
      client.unbind();
      if (err) resolve({ success: false, message: `Failed to delete user: ${err.message}` });
      else resolve({ success: true, message: 'User deleted successfully' });
    });
  });
}

export async function resetLdapPassword(dn: string, password: string) {
  const client = await createLdapClient();
  await new Promise<void>((resolve, reject) => {
    client.bind(process.env.LDAP_SERVICE_DN || '', process.env.LDAP_SERVICE_PASS || '', (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  try {
    await resetLdapPasswordInternal(client, dn, password);
    client.unbind();
    return { success: true, message: 'Password reset successfully' };
  } catch (err: any) {
    client.unbind();
    return { success: false, message: `Failed to reset password: ${err.message}` };
  }
}

async function resetLdapPasswordInternal(client: ldap.Client, dn: string, password: string) {
  const encodedPassword = Buffer.from(`"${password}"`, 'utf16le');
  const change = new ldap.Change({
    operation: 'replace',
    modification: {
      unicodePwd: encodedPassword
    }
  });

  return new Promise<void>((resolve, reject) => {
    client.modify(dn, change, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function modifyLdapAttributeInternal(client: ldap.Client, dn: string, attribute: string, value: string) {
  const change = new ldap.Change({
    operation: 'replace',
    modification: {
      [attribute]: value
    }
  });

  return new Promise<void>((resolve, reject) => {
    client.modify(dn, change, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export async function toggleLdapFlag(dn: string, type: string, on: boolean, currentUAC: number) {
  const client = await createLdapClient();
  await new Promise<void>((resolve, reject) => {
    client.bind(process.env.LDAP_SERVICE_DN || '', process.env.LDAP_SERVICE_PASS || '', (err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  let attribute = 'userAccountControl';
  let value: string | number = currentUAC;

  switch (type) {
    case 'ad': 
      const disabledFlag = 2;
      value = on ? (currentUAC | disabledFlag) : (currentUAC & ~disabledFlag);
      break;
    case 'pne': 
      const pneFlag = 65536;
      value = on ? (currentUAC | pneFlag) : (currentUAC & ~pneFlag);
      break;
    case 'al': 
      attribute = 'lockoutTime';
      value = '0';
      break;
    case 'umcp': 
      attribute = 'pwdLastSet';
      value = on ? '0' : '-1';
      break;
    case 'uccp':
      const uccpFlag = 64;
      value = on ? (currentUAC | uccpFlag) : (currentUAC & ~uccpFlag);
      break;
  }

  try {
    await modifyLdapAttributeInternal(client, dn, attribute, value.toString());
    client.unbind();
    return { success: true, message: 'Flag updated successfully', newVal: value };
  } catch (err: any) {
    client.unbind();
    return { success: false, message: `Failed to update flag: ${err.message}` };
  }
}
