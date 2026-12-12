'use client'

import { createClient } from '@aws-amplifygen3/backend-client-js'

let browserClient: ReturnType<typeof createClient<any>> | undefined

export function getAmplifyBackendUrl(): string {
  return process.env.AMPLIFY_BACKEND_URL ?? ''
}

export function getAmplifyPublishableKey(): string {
  return process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? ''
}

export function isBackendConfigured(): boolean {
  return Boolean(getAmplifyBackendUrl() && getAmplifyPublishableKey())
}

/**
 * Singleton browser client for Amplify Gen 3 Data API + Better Auth.
 * Uses sessionStore: 'cookie' so Next.js API route handlers (createServerAuth)
 * can validate the exact same signed-in session across cross-origin deployed backends.
 */
export function getBackendClient() {
  if (!browserClient) {
    const url = process.env.AMPLIFY_BACKEND_URL!
    const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!
    browserClient = createClient(url, key, {
      auth: {
        sessionStore: 'cookie',
      },
    })
  }
  return browserClient
}
