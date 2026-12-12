import { getServerAdminAuthClient, getServerAdminDataClient } from './amplify-server'
import type { UserRole } from './types'

export const DEMO_ACCOUNTS = {
  learner: {
    email: 'thabo.learner@socraticmatric.demo',
    password: 'DemoMatric2027!Learner',
    displayName: 'Thabo Mokoena',
    role: 'learner' as UserRole,
    schoolName: 'Khayelitsha Secondary School',
    homeLanguage: 'isiXhosa (EFAL)',
  },
  teacher: {
    email: 'nomsa.teacher@socraticmatric.demo',
    password: 'DemoMatric2027!Teacher',
    displayName: 'Ms. Nomsa Dlamini',
    role: 'teacher' as UserRole,
    schoolName: 'Khayelitsha Secondary School',
    homeLanguage: 'isiZulu / English',
  },
  admin: {
    email: 'siphiwe.admin@socraticmatric.demo',
    password: 'DemoMatric2027!Admin',
    displayName: 'Dr. Siphiwe Mkhize',
    role: 'admin' as UserRole,
    schoolName: 'Metro East Education District',
    homeLanguage: 'isiXhosa / English',
  },
} as const

const COHORT_PEERS = [
  {
    email: 'lerato.cohort@socraticmatric.demo',
    password: 'DemoCohort2027!Peer1',
    displayName: 'Lerato Khumalo',
    homeLanguage: 'Sesotho (EFAL)',
    attempts: [
      {
        objective_id: 'obj-phys-vpm-top',
        learner_response:
          'At maximum height the ball stops for a moment so velocity is zero and acceleration is also zero because it is not moving.',
        overall_score: 42,
        concept_coverage: 40,
        reasoning_depth: 45,
        mastery_status: 'needs_support',
        demonstrated_concepts: ['instantaneous velocity is 0 m/s at maximum height'],
        missing_concepts: [
          'gravitational force still acts downward throughout the motion',
          'acceleration remains 9.8 m/s^2 downwards (NOT zero)',
        ],
        detected_misconceptions: [
          {
            code: 'VPM-ACCEL-ZERO-TOP',
            label: 'Believing acceleration is zero at maximum height',
            evidence: 'Stated "acceleration is also zero because it is not moving".',
          },
        ],
        efal_fairness_note: 'Meaning was crystal clear; score reflects the physics misconception, not language.',
        learner_feedback:
          'You rightly spotted that velocity reaches 0 m/s at the top! However, gravity never switches off—acceleration stays 9.8 m/s² downwards.',
        socratic_followup: 'If both velocity and acceleration were zero at the top, why would the ball ever start falling back down?',
      },
      {
        objective_id: 'obj-phys-dynamic-eq',
        learner_response:
          'Equilibrium happens in a closed flask when forward and reverse reactions happen at the same speed. The amounts stop changing, not necessarily equal.',
        overall_score: 88,
        concept_coverage: 90,
        reasoning_depth: 85,
        mastery_status: 'mastered',
        demonstrated_concepts: [
          'reaction does NOT stop — forward and reverse reactions continue simultaneously',
          'rate of forward reaction equals rate of reverse reaction',
          'concentrations of reactants and products remain CONSTANT, not necessarily equal',
          'requires a closed system so no matter enters or escapes',
        ],
        missing_concepts: [],
        detected_misconceptions: [],
        efal_fairness_note: 'Credited "same speed" and "amounts stop changing" as full CAPS conceptual equivalents for equal rates and constant concentrations.',
        learner_feedback:
          'Excellent mastery! You nailed the difference between equal reaction rates and constant concentrations in a closed system.',
        socratic_followup: 'What would happen to this dynamic equilibrium if the flask lid were opened halfway through?',
      },
    ],
  },
  {
    email: 'sipho.cohort@socraticmatric.demo',
    password: 'DemoCohort2027!Peer2',
    displayName: 'Sipho Ndlovu',
    homeLanguage: 'isiZulu (EFAL)',
    attempts: [
      {
        objective_id: 'obj-phys-vpm-top',
        learner_response:
          'Velocity becomes 0 at the top, and the throwing force finishes so acceleration becomes zero until gravity pulls it down.',
        overall_score: 38,
        concept_coverage: 35,
        reasoning_depth: 42,
        mastery_status: 'needs_support',
        demonstrated_concepts: ['instantaneous velocity is 0 m/s at maximum height'],
        missing_concepts: [
          'gravitational force still acts downward throughout the motion',
          'acceleration remains 9.8 m/s^2 downwards (NOT zero)',
        ],
        detected_misconceptions: [
          {
            code: 'VPM-ACCEL-ZERO-TOP',
            label: 'Believing acceleration is zero at maximum height',
            evidence: 'Claimed acceleration becomes zero at the apex.',
          },
          {
            code: 'VPM-UPWARD-FORCE',
            label: 'Inventing a lingering upward force of the throw',
            evidence: 'Mentioned "the throwing force finishes" while ball is already in mid-air.',
          },
        ],
        efal_fairness_note: 'Graded strictly on physical force reasoning without penalising informal wording.',
        learner_feedback:
          'You correctly identified v = 0 at the highest point. Remember: once the ball leaves your hand, the hand no longer touches it—only gravity acts.',
        socratic_followup: 'While the ball is still rising upward, which direction is its velocity changing—and what force causes that slowdown?',
      },
      {
        objective_id: 'obj-math-conv-geom',
        learner_response:
          'If r is less than 1, the terms get smaller and smaller so you can add them forever and reach a limit.',
        overall_score: 68,
        concept_coverage: 65,
        reasoning_depth: 72,
        mastery_status: 'developing',
        demonstrated_concepts: [
          'terms shrink toward zero as n grows',
          'partial sums approach a finite limit S_infinity = a / (1 - r)',
        ],
        missing_concepts: [
          'common ratio condition -1 < r < 1',
          'at r = 1 or r = -1 terms do not shrink to zero',
        ],
        detected_misconceptions: [
          {
            code: 'CONV-POS-ONLY',
            label: 'Forgetting negative r values',
            evidence: 'Wrote only "r is less than 1", which would include r = -2.',
          },
        ],
        efal_fairness_note: 'Clear intuitive explanation rewarded; missing lower bound -1 < r.',
        learner_feedback:
          'Great intuition about shrinking terms! Be careful with the boundary: r < 1 includes r = -3, where the terms explode instead of shrinking.',
        socratic_followup: 'Test r = -2 with first term a = 1: what happens to the terms 1, -2, 4, -8... and how must we tighten the inequality for r?',
      },
    ],
  },
  {
    email: 'anele.cohort@socraticmatric.demo',
    password: 'DemoCohort2027!Peer3',
    displayName: 'Anele Jacobs',
    homeLanguage: 'Afrikaans (EFAL)',
    attempts: [
      {
        objective_id: 'obj-phys-le-chatelier-temp',
        learner_response:
          'Because forward is exothermic and we add heat, higher temperature favours the exothermic reaction so more NH3 forms and Kc stays the same.',
        overall_score: 32,
        concept_coverage: 25,
        reasoning_depth: 40,
        mastery_status: 'needs_support',
        demonstrated_concepts: ['ΔH < 0 means forward reaction is exothermic and reverse is endothermic'],
        missing_concepts: [
          'increasing temperature favours the endothermic (reverse) reaction to absorb added heat',
          'amount/concentration of NH3 decreases while N2 and H2 increase',
          'Kc decreases because [products]/[reactants] decreases; only temperature changes Kc',
        ],
        detected_misconceptions: [
          {
            code: 'LC-EXO-FAVOURED',
            label: 'Thinking higher temperature favours the exothermic reaction',
            evidence: 'Wrote "higher temperature favours the exothermic reaction".',
          },
          {
            code: 'LC-KC-CONSTANT',
            label: 'Claiming Kc stays constant when temperature changes',
            evidence: 'Claimed "Kc stays the same" after a temperature increase.',
          },
        ],
        efal_fairness_note: 'Evaluated chemical direction and Kc logic fairly.',
        learner_feedback:
          'You rightly recognised ΔH < 0 means the forward reaction is exothermic! When you add heat, however, the system opposes the stress by absorbing heat—favouring the endothermic reverse reaction.',
        socratic_followup: 'If adding heat pushes the reaction toward reactants (N2 and H2), what happens to the ratio [NH3]^2 / ([N2][H2]^3)?',
      },
      {
        objective_id: 'obj-math-first-principles',
        learner_response:
          'If we put h=0 at the beginning we divide by zero (0/0) which is undefined. We expand (x+h)^2, cancel x^2, factor out h and cancel h first, then let h go to 0 to get 2x which is the gradient of the tangent at x.',
        overall_score: 94,
        concept_coverage: 100,
        reasoning_depth: 90,
        mastery_status: 'mastered',
        demonstrated_concepts: [
          'substituting h=0 early gives 0/0 undefined',
          'factoring and cancelling h before taking limit',
          '2x gives the instantaneous gradient at any point x',
        ],
        missing_concepts: [],
        detected_misconceptions: [],
        efal_fairness_note: 'Full conceptual mastery demonstrated clearly.',
        learner_feedback:
          'Outstanding NSC-level explanation! You clearly explained both the algebraic reason for factoring h and the geometric meaning of 2x.',
        socratic_followup: 'How would the tangent gradient at x = -3 compare to the tangent gradient at x = +3 on f(x) = x^2?',
      },
    ],
  },
] as const

async function ensureAuthUser(email: string, password: string, name: string): Promise<string> {
  const adminAuth = getServerAdminAuthClient()
  const listed = await adminAuth.listUsers({ search: { field: 'email', value: email }, limit: 20 })
  const existing = listed.data?.users?.find((u: { email?: string }) => u.email?.toLowerCase() === email.toLowerCase())
  if (existing?.id) {
    return existing.id
  }
  const created = await adminAuth.createUser({ email, password, name })
  if (created.error || !created.data?.user?.id) {
    // Handle concurrent creation race
    const retry = await adminAuth.listUsers({ search: { field: 'email', value: email }, limit: 20 })
    const found = retry.data?.users?.find((u: { email?: string }) => u.email?.toLowerCase() === email.toLowerCase())
    if (found?.id) return found.id
    throw new Error(created.error?.message ?? `Failed to provision demo account ${email}`)
  }
  return created.data.user.id
}

/**
 * Idempotently seeds realistic demo accounts (Thabo learner, Ms. Nomsa teacher,
 * plus 3 Grade 12 cohort peers with authentic CAPS attempts & misconceptions).
 */
export async function ensureDemoEnvironmentSeeded(): Promise<{
  learnerId: string
  teacherId: string
  adminId: string
}> {
  const adminDb = getServerAdminDataClient()

  const learnerId = await ensureAuthUser(
    DEMO_ACCOUNTS.learner.email,
    DEMO_ACCOUNTS.learner.password,
    DEMO_ACCOUNTS.learner.displayName
  )
  const teacherId = await ensureAuthUser(
    DEMO_ACCOUNTS.teacher.email,
    DEMO_ACCOUNTS.teacher.password,
    DEMO_ACCOUNTS.teacher.displayName
  )
  const adminId = await ensureAuthUser(
    DEMO_ACCOUNTS.admin.email,
    DEMO_ACCOUNTS.admin.password,
    DEMO_ACCOUNTS.admin.displayName
  )

  await adminDb.from('user_profiles').upsert(
    [
      {
        id: learnerId,
        display_name: DEMO_ACCOUNTS.learner.displayName,
        role: 'learner',
        school_name: DEMO_ACCOUNTS.learner.schoolName,
        home_language: DEMO_ACCOUNTS.learner.homeLanguage,
        grade: 12,
      },
      {
        id: teacherId,
        display_name: DEMO_ACCOUNTS.teacher.displayName,
        role: 'teacher',
        school_name: DEMO_ACCOUNTS.teacher.schoolName,
        home_language: DEMO_ACCOUNTS.teacher.homeLanguage,
        grade: 12,
      },
      {
        id: adminId,
        display_name: DEMO_ACCOUNTS.admin.displayName,
        role: 'admin',
        school_name: DEMO_ACCOUNTS.admin.schoolName,
        home_language: DEMO_ACCOUNTS.admin.homeLanguage,
        grade: 12,
      },
    ],
    { onConflict: 'id' }
  )

  // Seed Thabo's initial mastered objective so roadmap shows real progression
  const { data: thaboAttempts } = await adminDb
    .from('dialog_attempts')
    .select('id')
    .eq('owner_id', learnerId)
    .limit(1)

  if (!thaboAttempts || thaboAttempts.length === 0) {
    await adminDb.from('dialog_attempts').insert({
      owner_id: learnerId,
      objective_id: 'obj-math-quad-pattern',
      learner_response:
        'The first differences are 5, 9, 13, 17 so they are not constant, meaning it is not arithmetic. When we subtract again we get 4 every time (constant second difference), which proves it is quadratic. Since 2a equals the second difference 4, a must be 2.',
      overall_score: 91,
      concept_coverage: 100,
      reasoning_depth: 85,
      mastery_status: 'mastered',
      demonstrated_concepts: [
        'first differences are not constant so not arithmetic',
        'second differences are constant (4) confirming quadratic',
        'relationship 2a equals the constant second difference',
        'therefore a = 2',
      ],
      missing_concepts: [],
      detected_misconceptions: [],
      efal_fairness_note: 'Clear causal chain credited in full.',
      learner_feedback:
        'Brilliant explanation, Thabo! You proved why the sequence is quadratic and linked 2a = 4 directly to a = 2.',
      socratic_followup: 'Now that a = 2, how would you use the first term and first difference to find b and c?',
      panel_audit: {
        mode: 'bedrock_three_stage',
        region: 'us-east-1',
        rotationSeed: 'demo-seed-01',
        usedHandwritingImage: false,
        agreement: 'unanimous',
        estimatedCostUsd: 0.0029,
        stages: [
          {
            role: 'marker',
            modelId: 'us.amazon.nova-2-lite-v1:0',
            modelLabel: 'Amazon Nova 2 Lite',
            score: 90,
            verdict: 'mastered',
            rationale: 'All four CAPS concepts articulated cleanly with valid causal steps.',
            latencyMs: 840,
            status: 'ok',
          },
          {
            role: 'reviewer',
            modelId: 'us.anthropic.claude-haiku-4-5-20251001-v1:0',
            modelLabel: 'Anthropic Claude Haiku 4.5',
            score: 92,
            verdict: 'agree',
            rationale: 'No EFAL bias detected; reasoning is exam-ready for NSC Paper 1.',
            latencyMs: 520,
            status: 'ok',
          },
          {
            role: 'finaliser',
            modelId: 'us.amazon.nova-pro-v1:0',
            modelLabel: 'Amazon Nova Pro',
            score: 91,
            verdict: 'mastered',
            rationale: 'Unanimous consensus across all three Bedrock assessors.',
            latencyMs: 610,
            status: 'ok',
          },
        ],
      },
    })
  }

  // Seed cohort peers once so Teacher Misconception Heatmap is immediately rich
  for (const peer of COHORT_PEERS) {
    const peerId = await ensureAuthUser(peer.email, peer.password, peer.displayName)
    await adminDb.from('user_profiles').upsert(
      {
        id: peerId,
        display_name: peer.displayName,
        role: 'learner',
        school_name: DEMO_ACCOUNTS.teacher.schoolName,
        home_language: peer.homeLanguage,
        grade: 12,
      },
      { onConflict: 'id' }
    )

    const { data: existingAttempts } = await adminDb
      .from('dialog_attempts')
      .select('id')
      .eq('owner_id', peerId)
      .limit(1)

    if (!existingAttempts || existingAttempts.length === 0) {
      await adminDb.from('dialog_attempts').insert(
        peer.attempts.map((a, idx) => ({
          owner_id: peerId,
          ...a,
          panel_audit: {
            mode: 'bedrock_three_stage',
            region: 'us-east-1',
            rotationSeed: `cohort-${idx + 1}`,
            usedHandwritingImage: false,
            agreement: 'unanimous',
            estimatedCostUsd: 0.0031,
            stages: [
              {
                role: 'marker',
                modelId: 'us.anthropic.claude-haiku-4-5-20251001-v1:0',
                modelLabel: 'Anthropic Claude Haiku 4.5',
                score: a.overall_score,
                verdict: a.mastery_status,
                rationale: 'Evaluated conceptual CAPS understanding and identified misconceptions.',
                latencyMs: 490,
                status: 'ok',
              },
              {
                role: 'reviewer',
                modelId: 'us.amazon.nova-pro-v1:0',
                modelLabel: 'Amazon Nova Pro',
                score: a.overall_score,
                verdict: 'agree',
                rationale: 'Verified EFAL fairness and confirmed misconception evidence.',
                latencyMs: 540,
                status: 'ok',
              },
              {
                role: 'finaliser',
                modelId: 'us.amazon.nova-2-lite-v1:0',
                modelLabel: 'Amazon Nova 2 Lite',
                score: a.overall_score,
                verdict: a.mastery_status,
                rationale: 'Finalised consensus score and Socratic next-step question.',
                latencyMs: 680,
                status: 'ok',
              },
            ],
          },
        }))
      )
    }
  }

  return { learnerId, teacherId, adminId }
}
