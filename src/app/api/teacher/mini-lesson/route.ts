import { getAuthenticatedUser, getServerUserProfile } from '@/lib/amplify-server'
import { generateTeacherMiniLesson } from '@/lib/bedrock-panel'

export async function POST(request: Request) {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 })
    }

    const profile = await getServerUserProfile(sessionCtx.user.id)
    if (!profile || (profile.role !== 'teacher' && profile.role !== 'admin')) {
      return Response.json({ error: 'Teacher role required.' }, { status: 403 })
    }

    const body = (await request.json()) as {
      misconceptionLabel?: string
      objectiveTitle?: string
      subject?: string
      affectedLearners?: number
      sampleEvidence?: string
    }

    if (!body.misconceptionLabel || !body.objectiveTitle) {
      return Response.json({ error: 'misconceptionLabel and objectiveTitle are required.' }, { status: 400 })
    }

    const plan = await generateTeacherMiniLesson({
      misconceptionLabel: body.misconceptionLabel,
      objectiveTitle: body.objectiveTitle,
      subject: body.subject ?? 'Physical Sciences',
      affectedLearners: Number(body.affectedLearners ?? 1),
      sampleEvidence: body.sampleEvidence ?? 'Recurring conceptual error observed in cohort submissions.',
    })

    return Response.json({ plan })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate mini-lesson.'
    return Response.json({ error: message }, { status: 500 })
  }
}
