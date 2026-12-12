import type {
  AdminCalibrationReport,
  CohortAnalytics,
  CurriculumObjective,
  CurriculumTopic,
  DialogAttempt,
  InterventionAlert,
  MisconceptionHotspot,
  ModelCalibrationStat,
  ObjectiveHeatmapRow,
  RecentAuditRow,
  UserProfile,
} from './types'

export function computeCohortAnalytics(params: {
  topics: CurriculumTopic[]
  objectives: CurriculumObjective[]
  profiles: UserProfile[]
  attempts: DialogAttempt[]
}): CohortAnalytics {
  const { topics, objectives, profiles, attempts } = params
  const topicById = new Map(topics.map((t) => [t.id, t]))
  const objById = new Map(objectives.map((o) => [o.id, o]))
  const profileById = new Map(profiles.map((p) => [p.id, p]))

  const learnerProfiles = profiles.filter((p) => p.role === 'learner')
  const efalLearnersSupported = learnerProfiles.filter(
    (p) => !p.home_language.toLowerCase().startsWith('english (home')
  ).length

  // Best/latest score per learner per objective for heatmap
  const attemptsByObjective = new Map<string, DialogAttempt[]>()
  for (const a of attempts) {
    const list = attemptsByObjective.get(a.objective_id) ?? []
    list.push(a)
    attemptsByObjective.set(a.objective_id, list)
  }

  const heatmap: ObjectiveHeatmapRow[] = objectives
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((obj) => {
      const topic = topicById.get(obj.topic_id)
      const list = attemptsByObjective.get(obj.id) ?? []
      const byLearner = new Map<string, DialogAttempt[]>()
      const misconceptionCounts = new Map<string, number>()

      for (const a of list) {
        const l = byLearner.get(a.owner_id) ?? []
        l.push(a)
        byLearner.set(a.owner_id, l)
        for (const m of a.detected_misconceptions ?? []) {
          misconceptionCounts.set(m.label, (misconceptionCounts.get(m.label) ?? 0) + 1)
        }
      }

      const latestScores: number[] = []
      let masteredCount = 0
      let strugglingCount = 0
      for (const [, learnerAttempts] of byLearner) {
        const sorted = learnerAttempts.slice().sort((x, y) => y.created_at.localeCompare(x.created_at))
        const latest = sorted[0]
        latestScores.push(latest.overall_score)
        if (latest.overall_score >= 80) masteredCount += 1
        else if (latest.overall_score < 60) strugglingCount += 1
      }

      const avgScore =
        latestScores.length > 0
          ? Math.round(latestScores.reduce((acc, v) => acc + v, 0) / latestScores.length)
          : 0

      let topMisconception: string | null = null
      let topCount = 0
      for (const [label, count] of misconceptionCounts) {
        if (count > topCount) {
          topCount = count
          topMisconception = label
        }
      }

      return {
        objectiveId: obj.id,
        objectiveTitle: obj.title,
        subject: topic?.subject ?? 'Mathematics',
        topicTitle: topic?.title ?? 'CAPS Topic',
        attemptCount: list.length,
        learnerCount: byLearner.size,
        avgScore,
        masteredCount,
        strugglingCount,
        topMisconception,
      }
    })

  // Aggregate misconception hotspots across cohort
  const hotspotMap = new Map<
    string,
    {
      code: string
      label: string
      subject: 'Mathematics' | 'Physical Sciences'
      objectiveTitle: string
      occurrences: number
      learners: Set<string>
      sampleEvidence: string
    }
  >()

  for (const a of attempts) {
    const obj = objById.get(a.objective_id)
    const topic = obj ? topicById.get(obj.topic_id) : undefined
    for (const m of a.detected_misconceptions ?? []) {
      const key = `${a.objective_id}::${m.code || m.label}`
      const existing = hotspotMap.get(key)
      if (existing) {
        existing.occurrences += 1
        existing.learners.add(a.owner_id)
      } else {
        hotspotMap.set(key, {
          code: m.code || 'CAPS-MISC',
          label: m.label,
          subject: topic?.subject ?? 'Mathematics',
          objectiveTitle: obj?.title ?? a.objective_id,
          occurrences: 1,
          learners: new Set([a.owner_id]),
          sampleEvidence: m.evidence,
        })
      }
    }
  }

  const misconceptionHotspots: MisconceptionHotspot[] = Array.from(hotspotMap.values())
    .map((h) => ({
      code: h.code,
      label: h.label,
      subject: h.subject,
      objectiveTitle: h.objectiveTitle,
      occurrences: h.occurrences,
      affectedLearners: h.learners.size,
      sampleEvidence: h.sampleEvidence,
    }))
    .sort((a, b) => b.occurrences - a.occurrences)
    .slice(0, 8)

  // Intervention alerts: learners stuck (<60% on latest attempt or declining score)
  const alerts: InterventionAlert[] = []
  const byLearnerObj = new Map<string, DialogAttempt[]>()
  for (const a of attempts) {
    const key = `${a.owner_id}::${a.objective_id}`
    const arr = byLearnerObj.get(key) ?? []
    arr.push(a)
    byLearnerObj.set(key, arr)
  }

  for (const [, list] of byLearnerObj) {
    const sorted = list.slice().sort((x, y) => x.created_at.localeCompare(y.created_at))
    const latest = sorted[sorted.length - 1]
    const prev = sorted.length >= 2 ? sorted[sorted.length - 2] : null
    const profile = profileById.get(latest.owner_id)
    const obj = objById.get(latest.objective_id)

    if (latest.overall_score < 55) {
      alerts.push({
        learnerId: latest.owner_id,
        learnerName: profile?.display_name ?? 'Learner',
        homeLanguage: profile?.home_language ?? 'EFAL',
        objectiveId: latest.objective_id,
        objectiveTitle: obj?.title ?? latest.objective_id,
        attempts: sorted.length,
        latestScore: latest.overall_score,
        reason:
          sorted.length >= 2
            ? `Stuck after ${sorted.length} attempts (${latest.overall_score}%) — needs 1-on-1 misconception check`
            : `Core misconception flagged (${latest.overall_score}%) — early intervention recommended`,
      })
    } else if (prev && latest.overall_score + 15 <= prev.overall_score) {
      alerts.push({
        learnerId: latest.owner_id,
        learnerName: profile?.display_name ?? 'Learner',
        homeLanguage: profile?.home_language ?? 'EFAL',
        objectiveId: latest.objective_id,
        objectiveTitle: obj?.title ?? latest.objective_id,
        attempts: sorted.length,
        latestScore: latest.overall_score,
        reason: `Mastery dropped from ${prev.overall_score}% to ${latest.overall_score}%`,
      })
    }
  }

  alerts.sort((a, b) => a.latestScore - b.latestScore)

  const avgMasteryScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.overall_score, 0) / attempts.length)
      : 0

  return {
    totalLearners: Math.max(learnerProfiles.length, new Set(attempts.map((a) => a.owner_id)).size),
    totalAttempts: attempts.length,
    avgMasteryScore,
    efalLearnersSupported,
    heatmap,
    misconceptionHotspots,
    interventionAlerts: alerts.slice(0, 10),
  }
}

export function computeAdminCalibrationReport(params: {
  attempts: DialogAttempt[]
  objectives: CurriculumObjective[]
}): AdminCalibrationReport {
  const { attempts, objectives } = params
  const objTitleById = new Map(objectives.map((o) => [o.id, o.title]))

  let unanimousCount = 0
  let adjustedCount = 0
  let heuristicCount = 0
  let totalSpread = 0
  let spreadSamples = 0
  let totalSpendUsd = 0

  const modelMap = new Map<
    string,
    {
      modelId: string
      modelLabel: string
      invocations: number
      markerCount: number
      reviewerCount: number
      finaliserCount: number
      scoreSum: number
      latencySum: number
      latencySamples: number
      fallbackCount: number
    }
  >()

  const recentAudits: RecentAuditRow[] = []

  const sorted = attempts.slice().sort((a, b) => b.created_at.localeCompare(a.created_at))

  for (const a of sorted) {
    const audit = a.panel_audit
    if (!audit || !Array.isArray(audit.stages)) continue

    if (audit.agreement === 'unanimous') unanimousCount += 1
    else if (audit.agreement === 'adjusted_after_review') adjustedCount += 1
    else heuristicCount += 1

    const cost = Number(audit.estimatedCostUsd ?? 0)
    if (Number.isFinite(cost)) totalSpendUsd += cost

    const okScores = audit.stages.filter((s) => s.status === 'ok').map((s) => s.score)
    const spread = okScores.length >= 2 ? Math.max(...okScores) - Math.min(...okScores) : 0
    if (okScores.length >= 2) {
      totalSpread += spread
      spreadSamples += 1
    }

    for (const st of audit.stages) {
      const existing = modelMap.get(st.modelId) ?? {
        modelId: st.modelId,
        modelLabel: st.modelLabel,
        invocations: 0,
        markerCount: 0,
        reviewerCount: 0,
        finaliserCount: 0,
        scoreSum: 0,
        latencySum: 0,
        latencySamples: 0,
        fallbackCount: 0,
      }
      existing.invocations += 1
      if (st.role === 'marker') existing.markerCount += 1
      else if (st.role === 'reviewer') existing.reviewerCount += 1
      else if (st.role === 'finaliser') existing.finaliserCount += 1
      existing.scoreSum += st.score
      if (st.status === 'ok' && st.latencyMs > 0) {
        existing.latencySum += st.latencyMs
        existing.latencySamples += 1
      }
      if (st.status === 'fallback') existing.fallbackCount += 1
      modelMap.set(st.modelId, existing)
    }

    if (recentAudits.length < 10) {
      recentAudits.push({
        attemptId: a.id,
        objectiveTitle: objTitleById.get(a.objective_id) ?? a.objective_id,
        finalScore: a.overall_score,
        agreement: audit.agreement,
        spread,
        estimatedCostUsd: cost,
        stages: audit.stages.map((s) => ({
          role: s.role,
          modelLabel: s.modelLabel,
          score: s.score,
          latencyMs: s.latencyMs,
          status: s.status,
        })),
        createdAt: a.created_at,
      })
    }
  }

  const totalAuditedAttempts = unanimousCount + adjustedCount + heuristicCount
  const bedrockCount = unanimousCount + adjustedCount
  const agreementRatePct = bedrockCount > 0 ? Math.round((unanimousCount / bedrockCount) * 100) : 100
  const avgScoreSpread = spreadSamples > 0 ? Number((totalSpread / spreadSamples).toFixed(1)) : 0
  const avgCostPerAttemptUsd =
    totalAuditedAttempts > 0 ? Number((totalSpendUsd / totalAuditedAttempts).toFixed(5)) : 0.0035
  // 40 learners × 25 Socratic explanations / month = 1,000 graded responses
  const projectedClassMonthlyUsd = Number((avgCostPerAttemptUsd * 1000).toFixed(2))

  const models: ModelCalibrationStat[] = Array.from(modelMap.values())
    .map((m) => ({
      modelId: m.modelId,
      modelLabel: m.modelLabel,
      invocations: m.invocations,
      markerCount: m.markerCount,
      reviewerCount: m.reviewerCount,
      finaliserCount: m.finaliserCount,
      avgScore: m.invocations > 0 ? Math.round(m.scoreSum / m.invocations) : 0,
      avgLatencyMs: m.latencySamples > 0 ? Math.round(m.latencySum / m.latencySamples) : 0,
      fallbackCount: m.fallbackCount,
    }))
    .sort((a, b) => b.invocations - a.invocations)

  return {
    totalAuditedAttempts,
    unanimousCount,
    adjustedCount,
    heuristicCount,
    agreementRatePct,
    avgScoreSpread,
    totalSpendUsd: Number(totalSpendUsd.toFixed(5)),
    avgCostPerAttemptUsd,
    projectedClassMonthlyUsd,
    models,
    recentAudits,
  }
}
