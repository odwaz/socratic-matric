'use client'

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  RotateCcw,
  Timer,
  XCircle,
} from 'lucide-react'
import { buildShuffledQuiz } from '@/lib/nsc-quiz-bank'
import type { QuizQuestion, QuizSession, SubjectName } from '@/lib/types'
import { MathText } from './MathText'

interface NscQuickQuizProps {
  onQuizCompleted: (session: QuizSession) => void
  onJumpToTopic?: (topicId: string) => void
}

const QUIZ_DURATION_SECONDS = 300 // 5-minute timed NSC self-check

export function NscQuickQuiz({ onQuizCompleted, onJumpToTopic }: NscQuickQuizProps) {
  const [subject, setSubject] = useState<SubjectName | 'Mixed'>('Mixed')
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [secondsLeft, setSecondsLeft] = useState(QUIZ_DURATION_SECONDS)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<QuizSession | null>(null)
  const [error, setError] = useState<string | null>(null)

  const inProgress = questions.length > 0 && !result

  useEffect(() => {
    if (!inProgress) return
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [inProgress])

  function startQuiz(chosenSubject: SubjectName | 'Mixed') {
    setSubject(chosenSubject)
    setQuestions(buildShuffledQuiz(chosenSubject, 6))
    setAnswers({})
    setResult(null)
    setError(null)
    setSecondsLeft(QUIZ_DURATION_SECONDS)
    setStartedAt(Date.now())
  }

  async function handleSubmitQuiz() {
    if (questions.length === 0) return
    setSubmitting(true)
    setError(null)
    try {
      const elapsed = startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 1000)) : 60
      const submissions = questions.map((q) => ({
        questionId: q.id,
        selectedOptionId: answers[q.id] ?? '',
      }))
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          durationSeconds: elapsed,
          submissions,
        }),
      })
      const payload = (await res.json()) as { session?: QuizSession; error?: string }
      if (!res.ok || !payload.session) {
        setError(payload.error || 'Could not save quiz result.')
        return
      }
      setResult(payload.session)
      onQuizCompleted(payload.session)
    } catch {
      setError('Network error while saving quiz session.')
    } finally {
      setSubmitting(false)
    }
  }

  const answeredCount = Object.keys(answers).length
  const mins = Math.floor(secondsLeft / 60)
  const secs = String(secondsLeft % 60).padStart(2, '0')

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
            <Timer className="h-3.5 w-3.5" />
            5-Minute Timed NSC Exam Self-Check
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Test your Grade 12 CAPS reflexes under exam pressure
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Each drill shuffles 6 high-yield NSC Paper 1 &amp; Paper 2 diagnostic items targeting classic Matric
            misconception traps. Every question shows full KaTeX memorandum reasoning after submission, and your score
            is saved to Amplify PostgreSQL 17.
          </p>

          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            {(['Mixed', 'Mathematics', 'Physical Sciences'] as const).map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => startQuiz(subj)}
                className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-left transition hover:border-emerald-700 hover:bg-emerald-50/60"
              >
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Play className="h-4 w-4 text-emerald-700" />
                  {subj === 'Mixed' ? 'Mixed CAPS Drill' : subj}
                </span>
                <span className="mt-1 text-xs text-slate-500">6 shuffled questions · 5 min</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Sticky Quiz Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <div className="text-sm font-bold text-slate-900">
            {subject} Timed NSC Self-Check ({answeredCount}/{questions.length} answered)
          </div>
          <div className="mt-1 h-1.5 w-48 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-700 transition-all"
              style={{ width: `${(answeredCount / questions.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!result && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-bold ${
                secondsLeft <= 60 ? 'bg-rose-100 text-rose-900' : 'bg-slate-100 text-slate-900'
              }`}
            >
              <Clock className="h-4 w-4" />
              {mins}:{secs}
            </div>
          )}
          <button
            type="button"
            onClick={() => setQuestions([])}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Quiz
          </button>
        </div>
      </div>

      {/* Result Summary Banner */}
      {result && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                NSC Self-Check Complete · Saved to Amplify Postgres 17
              </div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-950">
                {result.score}% ({result.correct_count} / {result.total_questions} correct in{' '}
                {result.duration_seconds}s)
              </div>
            </div>
            {result.weak_topics.length > 0 && (
              <div className="rounded-xl bg-amber-100/90 px-3.5 py-2 text-xs font-semibold text-amber-950">
                Focus Socratic review on: {result.weak_topics.join(', ')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Question Cards */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const chosen = answers[q.id]
          const isCorrect = chosen === q.correctOptionId
          return (
            <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-800">
                  Question {idx + 1} · {q.subject}
                </span>
                <span className="font-mono text-[11px] text-slate-400">{q.capsCode}</span>
              </div>

              <div className="mt-2 text-sm font-semibold leading-relaxed text-slate-900">
                <MathText text={q.prompt} />
              </div>

              <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const selected = chosen === opt.id
                  let style = 'border-slate-200 bg-white hover:border-slate-300'
                  if (!result && selected) {
                    style = 'border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700/20'
                  } else if (result) {
                    if (opt.id === q.correctOptionId) {
                      style = 'border-emerald-600 bg-emerald-50 text-emerald-950'
                    } else if (selected && opt.id !== q.correctOptionId) {
                      style = 'border-rose-500 bg-rose-50 text-rose-950'
                    }
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                      className={`rounded-xl border p-3 text-left text-xs font-medium transition ${style}`}
                    >
                      <MathText text={opt.text} />
                    </button>
                  )
                })}
              </div>

              {result && (
                <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-bold ${
                        isCorrect ? 'text-emerald-800' : 'text-rose-800'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      {isCorrect ? 'Correct — NSC Memorandum' : 'Incorrect — NSC Memorandum'}
                    </span>
                    {!isCorrect && onJumpToTopic && (
                      <button
                        type="button"
                        onClick={() => onJumpToTopic(q.topicId)}
                        className="rounded-lg bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900"
                      >
                        Practice in Socratic Studio →
                      </button>
                    )}
                  </div>
                  <p className="text-slate-700">
                    <MathText text={q.memoExplanation} />
                  </p>
                  <div className="flex items-start gap-1.5 text-[11px] text-amber-900">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>
                      <strong>Common Matric Trap:</strong> <MathText text={q.misconceptionTrap} />
                    </span>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {!result && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={submitting || answeredCount === 0}
            onClick={handleSubmitQuiz}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit &amp; Check NSC Memorandum ({answeredCount}/{questions.length})
          </button>
        </div>
      )}
    </div>
  )
}
