import { describe, expect, it } from 'vitest'
import { computeAdminCalibrationReport, computeCohortAnalytics } from '@/lib/analytics'
import {
  evaluateHeuristicFallback,
  masteryStatusFromScore,
  selectPanelRotation,
} from '@/lib/bedrock-panel'
import { splitMathSegments } from '@/components/MathText'
import { LESSON_GUIDES } from '@/lib/lesson-content'
import { buildShuffledQuiz, gradeQuizSubmission, NSC_QUIZ_BANK } from '@/lib/nsc-quiz-bank'
import { MAX_HANDWRITING_BYTES, validateHandwritingFile } from '@/lib/s3-storage'
import type { CurriculumObjective, CurriculumTopic, DialogAttempt, UserProfile } from '@/lib/types'

const SAMPLE_TOPIC: CurriculumTopic = {
  id: 'phys-newton',
  subject: 'Physical Sciences',
  grade: 12,
  caps_code: 'CAPS-PS12-P1-T1',
  title: 'Momentum, Impulse & Vertical Projectile Motion',
  summary: 'Vertical projectile motion and impulse.',
  prerequisite_topic_id: null,
  sort_order: 1,
}

const SAMPLE_OBJECTIVE: CurriculumObjective = {
  id: 'obj-phys-vpm-top',
  topic_id: 'phys-newton',
  bloom_level: 'understand',
  title: 'Velocity vs Acceleration at Maximum Height',
  description: 'Distinguish velocity from gravitational acceleration at apex.',
  socratic_prompt: 'Explain velocity and acceleration at maximum height.',
  key_concepts: [
    'instantaneous velocity is 0 m/s at maximum height',
    'gravitational force still acts downward throughout the motion',
    'acceleration remains 9.8 m/s^2 downwards',
  ],
  common_misconceptions: [
    {
      code: 'VPM-ACCEL-ZERO-TOP',
      label: 'Believing acceleration is zero at maximum height',
      explanation: 'Gravity never switches off.',
    },
  ],
  caps_memo_guidance: 'Separate v = 0 from a = 9.8 m/s^2 downwards.',
  sort_order: 1,
}

describe('Rotating 3-Model Bedrock Panel', () => {
  it('assigns three distinct models deterministically per submission', () => {
    const rot1 = selectPanelRotation('obj-phys-vpm-top', 'Gravity still pulls the ball downward.')
    const rot2 = selectPanelRotation('obj-phys-vpm-top', 'Gravity still pulls the ball downward.')

    expect(rot1.rotationSeed).toBe(rot2.rotationSeed)
    expect(rot1.marker.id).toBe(rot2.marker.id)
    expect(new Set([rot1.marker.id, rot1.reviewer.id, rot1.finaliser.id]).size).toBe(3)
  })

  it('rotates roles across different inputs so no model holds a permanent seat', () => {
    const markers = new Set<string>()
    for (let i = 0; i < 15; i++) {
      const rot = selectPanelRotation('obj-phys-vpm-top', `Learner response variation #${i} explaining gravity`)
      markers.add(rot.marker.id)
    }
    expect(markers.size).toBeGreaterThan(1)
  })

  it('maps scores cleanly to CAPS mastery bands', () => {
    expect(masteryStatusFromScore(85)).toBe('mastered')
    expect(masteryStatusFromScore(80)).toBe('mastered')
    expect(masteryStatusFromScore(65)).toBe('developing')
    expect(masteryStatusFromScore(49)).toBe('needs_support')
  })

  it('produces structured heuristic fallback when offline', () => {
    const strong = evaluateHeuristicFallback(
      SAMPLE_OBJECTIVE,
      'At maximum height the instantaneous velocity is 0 m/s, however gravitational force still acts downward so acceleration remains 9.8 m/s^2 downwards because gravity never switches off.',
      'seed123'
    )
    const weak = evaluateHeuristicFallback(SAMPLE_OBJECTIVE, 'It stops.', 'seed456')

    expect(strong.overall_score).toBeGreaterThan(weak.overall_score)
    expect(strong.panel_audit.mode).toBe('heuristic_fallback')
    expect(weak.detected_misconceptions.length).toBeGreaterThan(0)
  })
})

describe('Handwriting Photo Validation', () => {
  it('accepts valid JPEG under 5 MB and rejects oversized or invalid MIME types', () => {
    const valid = new File([new Uint8Array(1024)], 'working.jpg', { type: 'image/jpeg' })
    expect(validateHandwritingFile(valid)).toBeNull()

    const pdf = new File([new Uint8Array(1024)], 'notes.pdf', { type: 'application/pdf' })
    expect(validateHandwritingFile(pdf)).toContain('JPEG, PNG, or WebP')

    const huge = new File([new Uint8Array(MAX_HANDWRITING_BYTES + 1)], 'huge.png', { type: 'image/png' })
    expect(validateHandwritingFile(huge)).toContain('under 5 MB')
  })
})

describe('Teacher Cohort Misconception Analytics', () => {
  it('aggregates misconception hotspots and flags struggling learners', () => {
    const profiles: UserProfile[] = [
      {
        id: 'u1',
        display_name: 'Lerato',
        role: 'learner',
        school_name: 'Khayelitsha Secondary',
        home_language: 'isiXhosa (EFAL)',
        grade: 12,
      },
      {
        id: 'u2',
        display_name: 'Sipho',
        role: 'learner',
        school_name: 'Khayelitsha Secondary',
        home_language: 'isiZulu (EFAL)',
        grade: 12,
      },
    ]

    const makeAttempt = (id: number, ownerId: string, score: number): DialogAttempt => ({
      id,
      owner_id: ownerId,
      objective_id: SAMPLE_OBJECTIVE.id,
      learner_response: 'Acceleration is zero at the top.',
      handwriting_s3_key: null,
      overall_score: score,
      concept_coverage: score,
      reasoning_depth: score,
      mastery_status: masteryStatusFromScore(score),
      demonstrated_concepts: [],
      missing_concepts: ['acceleration remains 9.8 m/s^2 downwards'],
      detected_misconceptions:
        score < 60
          ? [
              {
                code: 'VPM-ACCEL-ZERO-TOP',
                label: 'Believing acceleration is zero at maximum height',
                evidence: 'Stated acceleration is zero at the top.',
              },
            ]
          : [],
      efal_fairness_note: 'Graded fairly.',
      learner_feedback: 'Review gravity.',
      socratic_followup: 'Why does the ball fall back down?',
      panel_audit: {
        mode: 'bedrock_three_stage',
        region: 'us-east-1',
        rotationSeed: 'abc',
        usedHandwritingImage: false,
        agreement: 'unanimous',
        stages: [],
        estimatedCostUsd: 0.003,
      },
      created_at: new Date(Date.now() + id * 1000).toISOString(),
    })

    const analytics = computeCohortAnalytics({
      topics: [SAMPLE_TOPIC],
      objectives: [SAMPLE_OBJECTIVE],
      profiles,
      attempts: [makeAttempt(1, 'u1', 40), makeAttempt(2, 'u2', 88)],
    })

    expect(analytics.totalLearners).toBe(2)
    expect(analytics.efalLearnersSupported).toBe(2)
    expect(analytics.misconceptionHotspots[0]?.code).toBe('VPM-ACCEL-ZERO-TOP')
    expect(analytics.interventionAlerts).toHaveLength(1)
    expect(analytics.interventionAlerts[0]?.learnerName).toBe('Lerato')
  })
})

describe('Timed NSC Exam Self-Check Quiz Engine', () => {
  it('builds subject-filtered shuffled quizzes and grades weak topics accurately', () => {
    const mathQuiz = buildShuffledQuiz('Mathematics', 4)
    expect(mathQuiz).toHaveLength(4)
    expect(mathQuiz.every((q) => q.subject === 'Mathematics')).toBe(true)

    const sample1 = NSC_QUIZ_BANK[0]
    const sample2 = NSC_QUIZ_BANK[6]
    const graded = gradeQuizSubmission([
      { questionId: sample1.id, selectedOptionId: sample1.correctOptionId },
      { questionId: sample2.id, selectedOptionId: 'wrong-choice' },
    ])

    expect(graded.correctCount).toBe(1)
    expect(graded.totalQuestions).toBe(2)
    expect(graded.score).toBe(50)
    expect(graded.weakTopics).toEqual([sample2.topicTitle])
  })
})

describe('KaTeX Math Segmenter & Admin Calibration Report', () => {
  it('parses digit-leading inline LaTeX like $0 < x < 1$ and $90^\\circ$', () => {
    const segs = splitMathSegments('Check $0 < x < 1$ and $90^\\circ$ for convergence.')
    const inlines = segs.filter((s) => s.type === 'inline').map((s) => s.value)
    expect(inlines).toEqual(['0 < x < 1', '90^\\circ'])
  })

  it('computes inter-model agreement, seat balance, and class monthly cost', () => {
    const attempt: DialogAttempt = {
      id: 1,
      owner_id: 'u1',
      objective_id: SAMPLE_OBJECTIVE.id,
      learner_response: 'Test',
      handwriting_s3_key: null,
      overall_score: 85,
      concept_coverage: 90,
      reasoning_depth: 80,
      mastery_status: 'mastered',
      demonstrated_concepts: [],
      missing_concepts: [],
      detected_misconceptions: [],
      efal_fairness_note: 'Fair',
      learner_feedback: 'Good',
      socratic_followup: 'Why?',
      panel_audit: {
        mode: 'bedrock_three_stage',
        region: 'us-east-1',
        rotationSeed: 'abc',
        usedHandwritingImage: false,
        agreement: 'adjusted_after_review',
        estimatedCostUsd: 0.005,
        stages: [
          {
            role: 'marker',
            modelId: 'us.amazon.nova-2-lite-v1:0',
            modelLabel: 'Amazon Nova 2 Lite',
            score: 90,
            verdict: 'mastered',
            rationale: 'ok',
            latencyMs: 1200,
            status: 'ok',
          },
          {
            role: 'reviewer',
            modelId: 'us.mistral.pixtral-large-2502-v1:0',
            modelLabel: 'Mistral Pixtral Large 25.02',
            score: 80,
            verdict: 'adjust_down',
            rationale: 'ok',
            latencyMs: 2100,
            status: 'ok',
          },
          {
            role: 'finaliser',
            modelId: 'us.amazon.nova-pro-v1:0',
            modelLabel: 'Amazon Nova Pro',
            score: 85,
            verdict: 'mastered',
            rationale: 'ok',
            latencyMs: 1500,
            status: 'ok',
          },
        ],
      },
      created_at: new Date().toISOString(),
    }

    const report = computeAdminCalibrationReport({
      attempts: [attempt],
      objectives: [SAMPLE_OBJECTIVE],
    })
    expect(report.totalAuditedAttempts).toBe(1)
    expect(report.adjustedCount).toBe(1)
    expect(report.avgScoreSpread).toBe(10)
    expect(report.models).toHaveLength(3)
    expect(report.projectedClassMonthlyUsd).toBe(5)
  })

  it('provides lesson notes, worked examples, and interactive diagrams for all 12 CAPS objectives', () => {
    const keys = Object.keys(LESSON_GUIDES)
    expect(keys).toHaveLength(12)
    for (const id of keys) {
      const g = LESSON_GUIDES[id]
      expect(g.efalIntuition.length).toBeGreaterThan(40)
      expect(g.workedSteps.length).toBeGreaterThanOrEqual(2)
      expect(g.keyFormulas.length).toBeGreaterThanOrEqual(2)
    }
  })
})
