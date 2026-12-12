import { getAuthenticatedUser, getServerAdminDataClient, getServerUserProfile } from '@/lib/amplify-server'
import { gradeQuizSubmission } from '@/lib/nsc-quiz-bank'
import type { QuizSession, SubjectName } from '@/lib/types'

export async function GET() {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 })
    }
    const adminDb = getServerAdminDataClient()
    const { data, error } = await adminDb
      .from('quiz_sessions')
      .select('*')
      .eq('owner_id', sessionCtx.user.id)
      .order('created_at', { ascending: false })
      .limit(20)

    if (error) {
      return Response.json({ error: error.message }, { status: 500 })
    }
    return Response.json({ sessions: (data ?? []) as QuizSession[] })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load quiz history.'
    return Response.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Please sign in to save your NSC quiz result.' }, { status: 401 })
    }
    const profile = await getServerUserProfile(sessionCtx.user.id)
    if (profile && profile.role !== 'learner') {
      return Response.json(
        { error: 'Only learner accounts can submit timed NSC drill results.' },
        { status: 403 }
      )
    }

    const body = (await request.json()) as {
      subject?: SubjectName | 'Mixed'
      durationSeconds?: number
      submissions?: Array<{ questionId: string; selectedOptionId: string }>
    }

    const subject: SubjectName | 'Mixed' =
      body.subject === 'Mathematics' || body.subject === 'Physical Sciences' ? body.subject : 'Mixed'
    const durationSeconds = Math.max(1, Math.min(3600, Math.round(Number(body.durationSeconds ?? 60))))
    const submissions = Array.isArray(body.submissions) ? body.submissions : []

    if (submissions.length === 0) {
      return Response.json({ error: 'At least one answered quiz question is required.' }, { status: 400 })
    }

    const graded = gradeQuizSubmission(submissions)
    if (graded.totalQuestions === 0) {
      return Response.json({ error: 'No valid NSC quiz questions matched.' }, { status: 400 })
    }

    const adminDb = getServerAdminDataClient()
    const { data: saved, error } = await adminDb
      .from('quiz_sessions')
      .insert({
        owner_id: sessionCtx.user.id,
        subject,
        score: graded.score,
        correct_count: graded.correctCount,
        total_questions: graded.totalQuestions,
        duration_seconds: durationSeconds,
        weak_topics: graded.weakTopics,
        answers: graded.answers,
      })
      .select('*')
      .single()

    if (error || !saved) {
      return Response.json({ error: error?.message ?? 'Could not save quiz session.' }, { status: 500 })
    }

    return Response.json({ session: saved as QuizSession }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected quiz submission error.'
    return Response.json({ error: message }, { status: 500 })
  }
}
