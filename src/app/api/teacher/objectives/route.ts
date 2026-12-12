import { getAuthenticatedUser, getServerAdminDataClient, getServerUserProfile } from '@/lib/amplify-server'
import { draftCapsObjectiveWithBedrock } from '@/lib/bedrock-panel'
import type { BloomLevel, CurriculumObjective } from '@/lib/types'

function slugifyId(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  return `obj-custom-${base || 'caps'}-${Date.now().toString(36)}`
}

export async function POST(request: Request) {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 })
    }

    const profile = await getServerUserProfile(sessionCtx.user.id)
    if (!profile || (profile.role !== 'teacher' && profile.role !== 'admin')) {
      return Response.json({ error: 'Teacher role required to author CAPS objectives.' }, { status: 403 })
    }

    const body = (await request.json()) as {
      action?: 'draft' | 'create'
      topicId?: string
      subject?: string
      topicTitle?: string
      idea?: string
      bloomLevel?: BloomLevel
      title?: string
      description?: string
      socraticPrompt?: string
      keyConcepts?: string[]
      misconceptionCode?: string
      misconceptionLabel?: string
      misconceptionExplanation?: string
      capsMemoGuidance?: string
    }

    // Mode 1: AI-assisted CAPS objective draft via Amazon Bedrock
    if (body.action === 'draft') {
      const idea = String(body.idea ?? '').trim()
      if (idea.length < 4) {
        return Response.json({ error: 'Enter a short CAPS concept idea to draft.' }, { status: 400 })
      }
      const draft = await draftCapsObjectiveWithBedrock({
        subject: body.subject ?? 'Physical Sciences',
        topicTitle: body.topicTitle ?? 'Grade 12 CAPS',
        idea,
        bloomLevel: body.bloomLevel ?? 'understand',
      })
      return Response.json({ draft })
    }

    // Mode 2: Publish custom objective directly to Amplify PostgreSQL 17
    const topicId = String(body.topicId ?? '').trim()
    const title = String(body.title ?? '').trim()
    const description = String(body.description ?? '').trim()
    const socraticPrompt = String(body.socraticPrompt ?? '').trim()
    const capsMemoGuidance = String(body.capsMemoGuidance ?? '').trim()
    const bloomLevel: BloomLevel =
      body.bloomLevel === 'apply' || body.bloomLevel === 'analyze' || body.bloomLevel === 'evaluate'
        ? body.bloomLevel
        : 'understand'

    if (!topicId || title.length < 5 || socraticPrompt.length < 15) {
      return Response.json(
        { error: 'Topic, objective title (5+ chars), and Socratic prompt (15+ chars) are required.' },
        { status: 400 }
      )
    }

    const keyConcepts = (body.keyConcepts ?? [])
      .map((c) => String(c).trim())
      .filter((c) => c.length > 0)
    if (keyConcepts.length === 0) {
      return Response.json({ error: 'Include at least one CAPS key concept.' }, { status: 400 })
    }

    const commonMisconceptions =
      body.misconceptionLabel && body.misconceptionLabel.trim().length > 0
        ? [
            {
              code: (body.misconceptionCode?.trim() || 'CUSTOM-MISC').toUpperCase(),
              label: body.misconceptionLabel.trim(),
              explanation:
                body.misconceptionExplanation?.trim() ||
                'Common learner misconception flagged by teacher.',
            },
          ]
        : []

    const adminDb = getServerAdminDataClient()
    const { count } = await adminDb
      .from('curriculum_objectives')
      .select('*', { count: 'exact', head: true })

    const { data: created, error } = await adminDb
      .from('curriculum_objectives')
      .insert({
        id: slugifyId(title),
        topic_id: topicId,
        bloom_level: bloomLevel,
        title,
        description: description || title,
        socratic_prompt: socraticPrompt,
        key_concepts: keyConcepts,
        common_misconceptions: commonMisconceptions,
        caps_memo_guidance:
          capsMemoGuidance || 'Grade conceptual understanding fairly for EFAL learners without penalising grammar.',
        sort_order: (count ?? 12) + 1,
        authored_by: sessionCtx.user.id,
      })
      .select('*')
      .single()

    if (error || !created) {
      return Response.json({ error: error?.message ?? 'Could not publish objective.' }, { status: 500 })
    }

    return Response.json({ objective: created as CurriculumObjective }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save CAPS objective.'
    return Response.json({ error: message }, { status: 500 })
  }
}
