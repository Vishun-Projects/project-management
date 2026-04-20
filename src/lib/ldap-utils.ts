/**
 * Utilities for handling Active Directory / LDAP specific data formats
 */

/**
 * Parses LDAP Generalized Time (YYYYMMDDHHMMSS.0Z) to HTML Date Input format (YYYY-MM-DD)
 * @param ldapDate The LDAP date string
 * @returns ISO Date string (YYYY-MM-DD) or empty string if invalid
 */
export const parseLdapDate = (ldapDate: string | null | undefined): string => {
  if (!ldapDate || ldapDate.length < 8) return "";
  
  // Format: 20250303000000.0Z
  const year = ldapDate.substring(0, 4);
  const month = ldapDate.substring(4, 6);
  const day = ldapDate.substring(6, 8);
  
  // Return YYYY-MM-DD for HTML date inputs
  return `${year}-${month}-${day}`;
};

/**
 * Formats HTML Date Input string (YYYY-MM-DD) to LDAP Generalized Time (YYYYMMDDHHMMSS.0Z)
 * @param isoDate The ISO date string from input
 * @returns LDAP Date string
 */
export const formatToLdapDate = (isoDate: string | null | undefined): string => {
  if (!isoDate) return "";
  
  // Input: 2025-03-03
  // Output: 20250303000000.0Z
  const clean = isoDate.replace(/-/g, "");
  return `${clean}000000.0Z`;
};

/**
 * Safely extracts numeric ID from strings like "Web Developer (ID: 43)"
 * @param value The value from LDAP
 * @returns The extracted ID string
 */
export const extractLdapId = (value: string | null | undefined): string => {
  if (!value) return "";
  const match = value.match(/\(ID:\s*(\d+)\)/);
  return match ? match[1] : value;
};

/**
 * Extracts the Common Name (CN) from a Distinguished Name (DN)
 * @param dn The full DN string (e.g., CN=John Doe,OU=Users,...)
 * @returns The CN value (e.g., John Doe)
 */
export const extractCnFromDn = (dn: string | null | undefined): string => {
  if (!dn) return "";
  const match = dn.match(/CN=([^,]+)/i);
  return match ? match[1] : dn;
};
