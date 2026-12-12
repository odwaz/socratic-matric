'use client'

import Link from 'next/link'
import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react'
import { getBackendClient, isBackendConfigured } from '@/lib/amplify-client'

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!token) {
      setError('Missing or expired reset token. Request a fresh password reset link from the sign-in page.')
      return
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (!isBackendConfigured()) {
      setError('Backend configuration is unavailable.')
      return
    }

    setBusy(true)
    try {
      const backend = getBackendClient()
      const res = await backend.auth.resetPassword({ token, newPassword })
      if (res.error) {
        setError(res.error.message || 'This reset link is invalid or has expired. Please request a new one.')
        return
      }
      setDone(true)
    } catch {
      setError('Unable to reach the authentication service. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#141D1A]">
      <header className="border-b border-[#E4DDD0] bg-[#FDFCF9]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/" className="font-editorial text-2xl font-medium tracking-tight text-[#11241E]">
            SocraticMatric
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#154D38] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-md px-6 py-16">
        <div className="border border-[#DDD5C5] bg-[#FDFCF9] p-8">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#B86B1A]">
            Account Recovery
          </p>
          <h1 className="mt-1 font-editorial text-2xl font-medium text-[#11241E]">
            Choose a new password
          </h1>

          {done ? (
            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-2.5 border-l-2 border-[#154D38] bg-[#EEF5F1] px-4 py-3 text-xs text-[#11241E]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#154D38]" />
                <span>Your password has been updated. You can now sign in with your new password.</span>
              </div>
              <Link
                href="/"
                className="flex w-full items-center justify-center bg-[#11241E] px-4 py-3 text-sm font-semibold text-[#FDFCF9] transition hover:bg-[#154D38]"
              >
                Continue to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReset} className="mt-6 space-y-4">
              {!token && (
                <div className="border-l-2 border-[#B86B1A] bg-[#FAF5EA] px-3.5 py-2.5 text-xs text-[#7D4B12]">
                  No reset token found in this URL. Use the password-reset link emailed to your inbox, or request a new
                  link on the sign-in page.
                </div>
              )}

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#154D38]"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#55625D]">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="mt-1.5 w-full border border-[#D7CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#154D38]"
                />
              </div>

              {error && (
                <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] px-3.5 py-2.5 text-xs text-[#7D2222]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || !token}
                className="flex w-full items-center justify-center gap-2 bg-[#11241E] px-4 py-3 text-sm font-semibold text-[#FDFCF9] transition hover:bg-[#154D38] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Update Password
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F3EC] text-sm text-[#55625D]">
          Loading password recovery...
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  )
}
