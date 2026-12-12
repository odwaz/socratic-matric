'use client'

import { useMemo } from 'react'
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
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B86B1A]">
            Mastery Ledger
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-medium text-[#11241E]">
            Progress Trend &amp; Attempt History
          </h1>
        </div>
        {trendDelta !== null && (
          <span
            className={`font-mono text-xs font-semibold ${
              trendDelta >= 0 ? 'text-[#154D38]' : 'text-[#B86B1A]'
            }`}
          >
            {trendDelta >= 0 ? `+${trendDelta}%` : `${trendDelta}%`} since first explanation
          </span>
        )}
      </header>

      <section className="border border-[#E4DDD0] bg-[#FDFCF9] p-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-editorial text-lg font-medium text-[#11241E]">Conceptual Mastery Curve</h2>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#6B7873]">
            Target: 80% Exam-Ready
          </span>
        </div>

        {chronological.length === 0 ? (
          <div className="border border-dashed border-[#DDD5C5] bg-[#F6F3EC] py-10 text-center text-xs text-[#6B7873]">
            Submit your first Socratic explanation to begin tracking your mastery trajectory.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full min-w-[440px]">
              <defs>
                <linearGradient id="editorialMasteryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#154D38" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#154D38" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 25, 50, 75, 100].map((val) => {
                const y = padY + innerH - (val / 100) * innerH
                return (
                  <g key={val}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={width - padX}
                      y2={y}
                      stroke="#E4DDD0"
                      strokeDasharray={val === 0 ? undefined : '3 3'}
                    />
                    <text x={padX - 8} y={y + 4} textAnchor="end" className="fill-[#83908B] font-mono text-[10px]">
                      {val}%
                    </text>
                  </g>
                )
              })}

              <line
                x1={padX}
                y1={masteryLineY}
                x2={width - padX}
                y2={masteryLineY}
                stroke="#154D38"
                strokeWidth="1.25"
                strokeDasharray="5 4"
              />
              <text
                x={width - padX}
                y={masteryLineY - 5}
                textAnchor="end"
                className="fill-[#154D38] font-mono text-[10px]"
              >
                80% Mastery
              </text>

              {areaPath && <path d={areaPath} fill="url(#editorialMasteryGrad)" />}
              {points.length > 1 && (
                <path d={linePath} fill="none" stroke="#11241E" strokeWidth="2" strokeLinecap="round" />
              )}

              {points.map((p, idx) => {
                const fill =
                  p.attempt.overall_score >= 80
                    ? '#154D38'
                    : p.attempt.overall_score >= 50
                      ? '#B86B1A'
                      : '#9F2B2B'
                return (
                  <g key={p.attempt.id}>
                    <circle cx={p.x} cy={p.y} r="5" fill={fill} stroke="#FDFCF9" strokeWidth="2" />
                    <text
                      x={p.x}
                      y={p.y - 10}
                      textAnchor="middle"
                      className="fill-[#11241E] font-mono text-[10px] font-semibold"
                    >
                      {p.attempt.overall_score}%
                    </text>
                    <text
                      x={p.x}
                      y={height - 4}
                      textAnchor="middle"
                      className="fill-[#83908B] font-mono text-[9px]"
                    >
                      #{idx + 1}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-7">
          <h2 className="font-editorial text-xl font-medium text-[#11241E]">
            Socratic Attempt History ({latestFirst.length})
          </h2>
          <div className="divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#FDFCF9]">
            {latestFirst.length === 0 ? (
              <p className="p-5 text-xs text-[#6B7873]">No Socratic attempts yet.</p>
            ) : (
              latestFirst.map((a) => {
                const obj = objMap.get(a.objective_id)
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onSelectObjective(a.objective_id)}
                    className="block w-full p-4 text-left transition hover:bg-[#F9F7F2]"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#11241E]">
                        {obj?.title ?? a.objective_id}
                      </span>
                      <span
                        className={`font-mono text-sm font-semibold ${
                          a.overall_score >= 80
                            ? 'text-[#154D38]'
                            : a.overall_score >= 50
                              ? 'text-[#B86B1A]'
                              : 'text-[#9F2B2B]'
                        }`}
                      >
                        {a.overall_score}%
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#55625D]">
                      <MathText text={a.learner_feedback} />
                    </p>
                    <div className="mt-2 font-mono text-[10px] text-[#83908B]">
                      {new Date(a.created_at).toLocaleString()} · Coverage {a.concept_coverage}%
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </section>

        <section className="space-y-3 lg:col-span-5">
          <h2 className="font-editorial text-xl font-medium text-[#11241E]">
            Timed NSC Drills ({quizSessions.length})
          </h2>
          <div className="divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#FDFCF9]">
            {quizSessions.length === 0 ? (
              <p className="p-5 text-xs text-[#6B7873]">No timed NSC drills completed yet.</p>
            ) : (
              quizSessions.map((q) => (
                <div key={q.id} className="p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[#11241E]">{q.subject} Drill</span>
                    <span
                      className={`font-mono text-sm font-semibold ${
                        q.score >= 80 ? 'text-[#154D38]' : q.score >= 50 ? 'text-[#B86B1A]' : 'text-[#9F2B2B]'
                      }`}
                    >
                      {q.score}% ({q.correct_count}/{q.total_questions})
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[#83908B]">
                    {q.duration_seconds}s · {new Date(q.created_at).toLocaleDateString()}
                  </div>
                  {q.weak_topics?.length > 0 && (
                    <p className="mt-1.5 text-xs text-[#7D4B12]">Review: {q.weak_topics.join(', ')}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
