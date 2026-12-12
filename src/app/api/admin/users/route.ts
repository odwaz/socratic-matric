import { getAuthenticatedUser, getServerAdminDataClient, getServerUserProfile } from '@/lib/amplify-server'
import type { UserProfile, UserRole } from '@/lib/types'

export async function PATCH(request: Request) {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 })
    }

    const caller = await getServerUserProfile(sessionCtx.user.id)
    if (!caller || caller.role !== 'admin') {
      return Response.json({ error: 'Admin role required.' }, { status: 403 })
    }

    const body = (await request.json()) as { userId?: string; role?: UserRole }
    const userId = String(body.userId ?? '').trim()
    const nextRole = body.role

    if (!userId || (nextRole !== 'learner' && nextRole !== 'teacher' && nextRole !== 'admin')) {
      return Response.json({ error: 'Valid userId and role (learner, teacher, admin) are required.' }, { status: 400 })
    }
    if (userId === sessionCtx.user.id && nextRole !== 'admin') {
      return Response.json({ error: 'You cannot remove your own admin privileges.' }, { status: 400 })
    }

    const adminDb = getServerAdminDataClient()
    const { data, error } = await adminDb
      .from('user_profiles')
      .update({ role: nextRole })
      .eq('id', userId)
      .select('*')
      .single()

    if (error || !data) {
      return Response.json({ error: error?.message ?? 'User not found.' }, { status: 404 })
    }

    return Response.json({ user: data as UserProfile })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update user role.'
    return Response.json({ error: message }, { status: 500 })
  }
}
