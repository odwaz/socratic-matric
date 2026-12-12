'use client'

import { useEffect, useState } from 'react'
import { Check, Clock, Loader2, Play, RotateCcw, X } from 'lucide-react'
import { buildShuffledQuiz } from '@/lib/nsc-quiz-bank'
import type { QuizQuestion, QuizSession, SubjectName } from '@/lib/types'
import { MathText } from './MathText'

interface NscQuickQuizProps {
  onQuizCompleted: (session: QuizSession) => void
  onJumpToTopic?: (topicId: string) => void
}

const QUIZ_DURATION_SECONDS = 300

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
        body: JSON.stringify({ subject, durationSeconds: elapsed, submissions }),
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
      <div className="space-y-8">
        <header className="border-b border-[#E4DDD0] pb-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B86B1A]">
            5-Minute Timed Exam Practice
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-medium text-[#11241E]">
            Timed NSC Self-Check Drills
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#55625D]">
            Six shuffled Grade 12 diagnostic questions targeting classic NSC Paper 1 &amp; Paper 2 misconception traps,
            with full memorandum explanations immediately on submission.
          </p>
        </header>

        <div className="grid divide-y divide-[#E4DDD0] border border-[#DDD5C5] bg-[#FDFCF9] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {(['Mixed', 'Mathematics', 'Physical Sciences'] as const).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => startQuiz(subj)}
              className="group p-6 text-left transition hover:bg-[#F3EFE6]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#154D38]">
                  6 Questions · 5 Min
                </span>
                <Play className="h-4 w-4 text-[#154D38] transition group-hover:translate-x-0.5" />
              </div>
              <div className="mt-3 font-editorial text-xl font-medium text-[#11241E]">
                {subj === 'Mixed' ? 'Mixed CAPS Drill' : subj}
              </div>
              <p className="mt-1 text-xs text-[#55625D]">
                Shuffled options &amp; instant NSC memo breakdown.
              </p>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DDD0] pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#55625D]">
            {subject} NSC Self-Check · {answeredCount}/{questions.length} Answered
          </p>
          <div className="mt-2 h-1 w-48 bg-[#E4DDD0]">
            <div
              className="h-full bg-[#154D38] transition-all"
              style={{ width: `${(answeredCount / questions.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          {!result && (
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-sm font-semibold ${
                secondsLeft <= 60 ? 'text-[#9F2B2B]' : 'text-[#11241E]'
              }`}
            >
              <Clock className="h-4 w-4" />
              {mins}:{secs}
            </span>
          )}
          <button
            type="button"
            onClick={() => setQuestions([])}
            className="inline-flex items-center gap-1.5 border border-[#D7CFC0] bg-[#FDFCF9] px-3 py-1.5 text-xs font-semibold text-[#141D1A] hover:bg-[#F3EFE6]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Drill
          </button>
        </div>
      </header>

      {result && (
        <div className="border-l-2 border-[#154D38] bg-[#EEF5F1] px-5 py-4">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#154D38]">
            Drill Complete · Saved
          </div>
          <div className="mt-1 font-editorial text-2xl font-medium text-[#11241E]">
            {result.score}% ({result.correct_count} of {result.total_questions} correct in {result.duration_seconds}s)
          </div>
          {result.weak_topics.length > 0 && (
            <p className="mt-1 text-xs text-[#4C5954]">
              Suggested Socratic review: <strong>{result.weak_topics.join(', ')}</strong>
            </p>
          )}
        </div>
      )}

      <div className="divide-y divide-[#E4DDD0] border border-[#DDD5C5] bg-[#FDFCF9]">
        {questions.map((q, idx) => {
          const chosen = answers[q.id]
          const isCorrect = chosen === q.correctOptionId
          return (
            <div key={q.id} className="p-6">
              <div className="flex items-baseline justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-[#6B7873]">
                <span className="font-semibold text-[#154D38]">
                  Question {idx + 1} · {q.subject}
                </span>
                <span>{q.capsCode}</span>
              </div>

              <div className="mt-2 font-editorial text-lg leading-relaxed text-[#11241E]">
                <MathText text={q.prompt} />
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const selected = chosen === opt.id
                  let style = 'border-[#DDD5C5] bg-white hover:border-[#154D38]/50'
                  if (!result && selected) {
                    style = 'border-[#154D38] bg-[#EEF5F1]'
                  } else if (result) {
                    if (opt.id === q.correctOptionId) {
                      style = 'border-[#154D38] bg-[#EEF5F1] text-[#11241E]'
                    } else if (selected && opt.id !== q.correctOptionId) {
                      style = 'border-[#9F2B2B] bg-[#FAF0EE] text-[#7D2222]'
                    }
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                      className={`border px-3.5 py-3 text-left text-xs font-medium transition ${style}`}
                    >
                      <MathText text={opt.text} />
                    </button>
                  )
                })}
              </div>

              {result && (
                <div className="mt-4 border-l-2 border-[#D7CFC0] bg-[#F6F3EC] px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase ${
                        isCorrect ? 'text-[#154D38]' : 'text-[#9F2B2B]'
                      }`}
                    >
                      {isCorrect ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                      {isCorrect ? 'Correct · NSC Memorandum' : 'Incorrect · NSC Memorandum'}
                    </span>
                    {!isCorrect && onJumpToTopic && (
                      <button
                        type="button"
                        onClick={() => onJumpToTopic(q.topicId)}
                        className="font-semibold text-[#154D38] underline underline-offset-4"
                      >
                        Practice this topic in Study Studio →
                      </button>
                    )}
                  </div>
                  <p className="mt-2 leading-relaxed text-[#24302C]">
                    <MathText text={q.memoExplanation} />
                  </p>
                  <p className="mt-1.5 text-[11px] text-[#7D4B12]">
                    <strong>Common Matric Trap:</strong> <MathText text={q.misconceptionTrap} />
                  </p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {error && (
        <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] px-4 py-2.5 text-xs text-[#7D2222]">{error}</div>
      )}

      {!result && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={submitting || answeredCount === 0}
            onClick={handleSubmitQuiz}
            className="inline-flex items-center gap-2 bg-[#11241E] px-6 py-3 text-xs font-semibold text-[#FDFCF9] hover:bg-[#154D38] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Submit &amp; Check Memorandum ({answeredCount}/{questions.length})
          </button>
        </div>
      )}
    </div>
  )
}
