export type SubjectName = 'Mathematics' | 'Physical Sciences'
export type BloomLevel = 'understand' | 'apply' | 'analyze' | 'evaluate'
export type UserRole = 'learner' | 'teacher' | 'admin'
export type MasteryStatus = 'needs_support' | 'developing' | 'mastered'

export interface CommonMisconception {
  code: string
  label: string
  explanation: string
}

export interface CurriculumTopic {
  id: string
  subject: SubjectName
  grade: number
  caps_code: string
  title: string
  summary: string
  prerequisite_topic_id: string | null
  sort_order: number
}

export interface CurriculumObjective {
  id: string
  topic_id: string
  bloom_level: BloomLevel
  title: string
  description: string
  socratic_prompt: string
  key_concepts: string[]
  common_misconceptions: CommonMisconception[]
  caps_memo_guidance: string
  sort_order: number
  authored_by?: string | null
  created_at?: string
}

export interface QuizQuestion {
  id: string
  subject: SubjectName
  topicId: string
  topicTitle: string
  capsCode: string
  prompt: string
  options: Array<{ id: string; text: string }>
  correctOptionId: string
  memoExplanation: string
  misconceptionTrap: string
}

export interface QuizAnswerRecord {
  questionId: string
  selectedOptionId: string
  correctOptionId: string
  isCorrect: boolean
  topicTitle: string
}

export interface QuizSession {
  id: number
  owner_id: string
  subject: SubjectName | 'Mixed'
  score: number
  correct_count: number
  total_questions: number
  duration_seconds: number
  weak_topics: string[]
  answers: QuizAnswerRecord[]
  created_at: string
}

export interface UserProfile {
  id: string
  display_name: string
  role: UserRole
  school_name: string
  home_language: string
  grade: number
  created_at?: string
}

export interface DetectedMisconception {
  code: string
  label: string
  evidence: string
}

export interface PanelStageAudit {
  role: 'marker' | 'reviewer' | 'finaliser'
  modelId: string
  modelLabel: string
  score: number
  verdict: string
  rationale: string
  latencyMs: number
  status: 'ok' | 'fallback'
}

export interface PanelAudit {
  mode: 'bedrock_three_stage' | 'bedrock_partial' | 'heuristic_fallback'
  region: string
  rotationSeed: string
  usedHandwritingImage: boolean
  agreement: 'unanimous' | 'adjusted_after_review' | 'heuristic'
  stages: PanelStageAudit[]
  estimatedCostUsd: number
}

export interface DialogAttempt {
  id: number
  owner_id: string
  objective_id: string
  learner_response: string
  handwriting_s3_key: string | null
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
  created_at: string
}

export interface CoachMessage {
  id: number
  owner_id: string
  attempt_id: number
  sender: 'learner' | 'coach'
  message: string
  created_at: string
}

export interface ObjectiveHeatmapRow {
  objectiveId: string
  objectiveTitle: string
  subject: SubjectName
  topicTitle: string
  attemptCount: number
  learnerCount: number
  avgScore: number
  masteredCount: number
  strugglingCount: number
  topMisconception: string | null
}

export interface MisconceptionHotspot {
  code: string
  label: string
  subject: SubjectName
  objectiveTitle: string
  occurrences: number
  affectedLearners: number
  sampleEvidence: string
}

export interface InterventionAlert {
  learnerId: string
  learnerName: string
  homeLanguage: string
  objectiveId: string
  objectiveTitle: string
  attempts: number
  latestScore: number
  reason: string
}

export interface CohortAnalytics {
  totalLearners: number
  totalAttempts: number
  avgMasteryScore: number
  efalLearnersSupported: number
  heatmap: ObjectiveHeatmapRow[]
  misconceptionHotspots: MisconceptionHotspot[]
  interventionAlerts: InterventionAlert[]
}

export interface ModelCalibrationStat {
  modelId: string
  modelLabel: string
  invocations: number
  markerCount: number
  reviewerCount: number
  finaliserCount: number
  avgScore: number
  avgLatencyMs: number
  fallbackCount: number
}

export interface RecentAuditRow {
  attemptId: number
  objectiveTitle: string
  finalScore: number
  agreement: string
  spread: number
  estimatedCostUsd: number
  stages: Array<{ role: string; modelLabel: string; score: number; latencyMs: number; status: string }>
  createdAt: string
}

export interface AdminCalibrationReport {
  totalAuditedAttempts: number
  unanimousCount: number
  adjustedCount: number
  heuristicCount: number
  agreementRatePct: number
  avgScoreSpread: number
  totalSpendUsd: number
  avgCostPerAttemptUsd: number
  projectedClassMonthlyUsd: number
  models: ModelCalibrationStat[]
  recentAudits: RecentAuditRow[]
}
