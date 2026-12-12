import crypto from 'node:crypto'
import { createAmazonBedrock } from '@ai-sdk/amazon-bedrock'
import { fromNodeProviderChain } from '@aws-sdk/credential-providers'
import { generateText } from 'ai'
import { z } from 'zod'
import type {
  CurriculumObjective,
  DetectedMisconception,
  MasteryStatus,
  PanelAudit,
  PanelStageAudit,
} from './types'

export interface PanelModelSpec {
  id: string
  label: string
  costPer1kInputUsd: number
  costPer1kOutputUsd: number
}

export function getConfiguredPanelModels(): [PanelModelSpec, PanelModelSpec, PanelModelSpec] {
  return [
    {
      id: process.env.BEDROCK_PANEL_MODEL_A ?? 'us.amazon.nova-2-lite-v1:0',
      label: 'Amazon Nova 2 Lite',
      costPer1kInputUsd: 0.0003,
      costPer1kOutputUsd: 0.0025,
    },
    {
      id: process.env.BEDROCK_PANEL_MODEL_B ?? 'us.mistral.pixtral-large-2502-v1:0',
      label: 'Mistral Pixtral Large 25.02',
      costPer1kInputUsd: 0.002,
      costPer1kOutputUsd: 0.006,
    },
    {
      id: process.env.BEDROCK_PANEL_MODEL_C ?? 'us.amazon.nova-pro-v1:0',
      label: 'Amazon Nova Pro',
      costPer1kInputUsd: 0.0008,
      costPer1kOutputUsd: 0.0032,
    },
  ]
}

export function getBedrockRegion(): string {
  return process.env.BEDROCK_REGION ?? process.env.AWS_REGION ?? 'us-east-1'
}

/**
 * Deterministic role rotation so no single foundation model holds a permanent
 * Marker, Reviewer, or Finaliser seat across learners or questions.
 */
export function selectPanelRotation(
  objectiveId: string,
  learnerResponse: string
): {
  rotationSeed: string
  marker: PanelModelSpec
  reviewer: PanelModelSpec
  finaliser: PanelModelSpec
} {
  const models = getConfiguredPanelModels()
  const hash = crypto
    .createHash('sha256')
    .update(`${objectiveId}::${learnerResponse.trim().toLowerCase()}`)
    .digest('hex')
  const offset = parseInt(hash.slice(0, 8), 16) % 3
  return {
    rotationSeed: hash.slice(0, 10),
    marker: models[offset],
    reviewer: models[(offset + 1) % 3],
    finaliser: models[(offset + 2) % 3],
  }
}

export function masteryStatusFromScore(score: number): MasteryStatus {
  if (score >= 80) return 'mastered'
  if (score >= 50) return 'developing'
  return 'needs_support'
}

const Stage1Schema = z.object({
  score: z.number().min(0).max(100),
  concept_coverage: z.number().min(0).max(100),
  reasoning_depth: z.number().min(0).max(100),
  demonstrated_concepts: z.array(z.string()).default([]),
  missing_concepts: z.array(z.string()).default([]),
  detected_misconceptions: z
    .array(
      z.object({
        code: z.string(),
        label: z.string(),
        evidence: z.string(),
      })
    )
    .default([]),
  efal_fairness_note: z.string(),
  rationale: z.string(),
})

const Stage2Schema = z.object({
  agreement: z.enum(['agree', 'adjust_up', 'adjust_down']),
  recommended_score: z.number().min(0).max(100),
  missed_misconceptions: z
    .array(
      z.object({
        code: z.string(),
        label: z.string(),
        evidence: z.string(),
      })
    )
    .default([]),
  efal_bias_check: z.string(),
  rationale: z.string(),
})

const Stage3Schema = z.object({
  final_score: z.number().min(0).max(100),
  concept_coverage: z.number().min(0).max(100),
  reasoning_depth: z.number().min(0).max(100),
  demonstrated_concepts: z.array(z.string()).default([]),
  missing_concepts: z.array(z.string()).default([]),
  detected_misconceptions: z
    .array(
      z.object({
        code: z.string(),
        label: z.string(),
        evidence: z.string(),
      })
    )
    .default([]),
  efal_fairness_note: z.string(),
  learner_feedback: z.string(),
  socratic_followup: z.string(),
  rationale: z.string(),
})

export interface GradingResult {
  overall_score: number
  concept_coverage: number
  reasoning_depth: number
  mastery_status: MasteryStatus
  demonstrated_concepts: string[]
  missing_concepts: string[]
  detected_misconceptions: DetectedMisconception[]
  efal_fairness_note: string
  learner_feedback: string
  socratic_followup: string
  panel_audit: PanelAudit
}

function extractJsonObject(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1].trim() : raw.trim()
  const firstBrace = candidate.indexOf('{')
  const lastBrace = candidate.lastIndexOf('}')
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Model response did not contain a valid JSON object')
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1))
}

function createBedrockProvider() {
  return createAmazonBedrock({
    region: getBedrockRegion(),
    credentialProvider: fromNodeProviderChain(),
  })
}

async function callBedrockJson<T>(params: {
  modelSpec: PanelModelSpec
  systemPrompt: string
  userPrompt: string
  image?: { bytes: Uint8Array; mediaType: string } | null
  schema: z.ZodType<T>
}): Promise<{ parsed: T; latencyMs: number; costUsd: number }> {
  const start = Date.now()
  const bedrock = createBedrockProvider()
  const model = bedrock(params.modelSpec.id)

  const contentParts: Array<
    { type: 'text'; text: string } | { type: 'image'; image: Uint8Array; mediaType: string }
  > = [{ type: 'text', text: params.userPrompt }]

  if (params.image) {
    contentParts.push({
      type: 'image',
      image: params.image.bytes,
      mediaType: params.image.mediaType,
    })
  }

  const response = await generateText({
    model,
    system: params.systemPrompt,
    messages: [{ role: 'user', content: contentParts }],
    temperature: 0.15,
    maxOutputTokens: 900,
  })

  const latencyMs = Date.now() - start
  const parsed = params.schema.parse(extractJsonObject(response.text))
  const inTokens = response.usage?.inputTokens ?? 400
  const outTokens = response.usage?.outputTokens ?? 250
  const costUsd =
    (inTokens / 1000) * params.modelSpec.costPer1kInputUsd +
    (outTokens / 1000) * params.modelSpec.costPer1kOutputUsd

  return { parsed, latencyMs, costUsd }
}

/**
 * Deterministic CAPS heuristic fallback if Bedrock is unreachable (e.g. offline tests).
 */
export function evaluateHeuristicFallback(
  objective: CurriculumObjective,
  learnerResponse: string,
  rotationSeed: string
): GradingResult {
  const normalized = learnerResponse.toLowerCase()
  const words = normalized.split(/\s+/).filter(Boolean)
  const demonstrated: string[] = []
  const missing: string[] = []

  for (const concept of objective.key_concepts) {
    const tokens = concept
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 4)
    const matched = tokens.some((tok) => normalized.includes(tok))
    if (matched) demonstrated.push(concept)
    else missing.push(concept)
  }

  const coverage = Math.round((demonstrated.length / Math.max(1, objective.key_concepts.length)) * 100)
  const causalMarkers = ['because', 'therefore', 'since', 'so that', 'means', 'causes', 'however', 'whereas']
  const causalHits = causalMarkers.filter((m) => normalized.includes(m)).length
  const depth = Math.min(100, Math.round(Math.min(words.length, 60) * 1.1 + causalHits * 15))
  const score = Math.max(5, Math.min(95, Math.round(coverage * 0.65 + depth * 0.35)))

  const detected: DetectedMisconception[] = []
  if (score < 60 && objective.common_misconceptions[0]) {
    detected.push({
      code: objective.common_misconceptions[0].code,
      label: objective.common_misconceptions[0].label,
      evidence: 'Key causal step not yet clearly articulated in response.',
    })
  }

  const nextConcept = missing[0] ?? objective.key_concepts[0]
  return {
    overall_score: score,
    concept_coverage: coverage,
    reasoning_depth: depth,
    mastery_status: masteryStatusFromScore(score),
    demonstrated_concepts: demonstrated,
    missing_concepts: missing,
    detected_misconceptions: detected,
    efal_fairness_note: 'Offline heuristic mode active — evaluated conceptual keywords without penalising grammar.',
    learner_feedback:
      score >= 80
        ? 'Solid conceptual grasp! You connected the core CAPS ideas clearly.'
        : `Good effort explaining your thinking. To strengthen your answer for Matric exams, address: ${missing.slice(0, 2).join('; ') || 'the causal mechanism'}.`,
    socratic_followup: `How does "${nextConcept}" change your explanation if you test it with a concrete example?`,
    panel_audit: {
      mode: 'heuristic_fallback',
      region: getBedrockRegion(),
      rotationSeed,
      usedHandwritingImage: false,
      agreement: 'heuristic',
      stages: [
        {
          role: 'finaliser',
          modelId: 'offline-caps-heuristic',
          modelLabel: 'Offline CAPS Heuristic',
          score,
          verdict: masteryStatusFromScore(score),
          rationale: 'Bedrock models unavailable in current runtime; deterministic fallback applied.',
          latencyMs: 2,
          status: 'fallback',
        },
      ],
      estimatedCostUsd: 0,
    },
  }
}

/**
 * Runs the rotating 3-model Amazon Bedrock Consensus Panel:
 * Stage 1 (Marker) -> Stage 2 (Reviewer / EFAL Bias Auditor) -> Stage 3 (Finaliser).
 */
export async function evaluateWithBedrockPanel(params: {
  objective: CurriculumObjective
  learnerResponse: string
  homeLanguage?: string
  handwritingImage?: { bytes: Uint8Array; mediaType: string } | null
}): Promise<GradingResult> {
  const { objective, learnerResponse, homeLanguage = 'English First Additional Language (EFAL)', handwritingImage } =
    params
  const rotation = selectPanelRotation(objective.id, learnerResponse)
  const region = getBedrockRegion()
  const stages: PanelStageAudit[] = []
  let totalCostUsd = 0

  const objectiveBrief = [
    `CAPS Objective: ${objective.title}`,
    `Bloom Level: ${objective.bloom_level}`,
    `Question Prompt: ${objective.socratic_prompt}`,
    `Key Concepts Expected:\n${objective.key_concepts.map((c, i) => `  ${i + 1}. ${c}`).join('\n')}`,
    `Known Matric Misconceptions:\n${objective.common_misconceptions.map((m) => `  - [${m.code}] ${m.label}: ${m.explanation}`).join('\n')}`,
    `NSC Memorandum Guidance: ${objective.caps_memo_guidance}`,
    `Learner Home Language Context: ${homeLanguage}`,
    `Learner Written Response:\n"""\n${learnerResponse}\n"""`,
    handwritingImage
      ? 'NOTE: The learner also attached a photo of their handwritten working. Inspect the image carefully alongside their written text.'
      : '',
  ]
    .filter(Boolean)
    .join('\n\n')

  try {
    // STAGE 1: MARKER
    const stage1 = await callBedrockJson({
      modelSpec: rotation.marker,
      systemPrompt: `You are Stage 1 (Initial Marker) on a South African Grade 12 CAPS/NSC Socratic assessment panel.
Grade CONCEPTUAL UNDERSTANDING, not English polish. Many learners speak isiXhosa, isiZulu, Sepedi, Setswana, or Afrikaans at home (EFAL). Never deduct marks for grammar or spelling if the mathematical/scientific idea is accurate.
Detect specific CAPS misconceptions from the evidence. Return ONLY valid JSON matching the requested keys.`,
      userPrompt: `${objectiveBrief}

Return ONLY a JSON object with keys:
{
  "score": integer 0..100,
  "concept_coverage": integer 0..100,
  "reasoning_depth": integer 0..100,
  "demonstrated_concepts": string[],
  "missing_concepts": string[],
  "detected_misconceptions": [{"code": string, "label": string, "evidence": string}],
  "efal_fairness_note": "short note on how conceptual meaning was credited fairly",
  "rationale": "2-sentence marking justification"
}`,
      image: handwritingImage,
      schema: Stage1Schema,
    })

    totalCostUsd += stage1.costUsd
    stages.push({
      role: 'marker',
      modelId: rotation.marker.id,
      modelLabel: rotation.marker.label,
      score: Math.round(stage1.parsed.score),
      verdict: masteryStatusFromScore(stage1.parsed.score),
      rationale: stage1.parsed.rationale,
      latencyMs: stage1.latencyMs,
      status: 'ok',
    })

    // STAGE 2: REVIEWER (Audits Stage 1 for harshness, EFAL bias, or missed misconceptions)
    let stage2Result: z.infer<typeof Stage2Schema> | null = null
    try {
      const stage2 = await callBedrockJson({
        modelSpec: rotation.reviewer,
        systemPrompt: `You are Stage 2 (Independent Reviewer & EFAL Fairness Auditor) on a South African Grade 12 CAPS assessment panel.
Audit Stage 1's mark critically. Check whether Stage 1 unfairly penalised second-language phrasing, missed valid reasoning in the text/handwriting, or overlooked a dangerous CAPS misconception. Return ONLY valid JSON.`,
        userPrompt: `${objectiveBrief}

Stage 1 Marker Output (${rotation.marker.label}):
${JSON.stringify(stage1.parsed, null, 2)}

Return ONLY a JSON object with keys:
{
  "agreement": "agree" | "adjust_up" | "adjust_down",
  "recommended_score": integer 0..100,
  "missed_misconceptions": [{"code": string, "label": string, "evidence": string}],
  "efal_bias_check": "short fairness audit sentence",
  "rationale": "2-sentence review justification"
}`,
        image: handwritingImage,
        schema: Stage2Schema,
      })

      totalCostUsd += stage2.costUsd
      stage2Result = stage2.parsed
      stages.push({
        role: 'reviewer',
        modelId: rotation.reviewer.id,
        modelLabel: rotation.reviewer.label,
        score: Math.round(stage2.parsed.recommended_score),
        verdict: stage2.parsed.agreement,
        rationale: stage2.parsed.rationale,
        latencyMs: stage2.latencyMs,
        status: 'ok',
      })
    } catch {
      stages.push({
        role: 'reviewer',
        modelId: rotation.reviewer.id,
        modelLabel: rotation.reviewer.label,
        score: Math.round(stage1.parsed.score),
        verdict: 'skipped_fallback',
        rationale: 'Reviewer call timed out; proceeding directly to finaliser.',
        latencyMs: 0,
        status: 'fallback',
      })
    }

    // STAGE 3: FINALISER (Synthesises consensus mark + Socratic follow-up)
    try {
      const stage3 = await callBedrockJson({
        modelSpec: rotation.finaliser,
        systemPrompt: `You are Stage 3 (Finaliser & Socratic Mentor) on a South African Grade 12 CAPS assessment panel.
Synthesise Stage 1 and Stage 2 into a fair, authoritative final assessment.
Write warm, clear, concise learner feedback (2-3 sentences) and ONE sharp Socratic follow-up question that nudges the learner toward deeper mastery without giving away the answer. Return ONLY valid JSON.`,
        userPrompt: `${objectiveBrief}

Stage 1 Marker (${rotation.marker.label}):
${JSON.stringify(stage1.parsed, null, 2)}

Stage 2 Reviewer (${rotation.reviewer.label}):
${JSON.stringify(stage2Result ?? { agreement: 'agree', recommended_score: stage1.parsed.score }, null, 2)}

Return ONLY a JSON object with keys:
{
  "final_score": integer 0..100,
  "concept_coverage": integer 0..100,
  "reasoning_depth": integer 0..100,
  "demonstrated_concepts": string[],
  "missing_concepts": string[],
  "detected_misconceptions": [{"code": string, "label": string, "evidence": string}],
  "efal_fairness_note": "1-sentence confirmation of EFAL-fair conceptual grading",
  "learner_feedback": "2-3 encouraging, specific sentences for the learner",
  "socratic_followup": "1 open-ended Socratic question to deepen understanding",
  "rationale": "1-2 sentence synthesis of how Stage 1 and Stage 2 were reconciled"
}`,
        image: handwritingImage,
        schema: Stage3Schema,
      })

      totalCostUsd += stage3.costUsd
      const finalScore = Math.round(stage3.parsed.final_score)
      stages.push({
        role: 'finaliser',
        modelId: rotation.finaliser.id,
        modelLabel: rotation.finaliser.label,
        score: finalScore,
        verdict: masteryStatusFromScore(finalScore),
        rationale: stage3.parsed.rationale,
        latencyMs: stage3.latencyMs,
        status: 'ok',
      })

      const unanimous = !stage2Result || stage2Result.agreement === 'agree'
      return {
        overall_score: finalScore,
        concept_coverage: Math.round(stage3.parsed.concept_coverage),
        reasoning_depth: Math.round(stage3.parsed.reasoning_depth),
        mastery_status: masteryStatusFromScore(finalScore),
        demonstrated_concepts: stage3.parsed.demonstrated_concepts,
        missing_concepts: stage3.parsed.missing_concepts,
        detected_misconceptions: stage3.parsed.detected_misconceptions,
        efal_fairness_note: stage3.parsed.efal_fairness_note,
        learner_feedback: stage3.parsed.learner_feedback,
        socratic_followup: stage3.parsed.socratic_followup,
        panel_audit: {
          mode: stage2Result ? 'bedrock_three_stage' : 'bedrock_partial',
          region,
          rotationSeed: rotation.rotationSeed,
          usedHandwritingImage: Boolean(handwritingImage),
          agreement: unanimous ? 'unanimous' : 'adjusted_after_review',
          stages,
          estimatedCostUsd: Number(totalCostUsd.toFixed(6)),
        },
      }
    } catch {
      const reconciledScore = stage2Result
        ? Math.round((stage1.parsed.score + stage2Result.recommended_score) / 2)
        : Math.round(stage1.parsed.score)
      return {
        overall_score: reconciledScore,
        concept_coverage: Math.round(stage1.parsed.concept_coverage),
        reasoning_depth: Math.round(stage1.parsed.reasoning_depth),
        mastery_status: masteryStatusFromScore(reconciledScore),
        demonstrated_concepts: stage1.parsed.demonstrated_concepts,
        missing_concepts: stage1.parsed.missing_concepts,
        detected_misconceptions: stage1.parsed.detected_misconceptions,
        efal_fairness_note: stage1.parsed.efal_fairness_note,
        learner_feedback: stage1.parsed.rationale,
        socratic_followup: `Can you expand on "${stage1.parsed.missing_concepts[0] ?? objective.key_concepts[0]}" in your own words?`,
        panel_audit: {
          mode: 'bedrock_partial',
          region,
          rotationSeed: rotation.rotationSeed,
          usedHandwritingImage: Boolean(handwritingImage),
          agreement: stage2Result?.agreement === 'agree' ? 'unanimous' : 'adjusted_after_review',
          stages,
          estimatedCostUsd: Number(totalCostUsd.toFixed(6)),
        },
      }
    }
  } catch {
    return evaluateHeuristicFallback(objective, learnerResponse, rotation.rotationSeed)
  }
}

export async function generateSocraticCoachReply(params: {
  objective: CurriculumObjective
  learnerResponse: string
  feedback: string
  history: Array<{ sender: 'learner' | 'coach'; message: string }>
  question: string
}): Promise<string> {
  const [primaryModel] = getConfiguredPanelModels()
  try {
    const bedrock = createBedrockProvider()
    const transcript = params.history
      .slice(-6)
      .map((m) => `${m.sender === 'learner' ? 'Learner' : 'Coach'}: ${m.message}`)
      .join('\n')

    const { text } = await generateText({
      model: bedrock(primaryModel.id),
      system: `You are a warm, patient South African Grade 12 CAPS Socratic Study Coach.
NEVER give the full exam answer directly. Ask ONE guiding question or give ONE small conceptual hint in plain, EFAL-friendly English (max 85 words).`,
      prompt: `Objective: ${params.objective.title}
Original prompt: ${params.objective.socratic_prompt}
Learner's earlier response: ${params.learnerResponse}
Panel feedback: ${params.feedback}
Recent chat:
${transcript || '(none)'}

Learner now asks: ${params.question}`,
      temperature: 0.35,
      maxOutputTokens: 220,
    })
    return text.trim()
  } catch {
    return `Great question! Look back at the core rule for "${params.objective.title}". If you test one simple boundary value (like 0, 1, or a negative number), what happens to the expression or physical quantity?`
  }
}

export async function generateTeacherMiniLesson(params: {
  misconceptionLabel: string
  objectiveTitle: string
  subject: string
  affectedLearners: number
  sampleEvidence: string
}): Promise<string> {
  const [, claudeModel] = getConfiguredPanelModels()
  try {
    const bedrock = createBedrockProvider()
    const { text } = await generateText({
      model: bedrock(claudeModel.id),
      system: `You are an expert South African CAPS Grade 12 instructional coach writing a practical 5-minute chalkboard/whiteboard mini-lesson for an under-resourced classroom teacher. Keep it crisp, structured, and immediately teachable.`,
      prompt: `Subject: Grade 12 ${params.subject}
CAPS Objective: ${params.objectiveTitle}
Top Class Misconception: ${params.misconceptionLabel}
Learners Affected: ${params.affectedLearners}
Sample Learner Mistake: "${params.sampleEvidence}"

Produce a 5-minute intervention plan with:
1. 60-second Diagnostic Hook (question to ask the class)
2. 2-minute Chalkboard Visual / Counterexample
3. 2-minute Think-Pair-Share Check for Understanding (EFAL-friendly wording)`,
      temperature: 0.3,
      maxOutputTokens: 500,
    })
    return text.trim()
  } catch {
    return `**5-Minute CAPS Intervention: ${params.misconceptionLabel}**\n\n1. **60-Second Hook:** Write the misconception on the board without naming any learner and ask for a show of hands on whether it is always true.\n2. **2-Minute Counterexample:** Test one extreme or boundary case step-by-step on the chalkboard so learners see the contradiction visually.\n3. **2-Minute Think-Pair-Share:** Ask learners to explain the corrected rule to their desk partner in their home language first, then in one clear English sentence.`
  }
}

const ObjectiveDraftSchema = z.object({
  title: z.string(),
  description: z.string(),
  socraticPrompt: z.string(),
  keyConcepts: z.array(z.string()).min(2),
  misconceptionCode: z.string(),
  misconceptionLabel: z.string(),
  misconceptionExplanation: z.string(),
  capsMemoGuidance: z.string(),
})

export type CapsObjectiveDraft = z.infer<typeof ObjectiveDraftSchema>

export async function draftCapsObjectiveWithBedrock(params: {
  subject: string
  topicTitle: string
  idea: string
  bloomLevel: string
}): Promise<CapsObjectiveDraft> {
  const [novaModel] = getConfiguredPanelModels()
  try {
    const { parsed } = await callBedrockJson({
      modelSpec: novaModel,
      systemPrompt: `You are a South African Grade 12 CAPS / NSC curriculum designer creating an EFAL-fair Socratic dialog objective.
Use standard inline LaTeX wrapped in single $...$ for mathematical or chemical expressions (e.g. $F = ma$, $x^2$). Return ONLY valid JSON.`,
      userPrompt: `Subject: Grade 12 ${params.subject}
Topic: ${params.topicTitle}
Target Bloom Level: ${params.bloomLevel}
Teacher's Concept Idea: ${params.idea}

Return ONLY a JSON object with keys:
{
  "title": "concise objective title",
  "description": "1-sentence CAPS learning outcome",
  "socraticPrompt": "open-ended Socratic exam question asking the learner to explain WHY in their own words (use $...$ for formulas)",
  "keyConcepts": ["3-4 concrete CAPS concepts required for mastery"],
  "misconceptionCode": "SHORT-CODE",
  "misconceptionLabel": "common Matric misconception name",
  "misconceptionExplanation": "1-sentence explanation of why learners fall for it",
  "capsMemoGuidance": "1-2 sentences of EFAL-fair NSC marking guidance"
}`,
      schema: ObjectiveDraftSchema,
    })
    return parsed
  } catch {
    return {
      title: params.idea.slice(0, 70),
      description: `Explain the core CAPS conceptual reasoning behind ${params.idea}.`,
      socraticPrompt: `In your own words, explain why "${params.idea}" holds in Grade 12 ${params.subject}, and give one concrete example showing what happens if a key condition changes.`,
      keyConcepts: [
        `Accurate conceptual definition of ${params.idea}`,
        'Clear cause-and-effect link using CAPS principles',
        'Valid boundary case or real-world example',
      ],
      misconceptionCode: 'CAPS-CUSTOM',
      misconceptionLabel: 'Memorising formula without causal meaning',
      misconceptionExplanation: 'Learners often substitute numbers without understanding which physical or algebraic assumption governs the formula.',
      capsMemoGuidance: 'Credit accurate conceptual meaning even when phrased in informal EFAL English.',
    }
  }
}
