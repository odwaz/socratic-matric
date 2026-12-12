'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  BookMarked,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Lock,
  Send,
  Sparkles,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { getBackendClient } from '@/lib/amplify-client'
import { LESSON_GUIDES } from '@/lib/lesson-content'
import type {
  CoachMessage,
  CurriculumObjective,
  CurriculumTopic,
  DialogAttempt,
  QuizSession,
  SubjectName,
  UserProfile,
} from '@/lib/types'
import { FormulaSheetDrawer } from './FormulaSheetDrawer'
import { InteractiveDiagram } from './InteractiveDiagram'
import { MasteryTrendChart } from './MasteryTrendChart'
import { MathText } from './MathText'
import { NscQuickQuiz } from './NscQuickQuiz'

interface LearnerWorkspaceProps {
  activeView: 'studio' | 'quiz' | 'progress'
  onChangeView: (view: 'studio' | 'quiz' | 'progress') => void
  profile: UserProfile
  topics: CurriculumTopic[]
  objectives: CurriculumObjective[]
  attempts: DialogAttempt[]
  quizSessions: QuizSession[]
  onAttemptCreated: (attempt: DialogAttempt) => void
  onQuizCompleted: (session: QuizSession) => void
}

const SAMPLE_RESPONSES: Record<string, { label: string; text: string }> = {
  'obj-phys-vpm-top': {
    label: 'Insert sample EFAL answer',
    text: 'At the highest point the ball stops moving so its velocity is 0 m/s, and because it stopped for that second the acceleration is also zero until gravity starts pulling it down again.',
  },
  'obj-math-conv-geom': {
    label: 'Insert sample EFAL answer',
    text: 'Even though there are infinite terms, if the common ratio r is strictly between -1 and 1, each new term gets smaller and closer to zero so the total sum settles near a/(1-r). If r is 1 you keep adding the same number forever so it grows to infinity.',
  },
  'obj-phys-impulse-airbag': {
    label: 'Insert sample EFAL answer',
    text: 'During the crash the driver still goes from moving fast to zero speed, so the change in momentum stays the same. The airbag makes the stopping time longer, and because F_net = delta p / delta t, increasing time makes the net force on the driver smaller.',
  },
}

export function LearnerWorkspace({
  activeView,
  onChangeView,
  profile,
  topics,
  objectives,
  attempts,
  quizSessions,
  onAttemptCreated,
  onQuizCompleted,
}: LearnerWorkspaceProps) {
  const [subjectFilter, setSubjectFilter] = useState<'All' | SubjectName>('All')
  const [unlockAllPreview, setUnlockAllPreview] = useState(false)
  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string>(
    objectives.find((o) => o.id === 'obj-phys-vpm-top')?.id ?? objectives[0]?.id ?? ''
  )
  const [responseText, setResponseText] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [gradingStep, setGradingStep] = useState(0)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [showAuditTrail, setShowAuditTrail] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const [studyStage, setStudyStage] = useState<'lesson' | 'dialog'>('lesson')
  const [showFormulaSheet, setShowFormulaSheet] = useState(false)

  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([])
  const [coachInput, setCoachInput] = useState('')
  const [coachBusy, setCoachBusy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const topicById = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics])

  const filteredTopics = useMemo(
    () => topics.filter((t) => subjectFilter === 'All' || t.subject === subjectFilter),
    [topics, subjectFilter]
  )

  const bestScoreByObjective = useMemo(() => {
    const map = new Map<string, DialogAttempt>()
    for (const a of attempts) {
      const existing = map.get(a.objective_id)
      if (!existing || a.overall_score > existing.overall_score) {
        map.set(a.objective_id, a)
      }
    }
    return map
  }, [attempts])

  const unlockedTopicIds = useMemo(() => {
    const masteredTopics = new Set<string>()
    for (const obj of objectives) {
      const best = bestScoreByObjective.get(obj.id)
      if (best && best.overall_score >= 80) {
        masteredTopics.add(obj.topic_id)
      }
    }
    const unlocked = new Set<string>()
    for (const t of topics) {
      if (unlockAllPreview || !t.prerequisite_topic_id || masteredTopics.has(t.prerequisite_topic_id)) {
        unlocked.add(t.id)
      }
    }
    return unlocked
  }, [topics, objectives, bestScoreByObjective, unlockAllPreview])

  const selectedObjective = useMemo(
    () => objectives.find((o) => o.id === selectedObjectiveId) ?? objectives[0] ?? null,
    [objectives, selectedObjectiveId]
  )

  const selectedTopic = useMemo(
    () => (selectedObjective ? topicById.get(selectedObjective.topic_id) ?? null : null),
    [topicById, selectedObjective]
  )

  const lessonGuide = useMemo(
    () => (selectedObjective ? LESSON_GUIDES[selectedObjective.id] ?? null : null),
    [selectedObjective]
  )

  useEffect(() => {
    setStudyStage(lessonGuide ? 'lesson' : 'dialog')
  }, [selectedObjectiveId, lessonGuide])

  const objectiveAttempts = useMemo(
    () =>
      attempts
        .filter((a) => a.objective_id === selectedObjective?.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [attempts, selectedObjective]
  )

  const latestAttempt = objectiveAttempts[0] ?? null

  useEffect(() => {
    if (!submitting) {
      setGradingStep(0)
      return
    }
    const t1 = setTimeout(() => setGradingStep(1), 900)
    const t2 = setTimeout(() => setGradingStep(2), 2100)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [submitting])

  useEffect(() => {
    if (!latestAttempt) {
      setCoachMessages([])
      return
    }
    let cancelled = false
    const loadCoach = async () => {
      try {
        const backend = getBackendClient()
        const { data } = await backend
          .from('coach_messages')
          .select('*')
          .eq('attempt_id', latestAttempt.id)
          .order('created_at', { ascending: true })
        if (!cancelled) setCoachMessages((data as CoachMessage[] | null) ?? [])
      } catch {
        if (!cancelled) setCoachMessages([])
      }
    }
    void loadCoach()
    return () => {
      cancelled = true
    }
  }, [latestAttempt])

  const masteredCount = useMemo(
    () => Array.from(bestScoreByObjective.values()).filter((a) => a.overall_score >= 80).length,
    [bestScoreByObjective]
  )

  const avgScore = useMemo(() => {
    const vals = Array.from(bestScoreByObjective.values())
    if (vals.length === 0) return 0
    return Math.round(vals.reduce((s, a) => s + a.overall_score, 0) / vals.length)
  }, [bestScoreByObjective])

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setSubmitError(null)
    if (!file) {
      setPhotoFile(null)
      setPhotoPreview(null)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError('Photo must be under 5 MB.')
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  function clearPhoto() {
    setPhotoFile(null)
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function toggleReadAloud(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text.replace(/\$/g, ''))
    utter.rate = 0.94
    utter.onend = () => setSpeaking(false)
    utter.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(utter)
  }

  async function handleEvaluate(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedObjective) return
    setSubmitError(null)
    if (responseText.trim().length < 10) {
      setSubmitError('Write at least one full sentence explaining your reasoning in your own words.')
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('objectiveId', selectedObjective.id)
      formData.append('learnerResponse', responseText.trim())
      if (photoFile) {
        formData.append('handwritingPhoto', photoFile)
      }

      const res = await fetch('/api/evaluate', { method: 'POST', body: formData })
      const payload = (await res.json()) as { attempt?: DialogAttempt; error?: string }
      if (!res.ok || !payload.attempt) {
        setSubmitError(payload.error || 'Could not grade response. Please try again.')
        return
      }
      onAttemptCreated(payload.attempt)
      setResponseText('')
      clearPhoto()
      setShowAuditTrail(true)
    } catch {
      setSubmitError('Network error while grading your response.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAskCoach(e: React.FormEvent) {
    e.preventDefault()
    if (!latestAttempt || coachInput.trim().length < 3) return
    setCoachBusy(true)
    try {
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attemptId: latestAttempt.id,
          question: coachInput.trim(),
        }),
      })
      const payload = (await res.json()) as { messages?: CoachMessage[]; error?: string }
      if (res.ok && payload.messages) {
        setCoachMessages((prev) => [...prev, ...payload.messages!])
        setCoachInput('')
      }
    } finally {
      setCoachBusy(false)
    }
  }

  if (activeView === 'quiz') {
    return (
      <NscQuickQuiz
        onQuizCompleted={onQuizCompleted}
        onJumpToTopic={(topicId) => {
          setUnlockAllPreview(true)
          const firstObj = objectives.find((o) => o.topic_id === topicId)
          if (firstObj) setSelectedObjectiveId(firstObj.id)
          onChangeView('studio')
        }}
      />
    )
  }

  if (activeView === 'progress') {
    return (
      <MasteryTrendChart
        attempts={attempts}
        objectives={objectives}
        quizSessions={quizSessions}
        onSelectObjective={(objectiveId) => {
          setUnlockAllPreview(true)
          setSelectedObjectiveId(objectiveId)
          onChangeView('studio')
        }}
      />
    )
  }

  const sampleForObjective = selectedObjective ? SAMPLE_RESPONSES[selectedObjective.id] : undefined

  return (
    <div className="space-y-8">
      {/* Calm Page Masthead + Inline Metrics */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B86B1A]">
            Grade 12 CAPS · {profile.home_language}
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-medium text-[#11241E]">
            Socratic Study Studio
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-6 font-mono text-xs">
          <div>
            <span className="text-[#6B7873]">Mastered </span>
            <strong className="text-[#154D38]">
              {masteredCount}/{objectives.length}
            </strong>
          </div>
          <div>
            <span className="text-[#6B7873]">Avg </span>
            <strong className="text-[#11241E]">{avgScore > 0 ? `${avgScore}%` : '—'}</strong>
          </div>
          <div>
            <span className="text-[#6B7873]">Drills </span>
            <strong className="text-[#11241E]">{quizSessions.length}</strong>
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Clean Curriculum Index */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-3 text-xs font-semibold">
              {(['All', 'Mathematics', 'Physical Sciences'] as const).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`pb-1 transition ${
                    subjectFilter === subj
                      ? 'border-b-2 border-[#154D38] text-[#11241E]'
                      : 'text-[#6B7873] hover:text-[#11241E]'
                  }`}
                >
                  {subj === 'Physical Sciences' ? 'Physics/Chem' : subj}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setUnlockAllPreview((v) => !v)}
              className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#55625D] hover:text-[#11241E]"
            >
              {unlockAllPreview ? (
                <>
                  <Unlock className="h-3 w-3 text-[#154D38]" /> All Open
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3 text-[#B86B1A]" /> Gated
                </>
              )}
            </button>
          </div>

          <div className="max-h-[74vh] space-y-5 overflow-y-auto pr-1">
            {filteredTopics.map((topic) => {
              const topicObjectives = objectives
                .filter((o) => o.topic_id === topic.id)
                .sort((a, b) => a.sort_order - b.sort_order)
              const isUnlocked = unlockedTopicIds.has(topic.id)
              const prereqTopic = topic.prerequisite_topic_id
                ? topicById.get(topic.prerequisite_topic_id)
                : null

              return (
                <div key={topic.id}>
                  <div className="mb-1.5 flex items-baseline justify-between border-b border-[#E4DDD0] pb-1">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#55625D]">
                      {!isUnlocked && <Lock className="h-3 w-3 text-[#B86B1A]" />}
                      {topic.title}
                    </span>
                    <span className="font-mono text-[10px] text-[#9AA6A1]">{topic.caps_code}</span>
                  </div>

                  {!isUnlocked && prereqTopic && (
                    <div className="mb-1.5 bg-[#FAF5EA] px-2.5 py-1.5 text-[11px] text-[#7D4B12]">
                      Master 1 objective in <strong>{prereqTopic.title}</strong> to unlock, or{' '}
                      <button
                        type="button"
                        onClick={() => setUnlockAllPreview(true)}
                        className="font-semibold underline"
                      >
                        open all
                      </button>
                      .
                    </div>
                  )}

                  <div className="divide-y divide-[#ECE6DA] border border-[#E4DDD0] bg-[#FDFCF9]">
                    {topicObjectives.map((obj) => {
                      const best = bestScoreByObjective.get(obj.id)
                      const isSelected = selectedObjective?.id === obj.id
                      return (
                        <button
                          key={obj.id}
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => {
                            setSelectedObjectiveId(obj.id)
                            setSubmitError(null)
                          }}
                          className={`block w-full px-3.5 py-3 text-left transition ${
                            !isUnlocked
                              ? 'cursor-not-allowed opacity-50'
                              : isSelected
                                ? 'border-l-2 border-l-[#154D38] bg-[#F1F6F3]'
                                : 'hover:bg-[#F9F7F2]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold leading-snug text-[#11241E]">
                              {obj.title}
                            </span>
                            <ScoreTag score={best?.overall_score ?? null} locked={!isUnlocked} />
                          </div>
                          <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-[#83908B]">
                            <span className="capitalize">{obj.bloom_level}</span>
                            {obj.authored_by && <span className="text-[#154D38]">· Custom</span>}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </aside>

        {/* Right Column: Editorial Paper Study Sheet */}
        <section className="space-y-6 lg:col-span-8">
          {selectedObjective && (
            <>
              <article className="border border-[#DDD5C5] bg-[#FDFCF9] p-6 sm:p-8">
                {/* Metadata Line */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE6DA] pb-3">
                  <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                    <span className="font-semibold text-[#154D38]">{selectedTopic?.subject}</span>
                    <span>·</span>
                    <span>{selectedTopic?.caps_code}</span>
                    <span>·</span>
                    <span>Bloom: {selectedObjective.bloom_level}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setShowFormulaSheet(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#154D38] hover:underline"
                    >
                      <BookMarked className="h-3.5 w-3.5" />
                      Formula sheet
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleReadAloud(selectedObjective.socratic_prompt)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C5954] hover:text-[#11241E]"
                    >
                      {speaking ? (
                        <VolumeX className="h-3.5 w-3.5 text-[#9F2B2B]" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-[#154D38]" />
                      )}
                      {speaking ? 'Stop reading' : 'Read aloud'}
                    </button>
                  </div>
                </div>

                <h2 className="mt-4 font-editorial text-2xl font-medium text-[#11241E]">
                  {selectedObjective.title}
                </h2>

                {/* Two-step Lesson -> Socratic Dialog Switch */}
                {lessonGuide && (
                  <div className="mt-4 flex gap-6 border-b border-[#E4DDD0] text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setStudyStage('lesson')}
                      className={`pb-2.5 transition ${
                        studyStage === 'lesson'
                          ? 'border-b-2 border-[#154D38] text-[#11241E]'
                          : 'text-[#6B7873] hover:text-[#11241E]'
                      }`}
                    >
                      1. Lesson, Diagram &amp; Worked Example
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudyStage('dialog')}
                      className={`pb-2.5 transition ${
                        studyStage === 'dialog'
                          ? 'border-b-2 border-[#154D38] text-[#11241E]'
                          : 'text-[#6B7873] hover:text-[#11241E]'
                      }`}
                    >
                      2. Socratic Dialog &amp; Mastery Check
                      {objectiveAttempts.length > 0 && (
                        <span className="ml-1.5 font-mono text-[10px] text-[#154D38]">
                          ({objectiveAttempts.length})
                        </span>
                      )}
                    </button>
                  </div>
                )}

                {lessonGuide && studyStage === 'lesson' ? (
                  <div className="mt-6 space-y-6">
                    {/* EFAL-Friendly Core Intuition */}
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#B86B1A]">
                        Core Intuition (Plain Language)
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#24302C]">
                        <MathText text={lessonGuide.efalIntuition} />
                      </p>
                    </div>

                    {/* Interactive Visual Lab */}
                    <InteractiveDiagram kind={lessonGuide.diagramKind} caption={lessonGuide.diagramCaption} />

                    {/* Key NSC Formulas */}
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#55625D]">
                        Key NSC Formulas
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2.5">
                        {lessonGuide.keyFormulas.map((formula, idx) => (
                          <div
                            key={idx}
                            className="border border-[#E4DDD0] bg-[#F6F3EC] px-3.5 py-2 text-sm text-[#11241E]"
                          >
                            <MathText text={formula} />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Worked Example */}
                    <div className="border border-[#E4DDD0] bg-white p-5">
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#154D38]">
                        {lessonGuide.workedExampleTitle}
                      </div>
                      <p className="mt-1.5 font-editorial text-base text-[#11241E]">
                        <MathText text={lessonGuide.workedExampleProblem} />
                      </p>
                      <ol className="mt-4 space-y-3 border-t border-[#ECE6DA] pt-4">
                        {lessonGuide.workedSteps.map((ws, idx) => (
                          <li key={idx} className="grid grid-cols-12 gap-3 text-xs">
                            <span className="col-span-1 font-mono font-semibold text-[#B86B1A]">
                              0{idx + 1}
                            </span>
                            <div className="col-span-11 space-y-1">
                              <div className="font-semibold text-[#11241E]">
                                <MathText text={ws.step} />
                              </div>
                              <div className="bg-[#F6F3EC] px-3 py-1.5 text-sm text-[#11241E]">
                                <MathText text={ws.math} />
                              </div>
                              <p className="text-[#55625D]">
                                <MathText text={ws.why} />
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Exam Tip */}
                    <div className="border-l-2 border-[#B86B1A] bg-[#FAF5EA] px-4 py-3 text-xs text-[#59360C]">
                      <strong className="font-mono text-[10px] uppercase tracking-wider text-[#8C5011]">
                        NSC Exam Tip:{' '}
                      </strong>
                      <MathText text={lessonGuide.examTip} />
                    </div>

                    <div className="flex justify-end border-t border-[#E4DDD0] pt-5">
                      <button
                        type="button"
                        onClick={() => setStudyStage('dialog')}
                        className="inline-flex items-center gap-2 bg-[#11241E] px-5 py-3 text-xs font-semibold text-[#FDFCF9] transition hover:bg-[#154D38]"
                      >
                        Ready? Explain in Your Own Words
                        <ArrowRight className="h-4 w-4 text-[#E5C185]" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Socratic Prompt Blockquote */}
                    <blockquote className="mt-4 border-l-2 border-[#154D38] bg-[#F6F3EC] px-5 py-4 font-editorial text-lg leading-relaxed text-[#141D1A]">
                      <MathText text={selectedObjective.socratic_prompt} />
                    </blockquote>

                    {/* Learner Response Composer */}
                    <form onSubmit={handleEvaluate} className="mt-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#55625D]">
                          Your explanation (own words — grammar is never penalised)
                        </label>
                        {sampleForObjective && (
                          <button
                            type="button"
                            onClick={() => setResponseText(sampleForObjective.text)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#B86B1A] underline decoration-[#B86B1A]/40 underline-offset-4 hover:decoration-[#B86B1A]"
                          >
                            <Sparkles className="h-3 w-3" />
                            {sampleForObjective.label}
                          </button>
                        )}
                      </div>

                      <textarea
                        rows={4}
                        value={responseText}
                        onChange={(e) => setResponseText(e.target.value)}
                        placeholder="Explain the reasoning step by step..."
                        className="w-full border border-[#D7CFC0] bg-white p-4 text-sm leading-relaxed text-[#141D1A] outline-none focus:border-[#154D38]"
                      />

                      {photoPreview && (
                        <div className="inline-flex items-center gap-3 border border-[#E4DDD0] bg-[#F6F3EC] p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photoPreview} alt="Handwritten working" className="h-12 w-12 object-cover" />
                          <div className="pr-2 text-xs">
                            <div className="font-semibold text-[#11241E]">{photoFile?.name}</div>
                            <div className="text-[11px] text-[#55625D]">Attached for vision grading</div>
                          </div>
                          <button
                            type="button"
                            onClick={clearPhoto}
                            className="p-1 text-[#55625D] hover:text-[#11241E]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}

                      {submitError && (
                        <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] px-4 py-2.5 text-xs text-[#7D2222]">
                          {submitError}
                        </div>
                      )}

                      {submitting && (
                        <div className="border border-[#D7CFC0] bg-[#F6F3EC] p-4">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#11241E]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#154D38]" />
                            Evaluating across three rotating Bedrock assessors...
                          </div>
                          <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                            {['1 · Marker', '2 · EFAL Reviewer', '3 · Finaliser'].map((label, idx) => (
                              <div
                                key={label}
                                className={`border px-3 py-1.5 font-mono text-[11px] ${
                                  gradingStep >= idx
                                    ? 'border-[#154D38] bg-[#154D38] text-[#FDFCF9]'
                                    : 'border-[#E4DDD0] bg-white text-[#83908B]'
                                }`}
                              >
                                {label}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Clean Action Bar with Subtle Optional Photo Trigger */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            capture="environment"
                            onChange={handlePhotoChange}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55625D] hover:text-[#11241E]"
                          >
                            <Camera className="h-4 w-4 text-[#154D38]" />
                            {photoFile ? 'Change working photo' : 'Attach handwritten working (optional)'}
                          </button>
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex items-center gap-2 bg-[#11241E] px-5 py-2.5 text-xs font-semibold text-[#FDFCF9] transition hover:bg-[#154D38] disabled:opacity-60"
                        >
                          {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                          {submitting ? 'Evaluating...' : 'Submit Explanation'}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </article>

              {/* Assessment Result Sheet (shown on Socratic Dialog stage) */}
              {latestAttempt && studyStage === 'dialog' && (
                <article className="border border-[#DDD5C5] bg-[#FDFCF9] p-6 sm:p-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E4DDD0] pb-4">
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`font-mono text-3xl font-semibold ${
                          latestAttempt.overall_score >= 80
                            ? 'text-[#154D38]'
                            : latestAttempt.overall_score >= 50
                              ? 'text-[#B86B1A]'
                              : 'text-[#9F2B2B]'
                        }`}
                      >
                        {latestAttempt.overall_score}%
                      </span>
                      <div>
                        <h3 className="font-editorial text-xl font-medium text-[#11241E]">
                          {latestAttempt.mastery_status === 'mastered'
                            ? 'Objective Mastered'
                            : latestAttempt.mastery_status === 'developing'
                              ? 'Developing Understanding'
                              : 'Targeted Support Needed'}
                        </h3>
                        <p className="font-mono text-[11px] text-[#6B7873]">
                          Attempt #{objectiveAttempts.length} · Coverage {latestAttempt.concept_coverage}% · Depth{' '}
                          {latestAttempt.reasoning_depth}%
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#154D38]">
                      {latestAttempt.panel_audit?.agreement === 'unanimous'
                        ? '3-Model Unanimous'
                        : 'Adjusted on Review'}
                    </span>
                  </div>

                  {/* Feedback & Socratic Follow-up */}
                  <div className="mt-5 space-y-4">
                    <p className="text-sm leading-relaxed text-[#24302C]">
                      <MathText text={latestAttempt.learner_feedback} />
                    </p>

                    {latestAttempt.efal_fairness_note && (
                      <p className="text-xs text-[#55625D]">
                        <strong className="font-mono text-[10px] uppercase tracking-wider text-[#154D38]">
                          EFAL Fairness Note:{' '}
                        </strong>
                        <MathText text={latestAttempt.efal_fairness_note} />
                      </p>
                    )}

                    <div className="border-l-2 border-[#B86B1A] bg-[#FAF5EA] px-4 py-3">
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#8C5011]">
                        Think Deeper · Socratic Follow-up
                      </div>
                      <p className="mt-1 font-editorial text-base text-[#141D1A]">
                        <MathText text={latestAttempt.socratic_followup} />
                      </p>
                    </div>
                  </div>

                  {/* Detected Misconceptions */}
                  {latestAttempt.detected_misconceptions?.length > 0 && (
                    <div className="mt-5 border-l-2 border-[#9F2B2B] bg-[#FAF0EE] px-4 py-3">
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9F2B2B]">
                        Detected CAPS Misconceptions
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#4A1C1C]">
                        {latestAttempt.detected_misconceptions.map((m, i) => (
                          <li key={`${m.code}-${i}`}>
                            <span className="font-mono font-semibold">[{m.code}]</span>{' '}
                            <strong>{m.label}:</strong> {m.evidence}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Concepts Demonstrated vs Missing */}
                  <div className="mt-5 grid gap-6 border-t border-[#ECE6DA] pt-5 sm:grid-cols-2">
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#154D38]">
                        Demonstrated Concepts
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#24302C]">
                        {(latestAttempt.demonstrated_concepts ?? []).length === 0 ? (
                          <li className="text-[#83908B]">None clearly shown yet.</li>
                        ) : (
                          latestAttempt.demonstrated_concepts.map((c, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#154D38]" />
                              <MathText text={c} />
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B86B1A]">
                        Still Missing for Full Credit
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#24302C]">
                        {(latestAttempt.missing_concepts ?? []).length === 0 ? (
                          <li className="font-medium text-[#154D38]">All core CAPS concepts covered.</li>
                        ) : (
                          latestAttempt.missing_concepts.map((c, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1 w-1 shrink-0 bg-[#B86B1A]" />
                              <MathText text={c} />
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  </div>

                  {/* 3-Model Audit Trail Accordion */}
                  {latestAttempt.panel_audit?.stages?.length > 0 && (
                    <div className="mt-6 border-t border-[#E4DDD0] pt-4">
                      <button
                        type="button"
                        onClick={() => setShowAuditTrail((v) => !v)}
                        className="flex w-full items-center justify-between text-left"
                      >
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#55625D]">
                          3-Model Bedrock Audit Trail · seed:{latestAttempt.panel_audit.rotationSeed} · ~$
                          {latestAttempt.panel_audit.estimatedCostUsd?.toFixed(4) ?? '0.0030'}
                        </span>
                        {showAuditTrail ? (
                          <ChevronUp className="h-4 w-4 text-[#6B7873]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#6B7873]" />
                        )}
                      </button>

                      {showAuditTrail && (
                        <div className="mt-3 grid divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#F6F3EC]/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                          {latestAttempt.panel_audit.stages.map((st, idx) => (
                            <div key={idx} className="p-3.5">
                              <div className="flex items-baseline justify-between font-mono text-[10px] uppercase tracking-wider">
                                <span className="font-semibold text-[#154D38]">
                                  {idx + 1}. {st.role}
                                </span>
                                <span className="text-xs font-semibold text-[#11241E]">{st.score}%</span>
                              </div>
                              <div className="mt-1 text-xs font-semibold text-[#11241E]">{st.modelLabel}</div>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#55625D]">{st.rationale}</p>
                              <div className="mt-2 font-mono text-[10px] text-[#83908B]">
                                {st.verdict.replace('_', ' ')} · {st.latencyMs}ms
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Socratic Study Coach Inline Thread */}
                  <div className="mt-6 border-t border-[#E4DDD0] pt-5">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#55625D]">
                      Socratic Study Coach — Ask a follow-up question for a hint
                    </div>

                    {coachMessages.length > 0 && (
                      <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                        {coachMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`px-3.5 py-2 text-xs leading-relaxed ${
                              msg.sender === 'learner'
                                ? 'ml-6 border-l-2 border-[#D7CFC0] bg-[#F6F3EC] text-[#141D1A]'
                                : 'mr-6 border-l-2 border-[#154D38] bg-[#EEF5F1] text-[#11241E]'
                            }`}
                          >
                            <span className="font-mono text-[10px] font-semibold uppercase">
                              {msg.sender === 'learner' ? 'You: ' : 'Coach: '}
                            </span>
                            <MathText text={msg.message} />
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleAskCoach} className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={coachInput}
                        onChange={(e) => setCoachInput(e.target.value)}
                        placeholder="e.g. Why isn't acceleration zero when velocity reaches zero?"
                        className="flex-1 border border-[#D7CFC0] bg-white px-3 py-2 text-xs outline-none focus:border-[#154D38]"
                      />
                      <button
                        type="submit"
                        disabled={coachBusy || coachInput.trim().length < 3}
                        className="inline-flex items-center gap-1.5 bg-[#11241E] px-4 py-2 text-xs font-semibold text-[#FDFCF9] hover:bg-[#154D38] disabled:opacity-50"
                      >
                        {coachBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Ask'}
                      </button>
                    </form>
                  </div>
                </article>
              )}
            </>
          )}
        </section>
      </div>

      <FormulaSheetDrawer open={showFormulaSheet} onClose={() => setShowFormulaSheet(false)} />
    </div>
  )
}

function ScoreTag({ score, locked }: { score: number | null; locked?: boolean }) {
  if (locked) {
    return <span className="font-mono text-[10px] uppercase text-[#9AA6A1]">Locked</span>
  }
  if (score === null) {
    return <span className="font-mono text-[10px] text-[#9AA6A1]">—</span>
  }
  const color = score >= 80 ? 'text-[#154D38]' : score >= 50 ? 'text-[#B86B1A]' : 'text-[#9F2B2B]'
  return <span className={`font-mono text-xs font-semibold ${color}`}>{score}%</span>
}
