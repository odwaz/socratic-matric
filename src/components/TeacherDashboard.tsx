'use client'

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Flame,
  Loader2,
  PlusCircle,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react'
import type {
  CohortAnalytics,
  CurriculumObjective,
  CurriculumTopic,
  MisconceptionHotspot,
} from '@/lib/types'
import { TeacherAuthoringStudio } from './TeacherAuthoringStudio'

interface TeacherDashboardProps {
  topics: CurriculumTopic[]
  onObjectivePublished: (obj: CurriculumObjective) => void
}

export function TeacherDashboard({ topics, onObjectivePublished }: TeacherDashboardProps) {
  const [subTab, setSubTab] = useState<'analytics' | 'author'>('analytics')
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
        setError(payload.error || 'Could not load cohort analytics.')
        return
      }
      setAnalytics(payload.analytics)
    } catch {
      setError('Failed to reach cohort analytics API.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAnalytics()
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
      setMiniLessonText(payload.plan || payload.error || 'Unable to generate mini-lesson.')
    } finally {
      setMiniLessonBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Teacher Cohort Intelligence &amp; CAPS Authoring
          </h2>
          <p className="text-xs text-slate-600">
            Live misconception heatmaps plus custom CAPS objective authoring powered by Amplify Postgres 17 &amp; Bedrock.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setSubTab('analytics')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                subTab === 'analytics' ? 'bg-emerald-800 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Cohort Heatmap
            </button>
            <button
              type="button"
              onClick={() => setSubTab('author')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                subTab === 'author' ? 'bg-emerald-800 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Author CAPS Objective
            </button>
          </div>

          {subTab === 'analytics' && (
            <button
              type="button"
              onClick={loadAnalytics}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          )}
        </div>
      </div>

      {subTab === 'author' ? (
        <TeacherAuthoringStudio
          topics={topics}
          onObjectivePublished={(obj) => {
            onObjectivePublished(obj)
            void loadAnalytics()
          }}
        />
      ) : loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-sm text-slate-600">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-700" />
          Loading Grade 12 Cohort Misconception Heatmap...
        </div>
      ) : error || !analytics ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900">
          {error || 'Unable to load analytics.'}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <KpiCard
              icon={<Users className="h-4 w-4 text-emerald-700" />}
              label="Active Grade 12 Learners"
              value={String(analytics.totalLearners)}
            />
            <KpiCard
              icon={<BarChart3 className="h-4 w-4 text-amber-700" />}
              label="Graded Socratic Dialogs"
              value={String(analytics.totalAttempts)}
            />
            <KpiCard
              icon={<Sparkles className="h-4 w-4 text-emerald-700" />}
              label="Cohort Avg Mastery"
              value={`${analytics.avgMasteryScore}%`}
            />
            <KpiCard
              icon={<Flame className="h-4 w-4 text-rose-600" />}
              label="EFAL Learners Supported"
              value={String(analytics.efalLearnersSupported)}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-4 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Flame className="h-4 w-4 text-rose-600" />
                  Top Recurring CAPS Misconceptions
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Click any misconception to generate a 5-minute chalkboard re-teaching script via Amazon Bedrock.
                </p>

                <div className="mt-4 space-y-3">
                  {analytics.misconceptionHotspots.length === 0 ? (
                    <p className="text-xs text-slate-500">No recurring misconceptions detected yet.</p>
                  ) : (
                    analytics.misconceptionHotspots.map((h) => (
                      <div
                        key={`${h.code}-${h.objectiveTitle}`}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-900">
                              {h.code}
                            </span>
                            <span className="ml-2 text-xs font-bold text-slate-900">{h.label}</span>
                            <div className="mt-1 text-[11px] text-slate-500">
                              {h.subject} · {h.objectiveTitle}
                            </div>
                          </div>
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 ring-1 ring-rose-200">
                            {h.affectedLearners} learner{h.affectedLearners === 1 ? '' : 's'} ({h.occurrences}×)
                          </span>
                        </div>
                        <p className="mt-2 text-xs italic text-slate-600">“{h.sampleEvidence}”</p>
                        <button
                          type="button"
                          disabled={miniLessonBusy}
                          onClick={() => handleGenerateMiniLesson(h)}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-900 disabled:opacity-60"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Generate 5-Min Chalkboard Mini-Lesson
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {(miniLessonBusy || miniLessonText) && (
                  <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                      Amazon Bedrock 5-Minute Intervention Plan · {miniLessonFor}
                    </div>
                    {miniLessonBusy ? (
                      <div className="mt-2 flex items-center gap-2 text-xs text-emerald-800">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Drafting chalkboard counterexample &amp; EFAL Think-Pair-Share...
                      </div>
                    ) : (
                      <div className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-800">
                        {miniLessonText}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            <section className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Priority Learner Intervention Alerts
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Learners needing immediate 1-on-1 check-ins before the next test.
                </p>

                <div className="mt-4 space-y-2.5">
                  {analytics.interventionAlerts.length === 0 ? (
                    <p className="text-xs text-slate-500">No learners currently flagged for urgent intervention.</p>
                  ) : (
                    analytics.interventionAlerts.map((alert, idx) => (
                      <div
                        key={`${alert.learnerId}-${alert.objectiveId}-${idx}`}
                        className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-slate-900">{alert.learnerName}</span>
                            <span className="ml-2 text-[11px] text-slate-500">{alert.homeLanguage}</span>
                          </div>
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-extrabold text-rose-900">
                            {alert.latestScore}%
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-medium text-slate-800">{alert.objectiveTitle}</div>
                        <div className="mt-1 text-[11px] text-amber-950">{alert.reason}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900">CAPS Objective Mastery Heatmap</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Subject &amp; Objective</th>
                    <th className="px-4 py-3">Learners</th>
                    <th className="px-4 py-3">Avg Mastery</th>
                    <th className="px-4 py-3">Mastered / Struggling</th>
                    <th className="px-5 py-3">Top Misconception</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.heatmap.map((row) => (
                    <tr key={row.objectiveId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-slate-900">{row.objectiveTitle}</div>
                        <div className="text-[11px] text-slate-500">
                          {row.subject} · {row.topicTitle}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">{row.learnerCount}</td>
                      <td className="px-4 py-3">
                        {row.learnerCount === 0 ? (
                          <span className="text-slate-400">No data</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  row.avgScore >= 80
                                    ? 'bg-emerald-600'
                                    : row.avgScore >= 55
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500'
                                }`}
                                style={{ width: `${row.avgScore}%` }}
                              />
                            </div>
                            <span className="font-bold text-slate-800">{row.avgScore}%</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-emerald-700">{row.masteredCount} ✓</span>
                        <span className="mx-1.5 text-slate-300">/</span>
                        <span className="font-semibold text-rose-700">{row.strugglingCount} ⚠</span>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{row.topMisconception ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function KpiCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        {icon}
        {label}
      </div>
      <div className="mt-1.5 text-2xl font-extrabold text-slate-900">{value}</div>
    </div>
  )
}
