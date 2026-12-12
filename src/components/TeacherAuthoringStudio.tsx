'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react'
import type { BloomLevel, CurriculumObjective, CurriculumTopic } from '@/lib/types'
import { MathText } from './MathText'

interface TeacherAuthoringStudioProps {
  topics: CurriculumTopic[]
  objectives: CurriculumObjective[]
  onObjectivePublished: (obj: CurriculumObjective) => void
}

function inferBestTopicId(idea: string, topics: CurriculumTopic[], fallbackId: string): string {
  const lower = idea.toLowerCase()
  const physKeywords = ['newton', 'force', 'gravity', 'momentum', 'impulse', 'energy', 'work', 'friction', 'doppler', 'electric', 'circuit', 'equilibrium', 'acid', 'base', 'le chatelier', 'chemistry', 'physics', 'velocity', 'acceleration']
  const mathKeywords = ['calculus', 'derivative', 'limit', 'quadratic', 'series', 'sequence', 'geometric', 'trig', 'sin', 'cos', 'tan', 'polynomial', 'integral', 'probability']

  if (lower.includes('equilibrium') || lower.includes('chatelier') || lower.includes('acid') || lower.includes('chem')) {
    return topics.find((t) => t.id === 'phys-equilibrium')?.id ?? fallbackId
  }
  if (lower.includes('work') || lower.includes('energy') || lower.includes('friction') || lower.includes('power')) {
    return topics.find((t) => t.id === 'phys-work-energy')?.id ?? fallbackId
  }
  if (physKeywords.some((k) => lower.includes(k))) {
    return topics.find((t) => t.subject === 'Physical Sciences')?.id ?? fallbackId
  }
  if (lower.includes('trig') || lower.includes('sin') || lower.includes('cos') || lower.includes('tan')) {
    return topics.find((t) => t.id === 'math-trig')?.id ?? fallbackId
  }
  if (lower.includes('deriv') || lower.includes('calculus') || lower.includes('limit') || lower.includes('turning')) {
    return topics.find((t) => t.id === 'math-calculus')?.id ?? fallbackId
  }
  if (mathKeywords.some((k) => lower.includes(k))) {
    return topics.find((t) => t.subject === 'Mathematics')?.id ?? fallbackId
  }
  return fallbackId
}

export function TeacherAuthoringStudio({
  topics,
  objectives,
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

  async function handleAutoDraft() {
    setError(null)
    if (idea.trim().length < 4) {
      setError('Enter a short CAPS concept idea first (e.g. "Newton\'s Third Law action-reaction force pairs").')
      return
    }
    const matchedTopicId = inferBestTopicId(idea, topics, topicId)
    setTopicId(matchedTopicId)
    const matchedTopic = topics.find((t) => t.id === matchedTopicId)

    setDrafting(true)
    try {
      const res = await fetch('/api/teacher/objectives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'draft',
          subject: matchedTopic?.subject ?? 'Physical Sciences',
          topicTitle: matchedTopic?.title ?? 'Grade 12 CAPS',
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
    <div className="space-y-8">
      <header className="border-b border-[#E4DDD0] pb-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B86B1A]">
          Curriculum Authoring
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-medium text-[#11241E]">
          Author a CAPS Socratic Objective
        </h1>
        <p className="mt-1 text-sm text-[#55625D]">
          Publish custom Grade 12 questions tailored to your learners. Wrap formulas in{' '}
          <code className="font-mono text-xs">$...$</code> for textbook KaTeX rendering.
        </p>
      </header>

      <div className="border border-[#E4DDD0] bg-[#FDFCF9] p-6 sm:p-8">
        {/* AI Draft Bar */}
        <div className="border-b border-[#E4DDD0] pb-6">
          <label className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#154D38]">
            Quick Draft Assistant
          </label>
          <p className="mt-1 text-xs text-[#55625D]">
            Describe a concept and we will match the CAPS topic and draft a Socratic prompt, key concepts, and
            misconception trap for you to refine.
          </p>
          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="e.g. Newton's Third Law action-reaction force pairs"
              className="flex-1 border border-[#D7CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#154D38]"
            />
            <button
              type="button"
              disabled={drafting}
              onClick={handleAutoDraft}
              className="inline-flex items-center justify-center gap-2 bg-[#11241E] px-4 py-2.5 text-xs font-semibold text-[#FDFCF9] transition hover:bg-[#154D38] disabled:opacity-60"
            >
              {drafting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[#E5C185]" />}
              {drafting ? 'Drafting...' : 'Draft with AI'}
            </button>
          </div>
        </div>

        <form onSubmit={handlePublish} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
                CAPS Topic
              </label>
              <select
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#154D38]"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.subject} — {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
                Bloom&apos;s Level
              </label>
              <select
                value={bloomLevel}
                onChange={(e) => setBloomLevel(e.target.value as BloomLevel)}
                className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3 py-2.5 text-sm capitalize outline-none focus:border-[#154D38]"
              >
                <option value="understand">Understand</option>
                <option value="apply">Apply</option>
                <option value="analyze">Analyze</option>
                <option value="evaluate">Evaluate</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
              Objective Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Action-Reaction Force Pairs in Newton's Third Law"
              className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#154D38]"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
              Socratic Question Prompt
            </label>
            <textarea
              rows={3}
              required
              value={socraticPrompt}
              onChange={(e) => setSocraticPrompt(e.target.value)}
              placeholder="Ask learners to explain WHY in their own words..."
              className="mt-1.5 w-full border border-[#D7CFC0] bg-white p-3.5 text-sm outline-none focus:border-[#154D38]"
            />
            {socraticPrompt.trim().length > 0 && (
              <div className="mt-2 border-l-2 border-[#154D38] bg-[#F6F3EC] px-3.5 py-2.5 text-sm text-[#141D1A]">
                <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-[#6B7873]">
                  Live Math Preview
                </span>
                <MathText text={socraticPrompt} />
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
                Expected Key Concepts (one per line)
              </label>
              <textarea
                rows={4}
                required
                value={keyConceptsText}
                onChange={(e) => setKeyConceptsText(e.target.value)}
                placeholder={'Forces act on two separate objects\nEqual in magnitude, opposite in direction\nNever cancel on a single free-body diagram'}
                className="mt-1.5 w-full border border-[#D7CFC0] bg-white p-3 text-xs leading-relaxed outline-none focus:border-[#154D38]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
                EFAL-Fair NSC Marking Guidance
              </label>
              <textarea
                rows={4}
                value={capsMemoGuidance}
                onChange={(e) => setCapsMemoGuidance(e.target.value)}
                placeholder="Credit accurate physical reasoning even when phrased informally."
                className="mt-1.5 w-full border border-[#D7CFC0] bg-white p-3 text-xs leading-relaxed outline-none focus:border-[#154D38]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
                Misconception Code
              </label>
              <input
                type="text"
                value={misconceptionCode}
                onChange={(e) => setMisconceptionCode(e.target.value)}
                placeholder="N3-CANCEL"
                className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#154D38]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
                Common Misconception Trap
              </label>
              <input
                type="text"
                value={misconceptionLabel}
                onChange={(e) => setMisconceptionLabel(e.target.value)}
                placeholder="Believing action-reaction forces cancel to zero net force"
                className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3 py-2 text-xs outline-none focus:border-[#154D38]"
              />
            </div>
          </div>

          {error && (
            <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] px-4 py-2.5 text-xs text-[#7D2222]">{error}</div>
          )}

          {publishedObj && (
            <div className="flex items-center gap-2 border-l-2 border-[#154D38] bg-[#EEF5F1] px-4 py-3 text-xs font-medium text-[#11241E]">
              <CheckCircle2 className="h-4 w-4 text-[#154D38]" />
              Published “{publishedObj.title}” live — learners can now practice it in Study Studio.
            </div>
          )}

          <div className="flex justify-end border-t border-[#E4DDD0] pt-5">
            <button
              type="submit"
              disabled={publishing}
              className="inline-flex items-center gap-2 bg-[#154D38] px-6 py-2.5 text-xs font-semibold text-[#FDFCF9] transition hover:bg-[#11241E] disabled:opacity-60"
            >
              {publishing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Publish Objective to Class
            </button>
          </div>
        </form>
      </div>

      {/* Read-Only Curriculum & NSC Rubric Reference Library */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-editorial text-xl font-medium text-[#11241E]">
            Published CAPS Curriculum &amp; Marking Rubrics ({objectives.length})
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#6B7873]">
            Read-Only Teacher Reference
          </span>
        </div>

        <div className="divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#FDFCF9]">
          {objectives.map((obj) => {
            const topic = topics.find((t) => t.id === obj.topic_id)
            return (
              <div key={obj.id} className="p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#154D38]">
                      {topic?.subject} · {topic?.caps_code}
                    </span>
                    <span className="text-sm font-semibold text-[#11241E]">{obj.title}</span>
                    {obj.authored_by && (
                      <span className="border border-[#154D38]/30 px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#154D38]">
                        Custom
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px] uppercase text-[#6B7873]">Bloom: {obj.bloom_level}</span>
                </div>
                <p className="mt-2 font-editorial text-base text-[#24302C]">
                  “<MathText text={obj.socratic_prompt} />”
                </p>
                <p className="mt-2 text-xs text-[#55625D]">
                  <strong className="font-mono text-[10px] uppercase tracking-wider text-[#6B7873]">
                    NSC Guidance:{' '}
                  </strong>
                  {obj.caps_memo_guidance}
                </p>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
