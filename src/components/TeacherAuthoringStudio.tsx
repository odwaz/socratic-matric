'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2, PlusCircle, Sparkles } from 'lucide-react'
import type { BloomLevel, CurriculumObjective, CurriculumTopic } from '@/lib/types'
import { MathText } from './MathText'

interface TeacherAuthoringStudioProps {
  topics: CurriculumTopic[]
  onObjectivePublished: (obj: CurriculumObjective) => void
}

export function TeacherAuthoringStudio({
  topics,
  onObjectivePublished,
}: TeacherAuthoringStudioProps) {
  const [topicId, setTopicId] = useState(topics[0]?.id ?? 'phys-newton')
  const [bloomLevel, setBloomLevel] = useState<BloomLevel>('understand')
  const [idea, setIdea] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [socraticPrompt, setSocraticPrompt] = useState('')
  const [keyConceptsText, setKeyConceptsText] = useState('')
  const [misconceptionCode, setMisconceptionCode] = useState('')
  const [misconceptionLabel, setMisconceptionLabel] = useState('')
  const [misconceptionExplanation, setMisconceptionExplanation] = useState('')
  const [capsMemoGuidance, setCapsMemoGuidance] = useState('')

  const [drafting, setDrafting] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [publishedObj, setPublishedObj] = useState<CurriculumObjective | null>(null)

  const selectedTopic = topics.find((t) => t.id === topicId)

  async function handleAutoDraft() {
    setError(null)
    if (idea.trim().length < 4) {
      setError('Type a short CAPS concept idea first (e.g. "Doppler Effect siren pitch shift").')
      return
    }
    setDrafting(true)
    try {
      const res = await fetch('/api/teacher/objectives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'draft',
          subject: selectedTopic?.subject ?? 'Physical Sciences',
          topicTitle: selectedTopic?.title ?? 'Grade 12 CAPS',
          bloomLevel,
          idea: idea.trim(),
        }),
      })
      const payload = (await res.json()) as {
        draft?: {
          title: string
          description: string
          socraticPrompt: string
          keyConcepts: string[]
          misconceptionCode: string
          misconceptionLabel: string
          misconceptionExplanation: string
          capsMemoGuidance: string
        }
        error?: string
      }
      if (!res.ok || !payload.draft) {
        setError(payload.error || 'Could not draft CAPS objective.')
        return
      }
      setTitle(payload.draft.title)
      setDescription(payload.draft.description)
      setSocraticPrompt(payload.draft.socraticPrompt)
      setKeyConceptsText(payload.draft.keyConcepts.join('\n'))
      setMisconceptionCode(payload.draft.misconceptionCode)
      setMisconceptionLabel(payload.draft.misconceptionLabel)
      setMisconceptionExplanation(payload.draft.misconceptionExplanation)
      setCapsMemoGuidance(payload.draft.capsMemoGuidance)
    } finally {
      setDrafting(false)
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setPublishedObj(null)
    setPublishing(true)
    try {
      const res = await fetch('/api/teacher/objectives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          topicId,
          bloomLevel,
          title,
          description,
          socraticPrompt,
          keyConcepts: keyConceptsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          misconceptionCode,
          misconceptionLabel,
          misconceptionExplanation,
          capsMemoGuidance,
        }),
      })
      const payload = (await res.json()) as { objective?: CurriculumObjective; error?: string }
      if (!res.ok || !payload.objective) {
        setError(payload.error || 'Could not publish objective.')
        return
      }
      setPublishedObj(payload.objective)
      onObjectivePublished(payload.objective)
      setIdea('')
      setTitle('')
      setDescription('')
      setSocraticPrompt('')
      setKeyConceptsText('')
      setMisconceptionCode('')
      setMisconceptionLabel('')
      setMisconceptionExplanation('')
      setCapsMemoGuidance('')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <PlusCircle className="h-4 w-4 text-emerald-700" />
          Author Custom CAPS Socratic Objective
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Add bespoke Grade 12 Socratic questions for your school — supports inline LaTeX ($...$) and publishes
          immediately to every learner&apos;s CAPS Roadmap in Amplify PostgreSQL 17.
        </p>
      </div>

      {/* AI Draft Assistant */}
      <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
        <div className="text-xs font-bold text-emerald-950">
          Fast Start: Auto-Draft a CAPS Objective with Amazon Bedrock
        </div>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="e.g. Why Newton's 3rd Law action-reaction forces never cancel out"
            className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-700"
          />
          <button
            type="button"
            disabled={drafting}
            onClick={handleAutoDraft}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
          >
            {drafting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {drafting ? 'Drafting...' : 'Draft with Bedrock'}
          </button>
        </div>
      </div>

      <form onSubmit={handlePublish} className="mt-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
              CAPS Topic
            </label>
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-700"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.subject} — {t.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Bloom&apos;s Cognitive Level
            </label>
            <select
              value={bloomLevel}
              onChange={(e) => setBloomLevel(e.target.value as BloomLevel)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs capitalize outline-none focus:border-emerald-700"
            >
              <option value="understand">Understand</option>
              <option value="apply">Apply</option>
              <option value="analyze">Analyze</option>
              <option value="evaluate">Evaluate</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
            Objective Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Action-Reaction Force Pairs in Newton's Third Law"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-700"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
            Socratic Question Prompt (use $...$ for KaTeX equations)
          </label>
          <textarea
            rows={3}
            required
            value={socraticPrompt}
            onChange={(e) => setSocraticPrompt(e.target.value)}
            placeholder="Ask learners to explain WHY in their own words..."
            className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs outline-none focus:border-emerald-700"
          />
          {socraticPrompt.trim().length > 0 && (
            <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <span className="font-bold text-slate-500">Live KaTeX Preview: </span>
              <MathText text={socraticPrompt} />
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Expected Key Concepts (one per line)
            </label>
            <textarea
              rows={3}
              required
              value={keyConceptsText}
              onChange={(e) => setKeyConceptsText(e.target.value)}
              placeholder={'Forces act on TWO different objects\nEqual in magnitude, opposite in direction\nNever cancel in a single free-body diagram'}
              className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-xs outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
              EFAL-Fair NSC Memo Guidance
            </label>
            <textarea
              rows={3}
              value={capsMemoGuidance}
              onChange={(e) => setCapsMemoGuidance(e.target.value)}
              placeholder="Credit learners who clearly identify two separate bodies even in informal English."
              className="mt-1 w-full rounded-xl border border-slate-300 p-2.5 text-xs outline-none focus:border-emerald-700"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Misconception Code
            </label>
            <input
              type="text"
              value={misconceptionCode}
              onChange={(e) => setMisconceptionCode(e.target.value)}
              placeholder="N3-CANCEL"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-700"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Known Misconception Trap
            </label>
            <input
              type="text"
              value={misconceptionLabel}
              onChange={(e) => setMisconceptionLabel(e.target.value)}
              placeholder="Thinking equal and opposite forces cancel to zero net force"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-700"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        {publishedObj && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            Published &ldquo;{publishedObj.title}&rdquo; live to Amplify Postgres 17! Switch to Learner View to test it immediately.
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={publishing}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60"
          >
            {publishing && <Loader2 className="h-4 w-4 animate-spin" />}
            Publish Objective Live to Class
          </button>
        </div>
      </form>
    </div>
  )
}
