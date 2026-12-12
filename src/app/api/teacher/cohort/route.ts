import { computeCohortAnalytics } from '@/lib/analytics'
import { getAuthenticatedUser, getServerAdminDataClient, getServerUserProfile } from '@/lib/amplify-server'
import type { CurriculumObjective, CurriculumTopic, DialogAttempt, UserProfile } from '@/lib/types'

export async function GET() {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 })
    }

    const profile = await getServerUserProfile(sessionCtx.user.id)
    if (!profile || (profile.role !== 'teacher' && profile.role !== 'admin')) {
      return Response.json(
        { error: 'Teacher role required to access cohort misconception analytics.' },
        { status: 403 }
      )
    }

    const adminDb = getServerAdminDataClient()
    const [topicsRes, objectivesRes, profilesRes, attemptsRes] = await Promise.all([
      adminDb.from('curriculum_topics').select('*').order('sort_order', { ascending: true }),
      adminDb.from('curriculum_objectives').select('*').order('sort_order', { ascending: true }),
      adminDb.from('user_profiles').select('*'),
      adminDb.from('dialog_attempts').select('*').order('created_at', { ascending: false }).limit(500),
    ])

    const analytics = computeCohortAnalytics({
      topics: (topicsRes.data ?? []) as CurriculumTopic[],
      objectives: (objectivesRes.data ?? []) as CurriculumObjective[],
      profiles: (profilesRes.data ?? []) as UserProfile[],
      attempts: (attemptsRes.data ?? []) as DialogAttempt[],
    })

    return Response.json({ analytics })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load cohort analytics.'
    return Response.json({ error: message }, { status: 500 })
  }
}
