'use client'

import { useMemo } from 'react'
import { Award, CheckCircle2, Clock, TrendingUp } from 'lucide-react'
import type { CurriculumObjective, DialogAttempt, QuizSession } from '@/lib/types'
import { MathText } from './MathText'

interface MasteryTrendChartProps {
  attempts: DialogAttempt[]
  objectives: CurriculumObjective[]
  quizSessions: QuizSession[]
  onSelectObjective: (objectiveId: string) => void
}

export function MasteryTrendChart({
  attempts,
  objectives,
  quizSessions,
  onSelectObjective,
}: MasteryTrendChartProps) {
  const objMap = useMemo(() => new Map(objectives.map((o) => [o.id, o])), [objectives])

  const chronological = useMemo(
    () => attempts.slice().sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [attempts]
  )

  const latestFirst = useMemo(() => chronological.slice().reverse(), [chronological])

  const trendDelta = useMemo(() => {
    if (chronological.length < 2) return null
    return chronological[chronological.length - 1].overall_score - chronological[0].overall_score
  }, [chronological])

  // SVG chart coordinates
  const width = 620
  const height = 210
  const padX = 40
  const padY = 22
  const innerW = width - padX * 2
  const innerH = height - padY * 2

  const points = chronological.map((a, idx) => {
    const x =
      chronological.length === 1
        ? padX + innerW / 2
        : padX + (idx / (chronological.length - 1)) * innerW
    const y = padY + innerH - (a.overall_score / 100) * innerH
    return { x, y, attempt: a }
  })

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : ''

  const masteryLineY = padY + innerH - 0.8 * innerH

  return (
    <div className="space-y-6">
      {/* Trend Chart Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-emerald-700" />
              Mastery Progress Trend
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Conceptual score trajectory across your Socratic explanations (80% = CAPS Mastery).
            </p>
          </div>
          {trendDelta !== null && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                trendDelta >= 0
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {trendDelta >= 0 ? `+${trendDelta}%` : `${trendDelta}%`} since first attempt
            </span>
          )}
        </div>

        {chronological.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-xs text-slate-500">
            Submit your first Socratic explanation to start plotting your mastery curve!
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full min-w-[440px]">
              <defs>
                <linearGradient id="masteryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#059669" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 25, 50, 75, 100].map((val) => {
                const y = padY + innerH - (val / 100) * innerH
                return (
                  <g key={val}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={width - padX}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray={val === 0 ? undefined : '3 3'}
                    />
                    <text x={padX - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px]">
                      {val}%
                    </text>
                  </g>
                )
              })}

              {/* 80% Mastery Threshold */}
              <line
                x1={padX}
                y1={masteryLineY}
                x2={width - padX}
                y2={masteryLineY}
                stroke="#059669"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <text
                x={width - padX}
                y={masteryLineY - 5}
                textAnchor="end"
                className="fill-emerald-700 text-[10px] font-semibold"
              >
                80% Mastery Target
              </text>

              {areaPath && <path d={areaPath} fill="url(#masteryGrad)" />}
              {points.length > 1 && (
                <path d={linePath} fill="none" stroke="#065f46" strokeWidth="2.5" strokeLinecap="round" />
              )}

              {points.map((p, idx) => {
                const fill =
                  p.attempt.overall_score >= 80
                    ? '#059669'
                    : p.attempt.overall_score >= 50
                      ? '#d97706'
                      : '#e11d48'
                return (
                  <g key={p.attempt.id}>
                    <circle cx={p.x} cy={p.y} r="5.5" fill={fill} stroke="#ffffff" strokeWidth="2" />
                    <text
                      x={p.x}
                      y={p.y - 10}
                      textAnchor="middle"
                      className="fill-slate-800 text-[10px] font-bold"
                    >
                      {p.attempt.overall_score}%
                    </text>
                    <text
                      x={p.x}
                      y={height - 4}
                      textAnchor="middle"
                      className="fill-slate-400 text-[9px]"
                    >
                      #{idx + 1}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Two-column History: Socratic Attempts + Timed NSC Quizzes */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Clock className="h-4 w-4 text-emerald-700" />
            Socratic Attempt History ({latestFirst.length})
          </h3>
          <div className="mt-4 space-y-3">
            {latestFirst.length === 0 ? (
              <p className="text-xs text-slate-500">No Socratic attempts recorded yet.</p>
            ) : (
              latestFirst.map((a) => {
                const obj = objMap.get(a.objective_id)
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onSelectObjective(a.objective_id)}
                    className="w-full rounded-xl border border-slate-200 p-3.5 text-left transition hover:border-emerald-700/40 hover:bg-emerald-50/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {obj?.title ?? a.objective_id}
                        </div>
                        <div className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                          <MathText text={a.learner_feedback} />
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          a.overall_score >= 80
                            ? 'bg-emerald-100 text-emerald-900'
                            : a.overall_score >= 50
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        {a.overall_score}%
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                      <span>{new Date(a.created_at).toLocaleString()}</span>
                      <span>•</span>
                      <span>Coverage {a.concept_coverage}%</span>
                      {a.detected_misconceptions?.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="font-semibold text-rose-700">
                            {a.detected_misconceptions.length} misconception(s)
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Award className="h-4 w-4 text-amber-600" />
            Timed NSC Quiz History ({quizSessions.length})
          </h3>
          <div className="mt-4 space-y-3">
            {quizSessions.length === 0 ? (
              <p className="text-xs text-slate-500">
                Complete a Timed NSC Quick Quiz to track your exam speed and accuracy here.
              </p>
            ) : (
              quizSessions.map((q) => (
                <div key={q.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{q.subject} NSC Drill</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                        q.score >= 80
                          ? 'bg-emerald-100 text-emerald-900'
                          : q.score >= 50
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-rose-100 text-rose-900'
                      }`}
                    >
                      {q.score}% ({q.correct_count}/{q.total_questions})
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                    <span>Completed in {q.duration_seconds}s</span>
                    <span>•</span>
                    <span>{new Date(q.created_at).toLocaleDateString()}</span>
                  </div>
                  {q.weak_topics?.length > 0 ? (
                    <div className="mt-2 text-[11px] text-amber-900">
                      Review: {q.weak_topics.join(', ')}
                    </div>
                  ) : (
                    <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Clean sweep — zero weak topics!
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
