import { getAuthenticatedUser, getServerAdminDataClient } from '@/lib/amplify-server'
import { generateSocraticCoachReply } from '@/lib/bedrock-panel'
import type { CoachMessage, CurriculumObjective, DialogAttempt } from '@/lib/types'

export async function POST(request: Request) {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Please sign in to chat with the Socratic Coach.' }, { status: 401 })
    }

    const body = (await request.json()) as { attemptId?: number; question?: string }
    const attemptId = Number(body.attemptId)
    const question = String(body.question ?? '').trim()

    if (!Number.isFinite(attemptId) || attemptId <= 0) {
      return Response.json({ error: 'Valid attemptId is required.' }, { status: 400 })
    }
    if (question.length < 3 || question.length > 1000) {
      return Response.json({ error: 'Question must be between 3 and 1,000 characters.' }, { status: 400 })
    }

    const adminDb = getServerAdminDataClient()
    const { data: attemptRow } = await adminDb
      .from('dialog_attempts')
      .select('*')
      .eq('id', attemptId)
      .eq('owner_id', sessionCtx.user.id)
      .maybeSingle()

    if (!attemptRow) {
      return Response.json({ error: 'Attempt not found for this learner.' }, { status: 404 })
    }
    const attempt = attemptRow as DialogAttempt

    const { data: objectiveRow } = await adminDb
      .from('curriculum_objectives')
      .select('*')
      .eq('id', attempt.objective_id)
      .single()

    if (!objectiveRow) {
      return Response.json({ error: 'Objective not found.' }, { status: 404 })
    }

    const { data: historyRows } = await adminDb
      .from('coach_messages')
      .select('sender, message')
      .eq('attempt_id', attemptId)
      .eq('owner_id', sessionCtx.user.id)
      .order('created_at', { ascending: true })

    const history = (historyRows ?? []) as Array<{ sender: 'learner' | 'coach'; message: string }>

    const coachReply = await generateSocraticCoachReply({
      objective: objectiveRow as CurriculumObjective,
      learnerResponse: attempt.learner_response,
      feedback: attempt.learner_feedback,
      history,
      question,
    })

    const { data: inserted, error: insertError } = await adminDb
      .from('coach_messages')
      .insert([
        { owner_id: sessionCtx.user.id, attempt_id: attemptId, sender: 'learner', message: question },
        { owner_id: sessionCtx.user.id, attempt_id: attemptId, sender: 'coach', message: coachReply },
      ])
      .select('*')

    if (insertError) {
      return Response.json({ error: insertError.message }, { status: 500 })
    }

    return Response.json({ messages: (inserted ?? []) as CoachMessage[] }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach Socratic Coach.'
    return Response.json({ error: message }, { status: 500 })
  }
}
