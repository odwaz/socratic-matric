'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  HelpCircle,
  Layers,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { getBackendClient } from '@/lib/amplify-client'
import type {
  CoachMessage,
  CurriculumObjective,
  CurriculumTopic,
  DialogAttempt,
  SubjectName,
  UserProfile,
} from '@/lib/types'

interface LearnerWorkspaceProps {
  profile: UserProfile
  topics: CurriculumTopic[]
  objectives: CurriculumObjective[]
  attempts: DialogAttempt[]
  onAttemptCreated: (attempt: DialogAttempt) => void
}

const SAMPLE_RESPONSES: Record<string, { label: string; text: string }> = {
  'obj-phys-vpm-top': {
    label: 'Try EFAL Sample (Contains Common Misconception)',
    text: 'At the highest point the ball stops moving so its velocity is 0 m/s, and because it stopped for that second the acceleration is also zero until gravity starts pulling it down again.',
  },
  'obj-math-conv-geom': {
    label: 'Try EFAL Sample (Strong Conceptual Answer)',
    text: 'Even though there are infinite terms, if the common ratio r is strictly between -1 and 1, each new term gets smaller and closer to zero so the total sum settles near a/(1-r). If r is 1 you keep adding the same number forever so it grows to infinity.',
  },
  'obj-phys-impulse-airbag': {
    label: 'Try EFAL Sample (Airbag Physics)',
    text: 'During the crash the driver still goes from moving fast to zero speed, so the change in momentum stays the same. The airbag makes the stopping time longer, and because F_net = delta p / delta t, increasing time makes the net force on the driver smaller.',
  },
}

export function LearnerWorkspace({
  profile,
  topics,
  objectives,
  attempts,
  onAttemptCreated,
}: LearnerWorkspaceProps) {
  const [subjectFilter, setSubjectFilter] = useState<'All' | SubjectName>('All')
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

  // Socratic Study Coach state
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([])
  const [coachInput, setCoachInput] = useState('')
  const [coachBusy, setCoachBusy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const filteredTopics = useMemo(
    () => topics.filter((t) => subjectFilter === 'All' || t.subject === subjectFilter),
    [topics, subjectFilter]
  )

  const selectedObjective = useMemo(
    () => objectives.find((o) => o.id === selectedObjectiveId) ?? objectives[0] ?? null,
    [objectives, selectedObjectiveId]
  )

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === selectedObjective?.topic_id) ?? null,
    [topics, selectedObjective]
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

  const objectiveAttempts = useMemo(
    () =>
      attempts
        .filter((a) => a.objective_id === selectedObjective?.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [attempts, selectedObjective]
  )

  const latestAttempt = objectiveAttempts[0] ?? null

  // Animate 3-model consensus steps while waiting for Bedrock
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

  // Load Socratic Coach messages for the latest attempt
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
    const url = URL.createObjectURL(file)
    setPhotoPreview(url)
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
    const utter = new SpeechSynthesisUtterance(text)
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
      setSubmitError('Write at least one full sentence explaining your thinking in your own words.')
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

      const res = await fetch('/api/evaluate', {
        method: 'POST',
        body: formData,
      })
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
      setSubmitError('Network error while contacting the Amazon Bedrock grading panel.')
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

  const sampleForObjective = selectedObjective ? SAMPLE_RESPONSES[selectedObjective.id] : undefined

  return (
    <div className="space-y-6">
      {/* Top Mastery Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-4">
        <MetricCard
          label="CAPS Objectives Mastered"
          value={`${masteredCount} / ${objectives.length}`}
          sub="80%+ conceptual mastery"
          accent="emerald"
        />
        <MetricCard
          label="Average Mastery Score"
          value={avgScore > 0 ? `${avgScore}%` : '—'}
          sub="Across attempted objectives"
          accent="amber"
        />
        <MetricCard
          label="Socratic Submissions"
          value={String(attempts.length)}
          sub="Audited by 3-model Bedrock panel"
          accent="slate"
        />
        <MetricCard
          label="EFAL Profile"
          value={profile.home_language.split(' ')[0]}
          sub="Conceptual meaning > grammar"
          accent="emerald"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sidebar: CAPS Mastery Roadmap */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <BookOpen className="h-4 w-4 text-emerald-700" />
                Grade 12 CAPS Roadmap
              </h2>
            </div>

            {/* Subject Filter Pills */}
            <div className="mt-3 flex gap-1.5">
              {(['All', 'Mathematics', 'Physical Sciences'] as const).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    subjectFilter === subj
                      ? 'bg-emerald-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {subj === 'Physical Sciences' ? 'Physics/Chem' : subj}
                </button>
              ))}
            </div>

            <div className="mt-4 max-h-[68vh] space-y-4 overflow-y-auto pr-1">
              {filteredTopics.map((topic) => {
                const topicObjectives = objectives
                  .filter((o) => o.topic_id === topic.id)
                  .sort((a, b) => a.sort_order - b.sort_order)

                return (
                  <div key={topic.id} className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        {topic.subject === 'Mathematics' ? 'Maths' : 'Phys Sci'} · {topic.title}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">{topic.caps_code}</span>
                    </div>

                    {topicObjectives.map((obj) => {
                      const best = bestScoreByObjective.get(obj.id)
                      const isSelected = selectedObjective?.id === obj.id
                      return (
                        <button
                          key={obj.id}
                          type="button"
                          onClick={() => {
                            setSelectedObjectiveId(obj.id)
                            setSubmitError(null)
                          }}
                          className={`w-full rounded-xl border p-3 text-left transition ${
                            isSelected
                              ? 'border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700/20'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold leading-snug text-slate-900">
                              {obj.title}
                            </span>
                            <MasteryBadge score={best?.overall_score ?? null} />
                          </div>
                          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 capitalize">
                              Bloom: {obj.bloom_level}
                            </span>
                            {best && <span>Best: {best.overall_score}%</span>}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </aside>

        {/* Main Right Panel: Socratic Dialog Studio */}
        <section className="space-y-5 lg:col-span-8">
          {selectedObjective && (
            <>
              {/* Prompt Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                      {selectedTopic?.subject}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-amber-900">
                      Bloom&apos;s: {selectedObjective.bloom_level}
                    </span>
                    <span className="font-mono text-xs text-slate-400">{selectedTopic?.caps_code}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleReadAloud(selectedObjective.socratic_prompt)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    title="Read prompt aloud (EFAL accessibility)"
                  >
                    {speaking ? <VolumeX className="h-3.5 w-3.5 text-rose-600" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-700" />}
                    {speaking ? 'Stop Audio' : 'Read Aloud'}
                  </button>
                </div>

                <h2 className="mt-3 text-xl font-bold text-slate-900">{selectedObjective.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{selectedObjective.description}</p>

                <div className="mt-4 rounded-xl border border-emerald-900/15 bg-gradient-to-br from-emerald-50/80 to-amber-50/40 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                    Socratic Dialog Question
                  </div>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-900 sm:text-base">
                    “{selectedObjective.socratic_prompt}”
                  </p>
                </div>

                {/* Submission Form */}
                <form onSubmit={handleEvaluate} className="mt-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold uppercase tracking-wide text-slate-600">
                      Explain in your own words (grammar is never penalised)
                    </label>
                    {sampleForObjective && (
                      <button
                        type="button"
                        onClick={() => setResponseText(sampleForObjective.text)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-200 transition hover:bg-amber-100"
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
                    placeholder="Write your reasoning clearly step by step — explain WHY, not just the final formula..."
                    className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                  />

                  {/* Optional Handwritten Working Photo Upload (S3 + Vision) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Camera className="h-4 w-4 text-slate-500" />
                      <div className="text-xs">
                        <span className="font-semibold text-slate-800">Optional: Attach handwritten working photo</span>
                        <p className="text-[11px] text-slate-500">
                          Stored encrypted in Amazon S3 and inspected by our multimodal Bedrock models (max 5 MB).
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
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
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {photoFile ? 'Change Photo' : 'Upload / Snap Photo'}
                      </button>
                    </div>
                  </div>

                  {photoPreview && (
                    <div className="relative inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreview}
                        alt="Handwritten working preview"
                        className="h-16 w-16 rounded-lg object-cover"
                      />
                      <div className="pr-6 text-xs">
                        <div className="font-semibold text-slate-800">{photoFile?.name}</div>
                        <div className="text-slate-500">Ready for S3 + Bedrock vision grading</div>
                      </div>
                      <button
                        type="button"
                        onClick={clearPhoto}
                        className="absolute right-2 top-2 rounded-full bg-slate-100 p-1 text-slate-500 hover:text-slate-900"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {submitError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
                      {submitError}
                    </div>
                  )}

                  {/* Live 3-Stage Bedrock Stepper while submitting */}
                  {submitting && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                        <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
                        Running Rotating 3-Model Amazon Bedrock Consensus Panel...
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-3">
                        {[
                          'Stage 1 · Initial CAPS Marker',
                          'Stage 2 · EFAL Bias Reviewer',
                          'Stage 3 · Finaliser & Socratic Prompt',
                        ].map((label, idx) => (
                          <div
                            key={label}
                            className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition ${
                              gradingStep >= idx
                                ? 'bg-emerald-800 text-white'
                                : 'bg-white text-slate-400 ring-1 ring-slate-200'
                            }`}
                          >
                            {label}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-60"
                    >
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      {submitting ? 'Auditing with 3 Bedrock Models...' : 'Submit for 3-Model Consensus Grading'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Latest Assessment Result + 3-Model Audit Trail + Socratic Coach */}
              {latestAttempt && (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-14 w-14 flex-col items-center justify-center rounded-2xl font-extrabold ${
                          latestAttempt.overall_score >= 80
                            ? 'bg-emerald-100 text-emerald-900'
                            : latestAttempt.overall_score >= 50
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        <span className="text-lg leading-none">{latestAttempt.overall_score}%</span>
                        <span className="mt-0.5 text-[9px] uppercase tracking-wider">Mastery</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {latestAttempt.mastery_status === 'mastered'
                              ? 'Objective Mastered'
                              : latestAttempt.mastery_status === 'developing'
                                ? 'Developing Understanding'
                                : 'Targeted Support Needed'}
                          </h3>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            Attempt #{objectiveAttempts.length}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                          <span>Concept Coverage: {latestAttempt.concept_coverage}%</span>
                          <span>•</span>
                          <span>Reasoning Depth: {latestAttempt.reasoning_depth}%</span>
                          {latestAttempt.handwriting_s3_key && (
                            <>
                              <span>•</span>
                              <span className="font-semibold text-emerald-700">Handwriting Photo Included</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                      {latestAttempt.panel_audit?.agreement === 'unanimous'
                        ? '3-Model Consensus'
                        : 'Adjusted After Review'}
                    </div>
                  </div>

                  {/* EFAL Fairness Note */}
                  {latestAttempt.efal_fairness_note && (
                    <div className="flex items-start gap-2.5 rounded-xl bg-sky-50 px-3.5 py-2.5 text-xs text-sky-950 ring-1 ring-sky-200/70">
                      <Award className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                      <div>
                        <span className="font-bold">EFAL Fairness Audit: </span>
                        {latestAttempt.efal_fairness_note}
                      </div>
                    </div>
                  )}

                  {/* Feedback & Socratic Follow-up */}
                  <div className="space-y-3">
                    <p className="text-sm leading-relaxed text-slate-800">{latestAttempt.learner_feedback}</p>
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900">
                        <HelpCircle className="h-3.5 w-3.5" />
                        Socratic Next Question
                      </div>
                      <p className="mt-1 text-sm font-medium text-amber-950">{latestAttempt.socratic_followup}</p>
                    </div>
                  </div>

                  {/* Detected Misconceptions */}
                  {latestAttempt.detected_misconceptions?.length > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-rose-900">
                        <AlertTriangle className="h-4 w-4 text-rose-600" />
                        Detected CAPS Misconceptions
                      </div>
                      <ul className="mt-2 space-y-2">
                        {latestAttempt.detected_misconceptions.map((m, i) => (
                          <li key={`${m.code}-${i}`} className="text-xs text-rose-950">
                            <span className="font-mono font-bold text-rose-700">[{m.code}]</span>{' '}
                            <span className="font-semibold">{m.label}:</span> {m.evidence}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Concept Chips */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-3.5">
                      <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                        Demonstrated Concepts
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                        {(latestAttempt.demonstrated_concepts ?? []).length === 0 ? (
                          <li className="text-slate-400">None clearly demonstrated yet.</li>
                        ) : (
                          latestAttempt.demonstrated_concepts.map((c, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <span>{c}</span>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-3.5">
                      <div className="text-[11px] font-bold uppercase tracking-wide text-amber-800">
                        Still Missing for Full NSC Credit
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                        {(latestAttempt.missing_concepts ?? []).length === 0 ? (
                          <li className="font-medium text-emerald-700">All core CAPS concepts covered!</li>
                        ) : (
                          latestAttempt.missing_concepts.map((c, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                              <span>{c}</span>
                            </li>
                          ))
                        )}
                      </ul>
                    </div>
                  </div>

                  {/* Expandable 3-Model Bedrock Audit Trail */}
                  {latestAttempt.panel_audit?.stages?.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70">
                      <button
                        type="button"
                        onClick={() => setShowAuditTrail((v) => !v)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left"
                      >
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <Layers className="h-4 w-4 text-emerald-700" />
                          3-Model Amazon Bedrock Audit Trail
                          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-normal text-slate-500 ring-1 ring-slate-200">
                            seed:{latestAttempt.panel_audit.rotationSeed} · ~$
                            {latestAttempt.panel_audit.estimatedCostUsd?.toFixed(4) ?? '0.0030'}
                          </span>
                        </div>
                        {showAuditTrail ? (
                          <ChevronUp className="h-4 w-4 text-slate-500" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-500" />
                        )}
                      </button>

                      {showAuditTrail && (
                        <div className="grid gap-3 border-t border-slate-200 p-4 sm:grid-cols-3">
                          {latestAttempt.panel_audit.stages.map((st, idx) => (
                            <div key={idx} className="rounded-lg border border-slate-200 bg-white p-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                                  {idx + 1}. {st.role}
                                </span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-900">
                                  {st.score}%
                                </span>
                              </div>
                              <div className="mt-1 text-xs font-semibold text-slate-900">{st.modelLabel}</div>
                              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{st.rationale}</p>
                              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                                <span className="capitalize">{st.verdict.replace('_', ' ')}</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Clock className="h-3 w-3" />
                                  {st.latencyMs}ms
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Socratic Study Coach Follow-up Chat */}
                  <div className="rounded-xl border border-emerald-900/15 bg-white p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <MessageSquare className="h-4 w-4 text-emerald-700" />
                      Socratic Study Coach (Ask for a hint — never spoils the answer)
                    </div>

                    {coachMessages.length > 0 && (
                      <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                        {coachMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className={`rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                              msg.sender === 'learner'
                                ? 'ml-8 bg-slate-100 text-slate-900'
                                : 'mr-8 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200/70'
                            }`}
                          >
                            <span className="font-bold">
                              {msg.sender === 'learner' ? 'You: ' : 'Coach: '}
                            </span>
                            {msg.message}
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleAskCoach} className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={coachInput}
                        onChange={(e) => setCoachInput(e.target.value)}
                        placeholder="Ask a follow-up question (e.g. 'Why isn't acceleration zero when it stops?')"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-700"
                      />
                      <button
                        type="submit"
                        disabled={coachBusy || coachInput.trim().length < 3}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        {coachBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                        Ask
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string
  value: string
  sub: string
  accent: 'emerald' | 'amber' | 'slate'
}) {
  const color =
    accent === 'emerald'
      ? 'text-emerald-900'
      : accent === 'amber'
        ? 'text-amber-800'
        : 'text-slate-900'
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-extrabold tracking-tight ${color}`}>{value}</div>
      <div className="mt-0.5 text-[11px] text-slate-500">{sub}</div>
    </div>
  )
}

function MasteryBadge({ score }: { score: number | null }) {
  if (score === null) {
    return (
      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
        New
      </span>
    )
  }
  if (score >= 80) {
    return (
      <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
        Mastered
      </span>
    )
  }
  if (score >= 50) {
    return (
      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
        Developing
      </span>
    )
  }
  return (
    <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-900">
      Support
    </span>
  )
}
