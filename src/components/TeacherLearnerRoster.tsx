'use client'

import { useEffect, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import type { DialogAttempt, QuizSession, UserProfile } from '@/lib/types'
import { MathText } from './MathText'

interface RosterAttempt extends DialogAttempt {
  objectiveTitle: string
}

interface RosterEntry {
  profile: UserProfile
  stats: {
    attemptCount: number
    quizCount: number
    masteredCount: number
    avgMastery: number
    misconceptionCount: number
  }
  attempts: RosterAttempt[]
  quizzes: QuizSession[]
}

export function TeacherLearnerRoster() {
  const [roster, setRoster] = useState<RosterEntry[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function loadRoster() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/teacher/learners')
      const payload = (await res.json()) as { roster?: RosterEntry[]; error?: string }
      if (!res.ok || !payload.roster) {
        setError(payload.error || 'Could not load class roster.')
        return
      }
      setRoster(payload.roster)
      setSelectedId((prev) => prev ?? payload.roster![0]?.profile.id ?? null)
    } catch {
      setError('Unable to reach learner roster service.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRoster()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center border border-[#E4DDD0] bg-[#FDFCF9] py-20 text-sm text-[#55625D]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#154D38]" />
        Loading Grade 12 Learner Roster...
      </div>
    )
  }

  if (error) {
    return (
      <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] p-5 text-sm text-[#7D2222]">{error}</div>
    )
  }

  const selected = roster.find((r) => r.profile.id === selectedId) ?? roster[0] ?? null

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B86B1A]">
            Grade 12 Evidence Book
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-medium text-[#11241E]">
            Learner Roster &amp; Written Evidence
          </h1>
          <p className="mt-1 text-sm text-[#55625D]">
            Inspect each learner&apos;s actual written explanations, flagged CAPS misconceptions, and timed NSC drill
            scores.
          </p>
        </div>
        <button
          type="button"
          onClick={loadRoster}
          className="inline-flex items-center gap-1.5 border border-[#D7CFC0] bg-[#FDFCF9] px-3.5 py-2 text-xs font-semibold text-[#141D1A] hover:bg-[#F3EFE6]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </header>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Class Roster */}
        <aside className="space-y-2 lg:col-span-4">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#6B7873]">
            Learners ({roster.length})
          </div>
          <div className="divide-y divide-[#ECE6DA] border border-[#E4DDD0] bg-[#FDFCF9]">
            {roster.map((entry) => {
              const isSelected = selected?.profile.id === entry.profile.id
              return (
                <button
                  key={entry.profile.id}
                  type="button"
                  onClick={() => setSelectedId(entry.profile.id)}
                  className={`block w-full px-4 py-3.5 text-left transition ${
                    isSelected
                      ? 'border-l-2 border-l-[#154D38] bg-[#F1F6F3]'
                      : 'hover:bg-[#F9F7F2]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[#11241E]">
                      {entry.profile.display_name}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold ${
                        entry.stats.avgMastery >= 80
                          ? 'text-[#154D38]'
                          : entry.stats.avgMastery >= 50
                            ? 'text-[#B86B1A]'
                            : 'text-[#9F2B2B]'
                      }`}
                    >
                      {entry.stats.attemptCount > 0 ? `${entry.stats.avgMastery}%` : '—'}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#6B7873]">{entry.profile.home_language}</div>
                  <div className="mt-1.5 flex items-center gap-3 font-mono text-[10px] text-[#83908B]">
                    <span>{entry.stats.attemptCount} dialogs</span>
                    <span>·</span>
                    <span>{entry.stats.quizCount} drills</span>
                    {entry.stats.misconceptionCount > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-[#9F2B2B]">{entry.stats.misconceptionCount} traps</span>
                      </>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Right: Selected Learner Dossier */}
        <section className="space-y-6 lg:col-span-8">
          {selected && (
            <>
              <div className="border border-[#DDD5C5] bg-[#FDFCF9] p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E4DDD0] pb-4">
                  <div>
                    <h2 className="font-editorial text-2xl font-medium text-[#11241E]">
                      {selected.profile.display_name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#55625D]">
                      {selected.profile.school_name} · Grade {selected.profile.grade} · {selected.profile.home_language}
                    </p>
                  </div>
                  <div className="flex gap-5 font-mono text-xs">
                    <div>
                      <span className="text-[#6B7873]">Avg </span>
                      <strong className="text-[#11241E]">
                        {selected.stats.attemptCount > 0 ? `${selected.stats.avgMastery}%` : '—'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#6B7873]">Mastered </span>
                      <strong className="text-[#154D38]">{selected.stats.masteredCount}</strong>
                    </div>
                  </div>
                </div>

                {/* Written Socratic Evidence */}
                <div className="mt-5 space-y-4">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#55625D]">
                    Written Socratic Submissions ({selected.attempts.length})
                  </div>

                  {selected.attempts.length === 0 ? (
                    <p className="text-xs text-[#6B7873]">No Socratic explanations submitted yet.</p>
                  ) : (
                    <div className="divide-y divide-[#ECE6DA] border border-[#E4DDD0]">
                      {selected.attempts.map((a) => (
                        <article key={a.id} className="p-4">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-sm font-semibold text-[#11241E]">{a.objectiveTitle}</span>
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

                          <blockquote className="mt-2 border-l-2 border-[#D7CFC0] bg-[#F6F3EC] px-3.5 py-2.5 text-xs leading-relaxed text-[#24302C]">
                            “{a.learner_response}”
                          </blockquote>

                          {a.detected_misconceptions?.length > 0 && (
                            <div className="mt-2.5 space-y-1 text-xs text-[#9F2B2B]">
                              {a.detected_misconceptions.map((m, i) => (
                                <div key={`${m.code}-${i}`}>
                                  <span className="font-mono font-semibold">[{m.code}]</span> {m.label}
                                </div>
                              ))}
                            </div>
                          )}

                          <p className="mt-2 text-xs text-[#55625D]">
                            <strong className="text-[#154D38]">Feedback given: </strong>
                            <MathText text={a.learner_feedback} />
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* Timed NSC Drills for this Learner */}
                <div className="mt-6 space-y-3 border-t border-[#E4DDD0] pt-5">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#55625D]">
                    Timed NSC Self-Check Drills ({selected.quizzes.length})
                  </div>
                  {selected.quizzes.length === 0 ? (
                    <p className="text-xs text-[#6B7873]">No timed NSC drills completed yet.</p>
                  ) : (
                    <div className="divide-y divide-[#ECE6DA] border border-[#E4DDD0]">
                      {selected.quizzes.map((q) => (
                        <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                          <div>
                            <span className="font-semibold text-[#11241E]">{q.subject} Drill</span>
                            <span className="ml-2 font-mono text-[11px] text-[#83908B]">
                              {q.duration_seconds}s · {new Date(q.created_at).toLocaleDateString()}
                            </span>
                            {q.weak_topics?.length > 0 && (
                              <div className="mt-0.5 text-[11px] text-[#7D4B12]">
                                Weak areas: {q.weak_topics.join(', ')}
                              </div>
                            )}
                          </div>
                          <span className="font-mono font-semibold text-[#11241E]">
                            {q.score}% ({q.correct_count}/{q.total_questions})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
