/**
 * Manager Whitelist Utility (Frontend)
 * Only whitelisted emails can manage managers
 * This should match the backend whitelist configuration
 */

const MANAGER_WHITELIST = ['maxb47163@gmail.com'];

/**
 * Check if an email is whitelisted to manage managers
 * @param email - Email address to check
 * @returns true if email is whitelisted
 */
export function isManagerWhitelisted(email: string | undefined | null): boolean {
  if (!email) return false;
  return MANAGER_WHITELIST.includes(email.toLowerCase().trim());
}

/**
 * Get all whitelisted emails
 * @returns Array of whitelisted emails
 */
export function getManagerWhitelist(): string[] {
  return [...MANAGER_WHITELIST];
}

