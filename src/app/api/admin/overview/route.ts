import { computeAdminCalibrationReport, computeCohortAnalytics } from '@/lib/analytics'
import { getAuthenticatedUser, getServerAdminDataClient, getServerUserProfile } from '@/lib/amplify-server'
import { getBedrockRegion, getConfiguredPanelModels } from '@/lib/bedrock-panel'
import { isS3Configured } from '@/lib/s3-storage'
import type { CurriculumObjective, CurriculumTopic, DialogAttempt, QuizSession, UserProfile } from '@/lib/types'

export async function GET() {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 })
    }

    const profile = await getServerUserProfile(sessionCtx.user.id)
    if (!profile || profile.role !== 'admin') {
      return Response.json({ error: 'Admin role required.' }, { status: 403 })
    }

    const adminDb = getServerAdminDataClient()
    const [topicsRes, objectivesRes, profilesRes, attemptsRes, quizzesRes] = await Promise.all([
      adminDb.from('curriculum_topics').select('*').order('sort_order', { ascending: true }),
      adminDb.from('curriculum_objectives').select('*').order('sort_order', { ascending: true }),
      adminDb.from('user_profiles').select('*').order('created_at', { ascending: false }),
      adminDb.from('dialog_attempts').select('*').order('created_at', { ascending: false }).limit(500),
      adminDb.from('quiz_sessions').select('*').order('created_at', { ascending: false }).limit(200),
    ])

    const topics = (topicsRes.data ?? []) as CurriculumTopic[]
    const objectives = (objectivesRes.data ?? []) as CurriculumObjective[]
    const profiles = (profilesRes.data ?? []) as UserProfile[]
    const attempts = (attemptsRes.data ?? []) as DialogAttempt[]
    const quizzes = (quizzesRes.data ?? []) as QuizSession[]

    const calibration = computeAdminCalibrationReport({ attempts, objectives })
    const cohort = computeCohortAnalytics({ topics, objectives, profiles, attempts })

    return Response.json({
      calibration,
      users: profiles,
      totals: {
        topics: topics.length,
        objectives: objectives.length,
        customObjectives: objectives.filter((o) => Boolean(o.authored_by)).length,
        quizSessions: quizzes.length,
        avgMasteryScore: cohort.avgMasteryScore,
        efalLearnersSupported: cohort.efalLearnersSupported,
      },
      infrastructure: {
        amplifyBackendConfigured: Boolean(
          process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
        ),
        bedrockRegion: getBedrockRegion(),
        configuredModels: getConfiguredPanelModels().map((m) => ({ id: m.id, label: m.label })),
        s3Configured: isS3Configured(),
        rlsProtectedTables: [
          'user_profiles',
          'dialog_attempts',
          'coach_messages',
          'quiz_sessions',
        ],
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load admin calibration report.'
    return Response.json({ error: message }, { status: 500 })
  }
}
