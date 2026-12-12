'use client'

import { useState } from 'react'
import {
  BookOpen,
  Camera,
  CheckCircle2,
  GraduationCap,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { getBackendClient, isBackendConfigured } from '@/lib/amplify-client'
import type { UserRole } from '@/lib/types'

interface AuthGateProps {
  onAuthenticated: () => Promise<void>
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [role, setRole] = useState<UserRole>('learner')
  const [homeLanguage, setHomeLanguage] = useState('isiXhosa (EFAL)')
  const [schoolName, setSchoolName] = useState('South African Public High School')
  const [busy, setBusy] = useState(false)
  const [demoBusy, setDemoBusy] = useState<UserRole | null>(null)
  const [error, setError] = useState<string | null>(null)

  const configured = isBackendConfigured()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!configured) {
      setError('Amplify Gen 3 backend environment variables are not connected in this preview.')
      return
    }
    setBusy(true)
    try {
      const backend = getBackendClient()
      if (mode === 'signup') {
        if (password.length < 8) {
          setError('Password must be at least 8 characters.')
          setBusy(false)
          return
        }
        const signUpRes = await backend.auth.signUp.email({
          email: email.trim(),
          password,
          name: displayName.trim() || email.split('@')[0],
        })
        if (signUpRes.error) {
          setError(signUpRes.error.message || 'Could not create account.')
          setBusy(false)
          return
        }
        const signInRes = await backend.auth.signIn.email({ email: email.trim(), password })
        if (signInRes.error) {
          setError(signInRes.error.message || 'Account created, but sign-in failed.')
          setBusy(false)
          return
        }
        const { data: sessionData } = await backend.auth.getSession()
        if (sessionData?.session?.user?.id) {
          await backend.from('user_profiles').upsert(
            {
              id: sessionData.session.user.id,
              display_name: displayName.trim() || email.split('@')[0],
              role,
              school_name: schoolName.trim() || 'South African Public High School',
              home_language: homeLanguage,
              grade: 12,
            },
            { onConflict: 'id' }
          )
        }
      } else {
        const signInRes = await backend.auth.signIn.email({ email: email.trim(), password })
        if (signInRes.error) {
          setError('Invalid email or password. Try a 1-click demo account below or create a new account.')
          setBusy(false)
          return
        }
      }
      await onAuthenticated()
    } catch {
      setError('Unable to reach the Amplify Gen 3 backend right now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleInstantDemo(targetRole: UserRole) {
    setError(null)
    if (!configured) {
      setError('Amplify Gen 3 backend environment variables are not configured yet.')
      return
    }
    setDemoBusy(targetRole)
    try {
      const res = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: targetRole }),
      })
      const payload = (await res.json()) as { email?: string; password?: string; error?: string }
      if (!res.ok || !payload.email || !payload.password) {
        setError(payload.error || 'Could not initialize demo environment.')
        setDemoBusy(null)
        return
      }
      const backend = getBackendClient()
      const signInRes = await backend.auth.signIn.email({
        email: payload.email,
        password: payload.password,
      })
      if (signInRes.error) {
        setError(signInRes.error.message || 'Demo sign-in failed.')
        setDemoBusy(null)
        return
      }
      await onAuthenticated()
    } catch {
      setError('Could not connect to the demo provisioning endpoint.')
    } finally {
      setDemoBusy(null)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f5faf7] via-white to-[#fdf8f0]">
      <header className="border-b border-emerald-900/10 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">SocraticMatric</span>
              <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
                #social-good
              </span>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-xs font-medium text-slate-600 sm:flex">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1">
              AWS Amplify Gen 3
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-900">
              3-Model Bedrock Panel
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
        {/* Left Hero Pitch */}
        <section className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-900">
            <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
            Grade 12 CAPS / NSC Mathematics &amp; Physical Sciences
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.1]">
            Understand the <span className="text-emerald-800">why</span>, not just the multiple-choice letter.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Built for South African Matric learners without access to private tutors—especially{' '}
            <strong className="font-semibold text-slate-800">English First Additional Language (EFAL)</strong>{' '}
            learners. Explain your reasoning in your own words or snap a photo of handwritten working, and get fair,
            misconception-first Socratic feedback audited by{' '}
            <strong className="font-semibold text-slate-800">three rotating Amazon Bedrock models</strong>.
          </p>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <FeatureTile
              icon={<Layers className="h-4 w-4 text-emerald-700" />}
              title="Rotating 3-Model Consensus"
              body="Amazon Nova 2 Lite, Mistral Pixtral Large, and Nova Pro rotate Marker → Reviewer → Finaliser seats so no single model introduces bias."
            />
            <FeatureTile
              icon={<ShieldCheck className="h-4 w-4 text-emerald-700" />}
              title="EFAL-Fair Conceptual Grading"
              body="Rewards true mathematical & physical reasoning even with informal English—while pinpointing exact CAPS misconceptions."
            />
            <FeatureTile
              icon={<Camera className="h-4 w-4 text-amber-700" />}
              title="Timed NSC Quizzes &amp; KaTeX Math"
              body="5-minute exam-style drills with shuffled options, textbook KaTeX equations, mastery trend charts, plus optional handwritten photo grading."
            />
            <FeatureTile
              icon={<Users className="h-4 w-4 text-amber-700" />}
              title="Teacher Heatmap &amp; CAPS Authoring"
              body="Pinpoints class-wide misconceptions, drafts 5-minute chalkboard mini-lessons, and lets teachers author custom CAPS Socratic objectives."
            />
          </div>

          {/* Instant 1-Click Judge Demo Bar */}
          <div className="rounded-2xl border border-emerald-900/15 bg-emerald-950 p-5 text-white shadow-lg">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Instant 1-Click Live Experience (Real Amplify Auth + Postgres + Bedrock)
            </div>
            <p className="mt-1.5 text-sm text-emerald-100/90">
              Jump straight into a pre-seeded Grade 12 Khayelitsha Secondary School cohort—no signup required.
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={demoBusy !== null}
                onClick={() => handleInstantDemo('learner')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
              >
                {demoBusy === 'learner' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BookOpen className="h-4 w-4" />
                )}
                Try as Learner (Thabo · EFAL)
              </button>
              <button
                type="button"
                disabled={demoBusy !== null}
                onClick={() => handleInstantDemo('teacher')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-900/70 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {demoBusy === 'teacher' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Users className="h-4 w-4" />
                )}
                Try as Teacher (Ms. Nomsa)
              </button>
            </div>
          </div>
        </section>

        {/* Right Better Auth Card */}
        <section className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
            <div className="mb-6 flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin')
                  setError(null)
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'signin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup')
                  setError(null)
                }}
                className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Free Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Buhle Mthembu"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Role
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-700"
                      >
                        <option value="learner">Grade 12 Learner</option>
                        <option value="teacher">Teacher / Tutor</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Home Language
                      </label>
                      <select
                        value={homeLanguage}
                        onChange={(e) => setHomeLanguage(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-700"
                      >
                        <option value="isiXhosa (EFAL)">isiXhosa (EFAL)</option>
                        <option value="isiZulu (EFAL)">isiZulu (EFAL)</option>
                        <option value="Sepedi (EFAL)">Sepedi (EFAL)</option>
                        <option value="Sesotho (EFAL)">Sesotho (EFAL)</option>
                        <option value="Setswana (EFAL)">Setswana (EFAL)</option>
                        <option value="Afrikaans (EFAL)">Afrikaans (EFAL)</option>
                        <option value="English (Home Language)">English (Home Language)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      School Name
                    </label>
                    <input
                      type="text"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="learner@school.za"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'signin' ? 'Sign In with Amplify Auth' : 'Create Account & Start Learning'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-500">
              Secured by AWS Amplify Gen 3 Better Auth &amp; PostgreSQL 17 Row Level Security.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}

function FeatureTile({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
        {icon}
        {title}
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{body}</p>
    </div>
  )
}
