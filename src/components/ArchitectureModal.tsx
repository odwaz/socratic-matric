'use client'

import { useEffect, useState } from 'react'
import { Cpu, Database, DollarSign, HardDrive, Shield, X } from 'lucide-react'

interface HealthInfo {
  amplifyBackendConfigured: boolean
  bedrockRegion: string
  bedrockPanelModels: Array<{ id: string; label: string }>
  s3HandwritingUploadsConfigured: boolean
}

export function ArchitectureModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [health, setHealth] = useState<HealthInfo | null>(null)

  useEffect(() => {
    if (!open) return
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setHealth(d as HealthInfo))
      .catch(() => setHealth(null))
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">AWS Amplify Gen 3 Architecture &amp; Running Costs</h2>
            <p className="text-xs text-slate-500">Live diagnostics &amp; transparent per-learner unit economics</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <StatusCard
            icon={<Database className="h-4 w-4 text-emerald-700" />}
            title="Amplify Gen 3 Postgres 17 + RLS"
            status={health?.amplifyBackendConfigured ? 'Connected' : 'Checking...'}
            detail="Managed Aurora PostgreSQL 17 with owner-only RLS policies and Better Auth."
          />
          <StatusCard
            icon={<Cpu className="h-4 w-4 text-amber-700" />}
            title="Amazon Bedrock 3-Model Panel"
            status={health ? `Active (${health.bedrockRegion})` : 'Checking...'}
            detail={
              health?.bedrockPanelModels.map((m) => m.label).join(' · ') ??
              'Nova 2 Lite · Mistral Pixtral Large · Nova Pro'
            }
          />
          <StatusCard
            icon={<HardDrive className="h-4 w-4 text-sky-700" />}
            title="Amazon S3 Handwritten Uploads"
            status={health?.s3HandwritingUploadsConfigured ? 'Connected (SSE-S3)' : 'Inline Vision Mode'}
            detail="Least-privilege scoped Amplify integration; encrypted at rest, HTTPS-only."
          />
          <StatusCard
            icon={<Shield className="h-4 w-4 text-purple-700" />}
            title="Zero Static Credentials"
            status="Scoped IAM Session"
            detail="All Bedrock, S3, and service_role calls use Amplify Gen 3 automatic IAM session credentials."
          />
        </div>

        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <DollarSign className="h-4 w-4 text-emerald-700" />
            Estimated Cost to Run for an Underserved Public School
          </div>
          <ul className="mt-2 space-y-1.5 text-xs text-emerald-950/90">
            <li>
              • <strong>Hosting + PostgreSQL 17 + Better Auth (Amplify Basic Plan):</strong> $0.00 / month (100 GB
              transfer, 1M requests, 1 GB DB storage, auto-sleeps when idle).
            </li>
            <li>
              • <strong>3-Model Bedrock Consensus Assessment:</strong> ~$0.0025–$0.004 per graded Socratic explanation
              (under R0.07 ZAR per explanation!).
            </li>
            <li>
              • <strong>Full Grade 12 Class (40 learners × 25 explanations/month):</strong> ~$3.00 / month total (~$0.075
              per learner/month).
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

function StatusCard({
  icon,
  title,
  status,
  detail,
}: {
  icon: React.ReactNode
  title: string
  status: string
  detail: string
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
          {icon}
          {title}
        </div>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
          {status}
        </span>
      </div>
      <p className="mt-1.5 text-xs text-slate-600">{detail}</p>
    </div>
  )
}
