import type {
  CohortAnalytics,
  CurriculumObjective,
  CurriculumTopic,
  DialogAttempt,
  InterventionAlert,
  MisconceptionHotspot,
  ObjectiveHeatmapRow,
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
