/**
 * Admin Email Utility
 * Only maxb47163@gmail.com can access certain features
 */

const ADMIN_EMAIL = 'maxb47163@gmail.com';

/**
 * Check if an email is the admin email
 * @param email - Email address to check
 * @returns true if email is the admin email
 */
export function isAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return email.toLowerCase().trim() === ADMIN_EMAIL.toLowerCase();
}

/**
 * Get the admin email
 * @returns Admin email address
 */
export function getAdminEmail(): string {
  return ADMIN_EMAIL;
}

