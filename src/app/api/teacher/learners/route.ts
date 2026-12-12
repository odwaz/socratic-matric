import { getAuthenticatedUser, getServerAdminDataClient, getServerUserProfile } from '@/lib/amplify-server'
import type { CurriculumObjective, DialogAttempt, QuizSession, UserProfile } from '@/lib/types'

export async function GET() {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 })
    }

    const caller = await getServerUserProfile(sessionCtx.user.id)
    if (!caller || (caller.role !== 'teacher' && caller.role !== 'admin')) {
      return Response.json({ error: 'Teacher or Admin role required.' }, { status: 403 })
    }

    const adminDb = getServerAdminDataClient()
    const [profilesRes, attemptsRes, quizzesRes, objectivesRes] = await Promise.all([
      adminDb.from('user_profiles').select('*').eq('role', 'learner').order('display_name', { ascending: true }),
      adminDb.from('dialog_attempts').select('*').order('created_at', { ascending: false }).limit(500),
      adminDb.from('quiz_sessions').select('*').order('created_at', { ascending: false }).limit(200),
      adminDb.from('curriculum_objectives').select('id, title, topic_id, bloom_level'),
    ])

    const learners = (profilesRes.data ?? []) as UserProfile[]
    const attempts = (attemptsRes.data ?? []) as DialogAttempt[]
    const quizzes = (quizzesRes.data ?? []) as QuizSession[]
    const objectives = (objectivesRes.data ?? []) as Array<
      Pick<CurriculumObjective, 'id' | 'title' | 'topic_id' | 'bloom_level'>
    >
    const objTitleById = new Map(objectives.map((o) => [o.id, o.title]))

    const roster = learners.map((learner) => {
      const learnerAttempts = attempts.filter((a) => a.owner_id === learner.id)
      const learnerQuizzes = quizzes.filter((q) => q.owner_id === learner.id)

      const bestByObj = new Map<string, number>()
      for (const a of learnerAttempts) {
        const prev = bestByObj.get(a.objective_id) ?? -1
        if (a.overall_score > prev) bestByObj.set(a.objective_id, a.overall_score)
      }
      const bestScores = Array.from(bestByObj.values())
      const avgMastery =
        bestScores.length > 0
          ? Math.round(bestScores.reduce((s, v) => s + v, 0) / bestScores.length)
          : 0
      const masteredCount = bestScores.filter((s) => s >= 80).length
      const misconceptionCount = learnerAttempts.reduce(
        (sum, a) => sum + (a.detected_misconceptions?.length ?? 0),
        0
      )

      return {
        profile: learner,
        stats: {
          attemptCount: learnerAttempts.length,
          quizCount: learnerQuizzes.length,
          masteredCount,
          avgMastery,
          misconceptionCount,
        },
        attempts: learnerAttempts.map((a) => ({
          ...a,
          objectiveTitle: objTitleById.get(a.objective_id) ?? a.objective_id,
        })),
        quizzes: learnerQuizzes,
      }
    })

    return Response.json({ roster })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load learner roster.'
    return Response.json({ error: message }, { status: 500 })
  }
}
