'use client'

import { useState } from 'react'
import { ArrowRight, Loader2 } from 'lucide-react'
import { getBackendClient, isBackendConfigured } from '@/lib/amplify-client'
import type { UserRole } from '@/lib/types'

interface AuthGateProps {
  onAuthenticated: () => Promise<void>
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [role, setRole] = useState<UserRole>('learner')
  const [homeLanguage, setHomeLanguage] = useState('isiXhosa (EFAL)')
  const [schoolName, setSchoolName] = useState('Khayelitsha Secondary School')
  const [busy, setBusy] = useState(false)
  const [demoBusy, setDemoBusy] = useState<UserRole | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const configured = isBackendConfigured()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!configured) {
      setError('Amplify backend configuration is not available in this environment.')
      return
    }
    setBusy(true)
    try {
      const backend = getBackendClient()
      if (mode === 'forgot') {
        const resetRes = await backend.auth.requestPasswordReset({
          email: email.trim(),
          redirectTo: `${window.location.origin}/reset-password`,
        })
        if (resetRes.error) {
          setError(
            resetRes.error.code === 'over_request_rate_limit'
              ? 'Too many email requests. Please wait a minute before requesting another link.'
              : resetRes.error.message || 'Could not request password reset email.'
          )
          setBusy(false)
          return
        }
        setNotice(
          'If an account exists for that email address, a password-reset link has been sent via AWS Amplify auth email. Check your inbox (and spam folder).'
        )
        setBusy(false)
        return
      }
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
          setError('Invalid email or password. Use one of the instant demo workspaces on the left or create an account.')
          setBusy(false)
          return
        }
      }
      await onAuthenticated()
    } catch {
      setError('Unable to reach the authentication service right now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleInstantDemo(targetRole: UserRole) {
    setError(null)
    if (!configured) {
      setError('Backend environment variables are not configured yet.')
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
        setError(payload.error || 'Could not prepare demo workspace.')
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
      setError('Could not connect to the demo workspace endpoint.')
    } finally {
      setDemoBusy(null)
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#141D1A]">
      {/* Masthead */}
      <header className="border-b border-[#E4DDD0] bg-[#FDFCF9]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-baseline gap-3">
            <span className="font-editorial text-2xl font-medium tracking-tight text-[#11241E]">
              SocraticMatric
            </span>
            <span className="hidden font-mono text-[11px] uppercase tracking-widest text-[#6B7873] sm:inline">
              Grade 12 CAPS · Mathematics &amp; Physical Sciences
            </span>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#154D38]">
            AWS Amplify Gen 3 · Bedrock
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-12 px-6 py-12 lg:grid-cols-12 lg:py-16">
        {/* Left Editorial Column */}
        <section className="space-y-10 lg:col-span-7">
          <div className="space-y-4">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#B86B1A]">
              South African Matric Mastery · EFAL-Fair Assessment
            </p>
            <h1 className="font-editorial text-4xl font-medium leading-[1.08] tracking-tight text-[#11241E] sm:text-6xl">
              Master the <em className="font-normal italic text-[#154D38]">reasoning</em>, not the multiple-choice
              letter.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#4C5954]">
              Built for South African Grade 12 learners preparing for NSC exams without private tutors. Explain maths and
              science in your own words, test your speed on timed CAPS drills, and get fair Socratic coaching audited by
              three independent AI assessors.
            </p>
          </div>

          {/* Numbered Editorial Principles (hairline rules, no heavy nested boxes) */}
          <div className="divide-y divide-[#E4DDD0] border-y border-[#E4DDD0]">
            <PrincipleRow
              num="01"
              title="EFAL-Fair Conceptual Assessment"
              detail="Evaluates mathematical and physical meaning—never English polish—catching exact CAPS misconceptions while supporting optional handwritten working photos."
            />
            <PrincipleRow
              num="02"
              title="Rotating 3-Model Consensus"
              detail="Amazon Nova 2 Lite, Mistral Pixtral Large 25.02, and Amazon Nova Pro rotate Marker, Reviewer, and Finaliser roles on every submission."
            />
            <PrincipleRow
              num="03"
              title="Built for Classrooms & Districts"
              detail="Dedicated workspaces for Learners (Study Studio & NSC Drills), Teachers (Class Misconception Pulse & Authoring), and Admins (Model Calibration Lab)."
            />
          </div>

          {/* 3-Role Instant Demo Directory */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#55625D]">
                Instant Live Workspaces — 1-Click Entry
              </h2>
              <span className="font-mono text-[11px] text-[#83908B]">Pre-seeded Khayelitsha Cohort</span>
            </div>

            <div className="divide-y divide-[#E4DDD0] border border-[#DDD5C5] bg-[#FDFCF9]">
              <DemoRow
                roleLabel="Learner"
                name="Thabo Mokoena"
                detail="Grade 12 · isiXhosa (EFAL) · Socratic Studio, Timed NSC Drills & Progress Trend"
                busy={demoBusy === 'learner'}
                disabled={demoBusy !== null}
                onClick={() => handleInstantDemo('learner')}
              />
              <DemoRow
                roleLabel="Teacher"
                name="Ms. Nomsa Dlamini"
                detail="Khayelitsha Secondary · Class Misconception Pulse, Chalkboard Plans & CAPS Authoring"
                busy={demoBusy === 'teacher'}
                disabled={demoBusy !== null}
                onClick={() => handleInstantDemo('teacher')}
              />
              <DemoRow
                roleLabel="Admin"
                name="Dr. Siphiwe Mkhize"
                detail="District Lead · 3-Model Bedrock Calibration Lab, Cost Ledger & Role Directory"
                busy={demoBusy === 'admin'}
                disabled={demoBusy !== null}
                onClick={() => handleInstantDemo('admin')}
              />
            </div>
          </div>
        </section>

        {/* Right Auth Sheet */}
        <section className="lg:col-span-5">
          <div className="border border-[#DDD5C5] bg-[#FDFCF9] p-7 sm:p-9">
            <div className="flex items-center justify-between border-b border-[#E4DDD0] pb-4">
              <h2 className="font-editorial text-2xl font-medium text-[#11241E]">
                {mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Reset password'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin')
                  setError(null)
                  setNotice(null)
                }}
                className="text-xs font-semibold text-[#154D38] underline decoration-[#154D38]/40 underline-offset-4 hover:decoration-[#154D38]"
              >
                {mode === 'signin' ? 'New here? Create account' : 'Back to sign in'}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Buhle Mthembu"
                      className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3.5 py-2.5 text-sm text-[#141D1A] outline-none focus:border-[#154D38]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                        Role
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#154D38]"
                      >
                        <option value="learner">Learner</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                        Home Language
                      </label>
                      <select
                        value={homeLanguage}
                        onChange={(e) => setHomeLanguage(e.target.value)}
                        className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#154D38]"
                      >
                        <option value="isiXhosa (EFAL)">isiXhosa (EFAL)</option>
                        <option value="isiZulu (EFAL)">isiZulu (EFAL)</option>
                        <option value="Sepedi (EFAL)">Sepedi (EFAL)</option>
                        <option value="Sesotho (EFAL)">Sesotho (EFAL)</option>
                        <option value="Setswana (EFAL)">Setswana (EFAL)</option>
                        <option value="Afrikaans (EFAL)">Afrikaans (EFAL)</option>
                        <option value="English (Home Language)">English (Home)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                      School or District
                    </label>
                    <input
                      type="text"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#154D38]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="learner@school.za"
                  className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#154D38]"
                />
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot')
                          setError(null)
                          setNotice(null)
                        }}
                        className="text-[11px] font-medium text-[#154D38] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#154D38]"
                  />
                </div>
              )}

              {mode === 'forgot' && (
                <p className="text-xs leading-relaxed text-[#55625D]">
                  Enter the real email address you registered with. AWS Amplify will email a one-time reset link to
                  choose a new password.
                </p>
              )}

              {notice && (
                <div className="border-l-2 border-[#154D38] bg-[#EEF5F1] px-3.5 py-2.5 text-xs text-[#11241E]">
                  {notice}
                </div>
              )}

              {error && (
                <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] px-3.5 py-2.5 text-xs text-[#7D2222]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 bg-[#11241E] px-4 py-3 text-sm font-semibold text-[#FDFCF9] transition hover:bg-[#154D38] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'signin'
                  ? 'Sign In'
                  : mode === 'signup'
                    ? 'Create Free Account'
                    : 'Send Password Reset Email'}
              </button>
            </form>

            <p className="mt-6 border-t border-[#E4DDD0] pt-4 text-[11px] leading-relaxed text-[#6B7873]">
              Authenticated via AWS Amplify Gen 3 Better Auth with per-learner PostgreSQL 17 Row Level Security.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}

function PrincipleRow({ num, title, detail }: { num: string; title: string; detail: string }) {
  return (
    <div className="grid grid-cols-12 gap-3 py-4">
      <span className="col-span-2 font-mono text-xs font-semibold text-[#B86B1A] sm:col-span-1">{num}</span>
      <div className="col-span-10 sm:col-span-11">
        <div className="text-sm font-semibold text-[#11241E]">{title}</div>
        <p className="mt-1 text-xs leading-relaxed text-[#55625D]">{detail}</p>
      </div>
    </div>
  )
}

function DemoRow({
  roleLabel,
  name,
  detail,
  busy,
  disabled,
  onClick,
}: {
  roleLabel: string
  name: string
  detail: string
  busy: boolean
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-[#F3EFE6] disabled:opacity-60"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#154D38]">
            {roleLabel}
          </span>
          <span className="text-sm font-semibold text-[#11241E]">{name}</span>
        </div>
        <p className="mt-0.5 truncate text-xs text-[#55625D]">{detail}</p>
      </div>
      <span className="shrink-0 text-[#154D38] transition group-hover:translate-x-0.5">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
      </span>
    </button>
  )
}
