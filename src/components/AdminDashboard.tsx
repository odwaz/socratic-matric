'use client'

import { useEffect, useState } from 'react'
import { Check, Loader2, RefreshCw, ShieldCheck } from 'lucide-react'
import type { AdminCalibrationReport, UserProfile, UserRole } from '@/lib/types'

interface AdminOverviewPayload {
  calibration: AdminCalibrationReport
  users: UserProfile[]
  totals: {
    topics: number
    objectives: number
    customObjectives: number
    quizSessions: number
    avgMasteryScore: number
    efalLearnersSupported: number
  }
  infrastructure: {
    amplifyBackendConfigured: boolean
    bedrockRegion: string
    configuredModels: Array<{ id: string; label: string }>
    s3Configured: boolean
    rlsProtectedTables: string[]
  }
}

interface AdminDashboardProps {
  activeView: 'calibration' | 'users'
  currentUserId: string
}

export function AdminDashboard({ activeView, currentUserId }: AdminDashboardProps) {
  const [data, setData] = useState<AdminOverviewPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savingUserId, setSavingUserId] = useState<string | null>(null)
  const [savedUserId, setSavedUserId] = useState<string | null>(null)

  async function loadOverview() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/overview')
      const payload = (await res.json()) as AdminOverviewPayload & { error?: string }
      if (!res.ok || !payload.calibration) {
        setError(payload.error || 'Could not load admin telemetry.')
        return
      }
      setData(payload)
    } catch {
      setError('Failed to reach admin overview endpoint.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadOverview()
  }, [])

  async function handleRoleChange(userId: string, nextRole: UserRole) {
    setSavingUserId(userId)
    setSavedUserId(null)
    setError(null)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role: nextRole }),
      })
      const payload = (await res.json()) as { user?: UserProfile; error?: string }
      if (!res.ok || !payload.user) {
        setError(payload.error || 'Could not update role.')
        return
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              users: prev.users.map((u) => (u.id === userId ? payload.user! : u)),
            }
          : prev
      )
      setSavedUserId(userId)
      setTimeout(() => setSavedUserId(null), 2000)
    } finally {
      setSavingUserId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center border border-[#E4DDD0] bg-[#FDFCF9] py-20 text-sm text-[#55625D]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#154D38]" />
        Loading Bedrock Calibration &amp; Governance Telemetry...
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] p-5 text-sm text-[#7D2222]">{error}</div>
    )
  }

  if (!data) return null

  const { calibration, users, totals, infrastructure } = data

  if (activeView === 'users') {
    return (
      <div className="space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B86B1A]">
              District Governance
            </p>
            <h1 className="mt-1 font-editorial text-3xl font-medium text-[#11241E]">
              Users &amp; Role Directory
            </h1>
            <p className="mt-1 text-sm text-[#55625D]">
              Manage Learner, Teacher, and Admin permissions stored in Amplify PostgreSQL 17.
            </p>
          </div>
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 border border-[#D7CFC0] bg-[#FDFCF9] px-3.5 py-2 text-xs font-semibold text-[#141D1A] hover:bg-[#F3EFE6]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </header>

        {error && (
          <div className="border-l-2 border-[#9F2B2B] bg-[#FAF0EE] px-4 py-2.5 text-xs text-[#7D2222]">{error}</div>
        )}

        <div className="overflow-x-auto border border-[#E4DDD0] bg-[#FDFCF9]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E4DDD0] bg-[#F6F3EC] font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-4 py-3">School / District</th>
                <th className="px-4 py-3">Home Language</th>
                <th className="px-5 py-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              {users.map((u) => {
                const isSelf = u.id === currentUserId
                return (
                  <tr key={u.id} className="hover:bg-[#F9F7F2]">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#11241E]">
                        {u.display_name}
                        {isSelf && (
                          <span className="ml-2 font-mono text-[10px] uppercase text-[#154D38]">(You)</span>
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-[#83908B]">{u.id.slice(0, 14)}…</div>
                    </td>
                    <td className="px-4 py-3.5 text-[#4C5954]">{u.school_name}</td>
                    <td className="px-4 py-3.5 text-[#4C5954]">{u.home_language}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <select
                          disabled={isSelf || savingUserId === u.id}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                          className="border border-[#D7CFC0] bg-white px-2.5 py-1.5 text-xs font-semibold capitalize text-[#141D1A] outline-none focus:border-[#154D38] disabled:opacity-60"
                        >
                          <option value="learner">Learner</option>
                          <option value="teacher">Teacher</option>
                          <option value="admin">Admin</option>
                        </select>
                        {savingUserId === u.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#154D38]" />}
                        {savedUserId === u.id && <Check className="h-3.5 w-3.5 text-[#154D38]" />}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Security & RLS Posture */}
        <section className="border border-[#E4DDD0] bg-[#FDFCF9] p-6">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#154D38]">
            <ShieldCheck className="h-4 w-4" />
            PostgreSQL 17 Row Level Security &amp; Infrastructure Posture
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <PostureItem
              label="Amplify Backend"
              value={infrastructure.amplifyBackendConfigured ? 'Aurora PostgreSQL 17 · Ready' : 'Not Connected'}
              sub="Owner-only RLS enforced via (select auth.uid())"
            />
            <PostureItem
              label="Protected Tables"
              value={`${infrastructure.rlsProtectedTables.length} Private Tables`}
              sub={infrastructure.rlsProtectedTables.join(', ')}
            />
            <PostureItem
              label="Curriculum Footprint"
              value={`${totals.objectives} Objectives (${totals.customObjectives} Custom)`}
              sub={`${totals.topics} CAPS topics · ${totals.quizSessions} NSC drills saved`}
            />
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4DDD0] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B86B1A]">
            Amazon Bedrock · {infrastructure.bedrockRegion}
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-medium text-[#11241E]">
            3-Model Assessor Calibration Lab
          </h1>
          <p className="mt-1 text-sm text-[#55625D]">
            Live agreement rates, seat-rotation balance, latency, and unit economics across all graded Socratic
            submissions.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 border border-[#D7CFC0] bg-[#FDFCF9] px-3.5 py-2 text-xs font-semibold text-[#141D1A] hover:bg-[#F3EFE6]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Telemetry
        </button>
      </header>

      {/* Editorial KPI Strip */}
      <div className="grid divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#FDFCF9] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <StatBlock
          label="Inter-Model Agreement"
          value={`${calibration.agreementRatePct}%`}
          sub={`${calibration.unanimousCount} unanimous · ${calibration.adjustedCount} adjusted`}
        />
        <StatBlock
          label="Mean Score Spread"
          value={`${calibration.avgScoreSpread} pts`}
          sub="Max minus min across 3 seats"
        />
        <StatBlock
          label="Avg Cost / Graded Answer"
          value={`$${calibration.avgCostPerAttemptUsd.toFixed(4)}`}
          sub={`Total logged: $${calibration.totalSpendUsd.toFixed(4)}`}
        />
        <StatBlock
          label="40-Learner Class / Month"
          value={`$${calibration.projectedClassMonthlyUsd.toFixed(2)}`}
          sub="$0 Amplify Basic + 1,000 Bedrock grades"
        />
      </div>

      {/* Per-Model Calibration Table */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-editorial text-xl font-medium text-[#11241E]">
            Foundation Model Seat Balance &amp; Calibration
          </h2>
          <span className="font-mono text-[11px] text-[#6B7873]">
            Scoped IAM · Zero Static Credentials
          </span>
        </div>

        <div className="overflow-x-auto border border-[#E4DDD0] bg-[#FDFCF9]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E4DDD0] bg-[#F6F3EC] font-mono text-[10px] uppercase tracking-wider text-[#55625D]">
              <tr>
                <th className="px-5 py-3">Model</th>
                <th className="px-4 py-3">Total Runs</th>
                <th className="px-4 py-3">Seat Rotation (M / R / F)</th>
                <th className="px-4 py-3">Avg Score</th>
                <th className="px-4 py-3">Avg Latency</th>
                <th className="px-5 py-3">Fallbacks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              {calibration.models.map((m) => (
                <tr key={m.modelId} className="hover:bg-[#F9F7F2]">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#11241E]">{m.modelLabel}</div>
                    <div className="font-mono text-[10px] text-[#83908B]">{m.modelId}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-semibold text-[#141D1A]">{m.invocations}</td>
                  <td className="px-4 py-3.5 font-mono text-[#4C5954]">
                    {m.markerCount} · {m.reviewerCount} · {m.finaliserCount}
                  </td>
                  <td className="px-4 py-3.5 font-mono font-semibold text-[#154D38]">{m.avgScore}%</td>
                  <td className="px-4 py-3.5 font-mono text-[#4C5954]">
                    {m.avgLatencyMs > 0 ? `${m.avgLatencyMs}ms` : '—'}
                  </td>
                  <td className="px-5 py-3.5 font-mono">
                    <span className={m.fallbackCount > 0 ? 'font-semibold text-[#B86B1A]' : 'text-[#6B7873]'}>
                      {m.fallbackCount}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Consensus Audit Ledger */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl font-medium text-[#11241E]">
          Recent 3-Stage Consensus Ledger
        </h2>
        <div className="divide-y divide-[#E4DDD0] border border-[#E4DDD0] bg-[#FDFCF9]">
          {calibration.recentAudits.length === 0 ? (
            <p className="p-5 text-xs text-[#6B7873]">No audited attempts recorded yet.</p>
          ) : (
            calibration.recentAudits.map((row) => (
              <div key={row.attemptId} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-[#11241E]">{row.objectiveTitle}</span>
                    <span
                      className={`font-mono text-[10px] uppercase tracking-wider ${
                        row.agreement === 'unanimous' ? 'text-[#154D38]' : 'text-[#B86B1A]'
                      }`}
                    >
                      {row.agreement.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-4 font-mono text-[11px] text-[#55625D]">
                    {row.stages.map((s, idx) => (
                      <span key={idx}>
                        {s.role[0].toUpperCase()}: {s.modelLabel} <strong>{s.score}%</strong>
                        {s.latencyMs > 0 ? ` (${s.latencyMs}ms)` : ''}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-sm font-semibold text-[#11241E]">{row.finalScore}%</div>
                  <div className="text-[10px] text-[#83908B]">
                    spread {row.spread} · ${row.estimatedCostUsd.toFixed(4)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}

function StatBlock({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="p-5">
      <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B7873]">{label}</div>
      <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-[#11241E]">{value}</div>
      <div className="mt-1 text-[11px] text-[#55625D]">{sub}</div>
    </div>
  )
}

function PostureItem({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="border-t border-[#E4DDD0] pt-3">
      <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B7873]">{label}</div>
      <div className="mt-1 text-sm font-semibold text-[#11241E]">{value}</div>
      <div className="mt-0.5 text-xs text-[#55625D]">{sub}</div>
    </div>
  )
}
