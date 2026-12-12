'use client'

import { useEffect, useState } from 'react'
import { Loader2, RefreshCw, Sparkles } from 'lucide-react'
import type {
  CohortAnalytics,
  CurriculumObjective,
  CurriculumTopic,
  MisconceptionHotspot,
} from '@/lib/types'
import { TeacherAuthoringStudio } from './TeacherAuthoringStudio'
import { TeacherLearnerRoster } from './TeacherLearnerRoster'

interface TeacherDashboardProps {
  activeView: 'analytics' | 'roster' | 'author'
  topics: CurriculumTopic[]
  objectives: CurriculumObjective[]
  onObjectivePublished: (obj: CurriculumObjective) => void
}

export function TeacherDashboard({
  activeView,
  topics,
  objectives,
  onObjectivePublished,
}: TeacherDashboardProps) {
  const [analytics, setAnalytics] = useState<CohortAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [miniLessonFor, setMiniLessonFor] = useState<string | null>(null)
  const [miniLessonText, setMiniLessonText] = useState<string | null>(null)
  const [miniLessonBusy, setMiniLessonBusy] = useState(false)

  async function loadAnalytics() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/teacher/cohort')
      const payload = (await res.json()) as { analytics?: CohortAnalytics; error?: string }
      if (!res.ok || !payload.analytics) {
        setError(payload.error || 'Could not load class performance data.')
        return
      }
      setAnalytics(payload.analytics)
    } catch {
      setError('Unable to reach class analytics service.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAnalytics()
  }, [])

  async function handleGenerateMiniLesson(hotspot: MisconceptionHotspot) {
    setMiniLessonFor(hotspot.label)
    setMiniLessonText(null)
    setMiniLessonBusy(true)
    try {
      const res = await fetch('/api/teacher/mini-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          misconceptionLabel: hotspot.label,
          objectiveTitle: hotspot.objectiveTitle,
          subject: hotspot.subject,
          affectedLearners: hotspot.affectedLearners,
          sampleEvidence: hotspot.sampleEvidence,
        }),
      })
      const payload = (await res.json()) as { plan?: string; error?: string }
      setMiniLessonText(payload.plan || payload.error || 'Unable to draft mini-lesson.')
    } finally {
      setMiniLessonBusy(false)
    }
  }

  if (activeView === 'roster') {
    return <TeacherLearnerRoster />
  }

  if (activeView === 'author') {
    return (
      <TeacherAuthoringStudio
        topics={topics}
        objectives={objectives}
        onObjectivePublished={(obj) => {
          onObjectivePublished(obj)
          void loadAnalytics()
        }}
      />
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center border border-[#E4DDD0] bg-[#FDFCF9] py-20 text-sm text-[#55625D]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#154D38]" />
        Loading Grade 12 Class Pulse...
      </div>
    )
  }

  if (error || !analytics) {
    return (
      <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] p-5 text-sm text-[#7D2222]">
        {error || 'Unable to load class data.'}
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Clean Single Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B86B1A]">
            Grade 12 CAPS · Mathematics &amp; Physical Sciences
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-medium text-[#11241E]">
            Class Pulse &amp; Misconceptions
          </h1>
          <p className="mt-1 text-sm text-[#55625D]">
            See which conceptual errors are repeating across your class and which learners need a 1-on-1 check-in
            before the next exam.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAnalytics}
          className="inline-flex items-center gap-1.5 border border-[#D7CFC0] bg-[#FDFCF9] px-3.5 py-2 text-xs font-semibold text-[#141D1A] hover:bg-[#F3EFE6]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </header>

      {/* Hairline KPI Strip */}
      <div className="grid divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#FDFCF9] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <ClassStat label="Active Learners" value={String(analytics.totalLearners)} sub="Grade 12 cohort" />
        <ClassStat label="Explanations Graded" value={String(analytics.totalAttempts)} sub="Open-ended dialogs" />
        <ClassStat label="Class Avg Mastery" value={`${analytics.avgMasteryScore}%`} sub="80% = exam-ready" />
        <ClassStat label="EFAL Learners" value={String(analytics.efalLearnersSupported)} sub="Graded on meaning" />
      </div>

      {/* Two-column editorial layout: Misconceptions + Intervention Queue */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-7">
          <div>
            <h2 className="font-editorial text-xl font-medium text-[#11241E]">
              Where learners are getting stuck
            </h2>
            <p className="mt-0.5 text-xs text-[#55625D]">
              Generate a 5-minute chalkboard re-teaching plan for any recurring misconception below.
            </p>
          </div>

          <div className="divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#FDFCF9]">
            {analytics.misconceptionHotspots.length === 0 ? (
              <p className="p-5 text-xs text-[#6B7873]">No recurring misconceptions detected yet.</p>
            ) : (
              analytics.misconceptionHotspots.map((h) => (
                <div key={`${h.code}-${h.objectiveTitle}`} className="p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9F2B2B]">
                        {h.code}
                      </span>
                      <span className="ml-2 text-sm font-semibold text-[#11241E]">{h.label}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#9F2B2B]">
                      {h.affectedLearners} learner{h.affectedLearners === 1 ? '' : 's'} ({h.occurrences}×)
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#6B7873]">
                    {h.subject} · {h.objectiveTitle}
                  </div>
                  <p className="mt-2 border-l-2 border-[#E4DDD0] pl-3 font-editorial text-sm italic text-[#4C5954]">
                    “{h.sampleEvidence}”
                  </p>
                  <button
                    type="button"
                    disabled={miniLessonBusy}
                    onClick={() => handleGenerateMiniLesson(h)}
                    className="mt-3.5 inline-flex items-center gap-1.5 bg-[#11241E] px-3.5 py-2 text-xs font-semibold text-[#FDFCF9] transition hover:bg-[#154D38] disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#E5C185]" />
                    Draft 5-Min Chalkboard Plan
                  </button>
                </div>
              ))
            )}
          </div>

          {(miniLessonBusy || miniLessonText) && (
            <div className="border-l-2 border-[#154D38] bg-[#FDFCF9] p-5 shadow-xs ring-1 ring-[#E4DDD0]">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#154D38]">
                5-Minute Chalkboard Mini-Lesson · {miniLessonFor}
              </div>
              {miniLessonBusy ? (
                <div className="mt-3 flex items-center gap-2 text-xs text-[#55625D]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#154D38]" />
                  Writing diagnostic hook, counterexample, and Think-Pair-Share prompt...
                </div>
              ) : (
                <div className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-[#24302C]">
                  {miniLessonText}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div>
            <h2 className="font-editorial text-xl font-medium text-[#11241E]">
              Learners to check in with today
            </h2>
            <p className="mt-0.5 text-xs text-[#55625D]">
              Sorted by lowest recent conceptual score.
            </p>
          </div>

          <div className="divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#FDFCF9]">
            {analytics.interventionAlerts.length === 0 ? (
              <p className="p-5 text-xs text-[#6B7873]">No urgent check-ins flagged today.</p>
            ) : (
              analytics.interventionAlerts.map((alert, idx) => (
                <div key={`${alert.learnerId}-${alert.objectiveId}-${idx}`} className="p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold text-[#11241E]">{alert.learnerName}</span>
                      <span className="ml-2 text-[11px] text-[#6B7873]">{alert.homeLanguage}</span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#9F2B2B]">{alert.latestScore}%</span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#3A4742]">{alert.objectiveTitle}</div>
                  <p className="mt-1 text-[11px] text-[#6B7873]">{alert.reason}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* CAPS Objective Mastery Table */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl font-medium text-[#11241E]">
          CAPS Objective Mastery Overview
        </h2>
        <div className="overflow-x-auto border border-[#E4DDD0] bg-[#FDFCF9]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E4DDD0] bg-[#F6F3EC] font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
              <tr>
                <th className="px-5 py-3">Subject &amp; Objective</th>
                <th className="px-4 py-3">Learners</th>
                <th className="px-4 py-3">Avg Mastery</th>
                <th className="px-4 py-3">Mastered / Needs Support</th>
                <th className="px-5 py-3">Top Misconception</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              {analytics.heatmap.map((row) => (
                <tr key={row.objectiveId} className="hover:bg-[#F9F7F2]">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#11241E]">{row.objectiveTitle}</div>
                    <div className="text-[11px] text-[#6B7873]">
                      {row.subject} · {row.topicTitle}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[#4C5954]">{row.learnerCount}</td>
                  <td className="px-4 py-3.5">
                    {row.learnerCount === 0 ? (
                      <span className="font-mono text-[#9AA6A1]">—</span>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-20 bg-[#ECE6DA]">
                          <div
                            className={`h-full ${
                              row.avgScore >= 80
                                ? 'bg-[#154D38]'
                                : row.avgScore >= 55
                                  ? 'bg-[#B86B1A]'
                                  : 'bg-[#9F2B2B]'
                            }`}
                            style={{ width: `${row.avgScore}%` }}
                          />
                        </div>
                        <span className="font-mono font-semibold text-[#11241E]">{row.avgScore}%</span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono">
                    <span className="text-[#154D38]">{row.masteredCount}</span>
                    <span className="mx-1.5 text-[#C6BEB0]">/</span>
                    <span className="text-[#9F2B2B]">{row.strugglingCount}</span>
                  </td>
                  <td className="px-5 py-3.5 text-[#4C5954]">{row.topMisconception ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function ClassStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="p-5">
      <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B7873]">{label}</div>
      <div className="mt-1.5 font-mono text-2xl font-semibold text-[#11241E]">{value}</div>
      <div className="mt-1 text-[11px] text-[#55625D]">{sub}</div>
    </div>
  )
}
