import { cookies } from 'next/headers'
import { createClient } from '@aws-amplifygen3/backend-client-js'
import { createServerAdmin, createServerAuth } from '@aws-amplifygen3/auth-js/server'
import { fromNodeProviderChain } from '@aws-sdk/credential-providers'
import type { UserProfile } from './types'

export function requireBackendEnv() {
  const url = process.env.AMPLIFY_BACKEND_URL
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  if (!url || !publishableKey) {
    throw new Error('AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY must be configured.')
  }
  return { url, publishableKey }
}

/**
 * Validates the incoming request's signed-in user via Amplify Gen 3 Better Auth.
 */
export async function getAuthenticatedUser() {
  const { url, publishableKey } = requireBackendEnv()
  const cookieStore = await cookies()
  const auth = createServerAuth({
    baseUrl: `${url}/auth`,
    publishableKey,
    cookies: cookieStore,
  })
  const { data, error } = await auth.getSession()
  if (error || !data?.session?.user) {
    return null
  }
  return {
    user: data.session.user,
    session: data.session,
  }
}

/**
 * Server-side service_role Data API client signed via AWS SigV4 (no static secret key).
 * Strictly server-side only; used for verified Teacher cohort analytics & demo seeding.
 */
export function getServerAdminDataClient() {
  const { url } = requireBackendEnv()
  return createClient(url, {
    awsCredentialsProvider: fromNodeProviderChain(),
  })
}

/**
 * Server-side service_role Auth Admin client for demo account provisioning.
 */
export function getServerAdminAuthClient() {
  const { url } = requireBackendEnv()
  return createServerAdmin({
    baseUrl: `${url}/auth`,
  })
}

export async function getServerUserProfile(userId: string): Promise<UserProfile | null> {
  const admin = getServerAdminDataClient()
  const { data } = await admin
    .from('user_profiles')
    .select('id, display_name, role, school_name, home_language, grade, created_at')
    .eq('id', userId)
    .maybeSingle()
  return (data as UserProfile | null) ?? null
}
