/**
 * Azure AD SSO utilities for validating user access
 */

import { env, isTruthy } from '@/lib/env'
import { createLogger } from '@/lib/logs/console/logger'

const logger = createLogger('AzureSSO')

/**
 * Check if SSO-only mode is enabled
 */
export function isSSOOnlyMode(): boolean {
  return isTruthy(env.SSO_ONLY_MODE)
}

/**
 * Check if a user email is allowed to access the system
 * Since users are managed in Azure AD, we allow all Azure AD users
 * Optional: Add domain/email restrictions if needed for multi-tenant scenarios
 */
export function isUserAllowed(email: string): boolean {
  if (!email) {
    logger.warn('No email provided for user access check')
    return false
  }

  const normalizedEmail = email.toLowerCase().trim()

  // Optional: Check specific email restrictions (if configured)
  if (env.AZURE_AD_ALLOWED_EMAILS) {
    const allowedEmails = env.AZURE_AD_ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase())

    const isAllowed = allowedEmails.includes(normalizedEmail)
    logger.info(`User ${isAllowed ? 'allowed' : 'blocked'} via email allowlist`, {
      email: normalizedEmail,
    })
    return isAllowed
  }

  // Optional: Check domain restrictions (if configured)
  if (env.AZURE_AD_ALLOWED_DOMAINS) {
    const emailDomain = normalizedEmail.split('@')[1]
    if (emailDomain) {
      const allowedDomains = env.AZURE_AD_ALLOWED_DOMAINS.split(',').map((d) =>
        d.trim().toLowerCase()
      )

      const isAllowed = allowedDomains.includes(emailDomain)
      logger.info(`User ${isAllowed ? 'allowed' : 'blocked'} via domain allowlist`, {
        email: normalizedEmail,
        domain: emailDomain,
      })
      return isAllowed
    }
  }

  // Default: Allow all users from the Azure AD tenant
  // Azure AD authentication ensures they're valid users in your tenant
  logger.info('Allowing Azure AD tenant user', { email: normalizedEmail })
  return true
}

/**
 * Get the appropriate error message for unauthorized users
 */
export function getUnauthorizedMessage(): string {
  return 'Access restricted. Only users from your organization can access this application. Please contact your administrator if you believe this is an error.'
}

/**
 * Check if Azure AD SSO is properly configured
 */
export function isAzureADConfigured(): boolean {
  return !!(
    env.AZURE_AD_CLIENT_ID &&
    env.AZURE_AD_CLIENT_SECRET &&
    env.AZURE_AD_TENANT_ID &&
    env.AZURE_AD_CLIENT_ID !== 'placeholder' &&
    env.AZURE_AD_CLIENT_SECRET !== 'placeholder' &&
    env.AZURE_AD_TENANT_ID !== 'placeholder'
  )
}
