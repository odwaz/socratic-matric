import { getAuthenticatedUser, getServerAdminDataClient, getServerUserProfile } from '@/lib/amplify-server'
import { evaluateWithBedrockPanel } from '@/lib/bedrock-panel'
import { uploadHandwritingPhoto, validateHandwritingFile } from '@/lib/s3-storage'
import type { CurriculumObjective } from '@/lib/types'

export async function POST(request: Request) {
  try {
    const sessionCtx = await getAuthenticatedUser()
    if (!sessionCtx) {
      return Response.json(
        { error: 'Please sign in first to submit a Socratic explanation.' },
        { status: 401 }
      )
    }

    const contentType = request.headers.get('content-type') ?? ''
    let objectiveId = ''
    let learnerResponse = ''
    let photoFile: File | null = null

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      objectiveId = String(formData.get('objectiveId') ?? '').trim()
      learnerResponse = String(formData.get('learnerResponse') ?? '').trim()
      const maybeFile = formData.get('handwritingPhoto')
      if (maybeFile instanceof File && maybeFile.size > 0) {
        photoFile = maybeFile
      }
    } else {
      const json = (await request.json()) as { objectiveId?: string; learnerResponse?: string }
      objectiveId = String(json.objectiveId ?? '').trim()
      learnerResponse = String(json.learnerResponse ?? '').trim()
    }

    if (!objectiveId) {
      return Response.json({ error: 'Objective ID is required.' }, { status: 400 })
    }
    if (learnerResponse.length < 10) {
      return Response.json(
        { error: 'Please write at least a sentence (10+ characters) explaining your reasoning.' },
        { status: 400 }
      )
    }
    if (learnerResponse.length > 4000) {
      return Response.json({ error: 'Response must be under 4,000 characters.' }, { status: 400 })
    }

    let uploadedPhoto: { key: string; bytes: Uint8Array; mediaType: string } | null = null
    if (photoFile) {
      const fileError = validateHandwritingFile(photoFile)
      if (fileError) {
        return Response.json({ error: fileError }, { status: 400 })
      }
      uploadedPhoto = await uploadHandwritingPhoto(sessionCtx.user.id, photoFile)
    }

    const adminDb = getServerAdminDataClient()
    const { data: objectiveRow, error: objError } = await adminDb
      .from('curriculum_objectives')
      .select('*')
      .eq('id', objectiveId)
      .maybeSingle()

    if (objError || !objectiveRow) {
      return Response.json({ error: 'Curriculum objective not found.' }, { status: 404 })
    }

    const objective = objectiveRow as CurriculumObjective
    const profile = await getServerUserProfile(sessionCtx.user.id)
    if (profile && profile.role !== 'learner') {
      return Response.json(
        { error: 'Only learner accounts can submit Socratic dialog attempts.' },
        { status: 403 }
      )
    }

    const grading = await evaluateWithBedrockPanel({
      objective,
      learnerResponse,
      homeLanguage: profile?.home_language ?? 'English First Additional Language (EFAL)',
      handwritingImage: uploadedPhoto
        ? { bytes: uploadedPhoto.bytes, mediaType: uploadedPhoto.mediaType }
        : null,
    })

    const { data: savedAttempt, error: insertError } = await adminDb
      .from('dialog_attempts')
      .insert({
        owner_id: sessionCtx.user.id,
        objective_id: objective.id,
        learner_response: learnerResponse,
        handwriting_s3_key: uploadedPhoto?.key ?? null,
        overall_score: grading.overall_score,
        concept_coverage: grading.concept_coverage,
        reasoning_depth: grading.reasoning_depth,
        mastery_status: grading.mastery_status,
        demonstrated_concepts: grading.demonstrated_concepts,
        missing_concepts: grading.missing_concepts,
        detected_misconceptions: grading.detected_misconceptions,
        efal_fairness_note: grading.efal_fairness_note,
        learner_feedback: grading.learner_feedback,
        socratic_followup: grading.socratic_followup,
        panel_audit: grading.panel_audit,
      })
      .select('*')
      .single()

    if (insertError || !savedAttempt) {
      return Response.json(
        { error: insertError?.message ?? 'Failed to save assessment attempt.' },
        { status: 500 }
      )
    }

    return Response.json({ attempt: savedAttempt }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected grading error.'
    return Response.json({ error: message }, { status: 500 })
  }
}
