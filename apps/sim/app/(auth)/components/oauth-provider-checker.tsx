'use server'

import { isAzureADConfigured, isSSOOnlyMode } from '@/lib/auth/azure-sso'
import { env } from '@/lib/env'
import { isProd } from '@/lib/environment'

export async function getOAuthProviderStatus() {
  const githubAvailable = !!(
    env.GITHUB_CLIENT_ID &&
    env.GITHUB_CLIENT_SECRET &&
    env.GITHUB_CLIENT_ID !== 'placeholder' &&
    env.GITHUB_CLIENT_SECRET !== 'placeholder'
  )

  const googleAvailable = !!(
    env.GOOGLE_CLIENT_ID &&
    env.GOOGLE_CLIENT_SECRET &&
    env.GOOGLE_CLIENT_ID !== 'placeholder' &&
    env.GOOGLE_CLIENT_SECRET !== 'placeholder'
  )

  const microsoftAvailable = isAzureADConfigured()
  const ssoOnlyMode = isSSOOnlyMode()

  return {
    githubAvailable: ssoOnlyMode ? false : githubAvailable, // Disable other providers in SSO mode
    googleAvailable: ssoOnlyMode ? false : googleAvailable, // Disable other providers in SSO mode
    microsoftAvailable,
    isProduction: isProd,
    ssoOnlyMode,
    emailPasswordEnabled: !ssoOnlyMode,
  }
}
