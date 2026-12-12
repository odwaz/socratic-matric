'use client'

import { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { DiagramKind } from '@/lib/lesson-content'
import { MathText } from './MathText'

interface InteractiveDiagramProps {
  kind: DiagramKind
  caption: string
}

export function InteractiveDiagram({ kind, caption }: InteractiveDiagramProps) {
  return (
    <div className="border border-[#DDD5C5] bg-[#FAF8F3] p-4 sm:p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-[#E4DDD0] pb-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#154D38]">
          Interactive Visual Lab
        </span>
        <span className="font-mono text-[10px] text-[#83908B]">Adjust controls to explore</span>
      </div>

      {kind === 'geom-convergence' && <GeomConvergenceLab />}
      {kind === 'quad-pattern' && <QuadPatternLab />}
      {kind === 'first-principles' && <FirstPrinciplesLab />}
      {kind === 'cubic-inflection' && <CubicInflectionLab />}
      {kind === 'trig-restrictions' && <TrigRestrictionsLab />}
      {kind === 'trig-compound' && <TrigCompoundLab />}
      {kind === 'vpm-projectile' && <VpmProjectileLab />}
      {kind === 'impulse-airbag' && <ImpulseAirbagLab />}
      {kind === 'inelastic-collision' && <InelasticCollisionLab />}
      {kind === 'inclined-fbd' && <InclinedFbdLab />}
      {kind === 'dynamic-equilibrium' && <EquilibriumLab initialStress="none" />}
      {kind === 'le-chatelier-temp' && <EquilibriumLab initialStress="heat" />}

      <p className="mt-3 border-t border-[#E4DDD0] pt-2.5 text-xs text-[#55625D]">
        <MathText text={caption} />
      </p>
    </div>
  )
}

/* 1. Infinite Geometric Series Convergence Lab */
function GeomConvergenceLab() {
  const [r, setR] = useState(0.5)
  const a = 12
  const nMax = 10
  const converges = Math.abs(r) < 1
  const sInf = converges ? a / (1 - r) : null

  const sums: number[] = []
  let running = 0
  for (let i = 0; i < nMax; i++) {
    running += a * Math.pow(r, i)
    sums.push(running)
  }

  const maxAbs = Math.max(30, ...sums.map((v) => Math.abs(v)), sInf ? Math.abs(sInf) : 0)
  const cap = Math.min(maxAbs, 80)
  const W = 520
  const H = 185
  const padL = 42
  const padR = 20
  const padT = 18
  const padB = 26
  const innerW = W - padL - padR
  const innerH = H - padT - padB
  const toX = (i: number) => padL + (i / (nMax - 1)) * innerW
  const toY = (val: number) => {
    const clamped = Math.max(-cap * 0.25, Math.min(cap, val))
    return padT + innerH - ((clamped + cap * 0.25) / (cap * 1.25)) * innerH
  }

  const path = sums.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`).join(' ')

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-xs font-medium text-[#141D1A]">
          <span className="font-mono">r = {r.toFixed(2)}</span>
          <input
            type="range"
            min={-1.25}
            max={1.25}
            step={0.05}
            value={r}
            onChange={(e) => setR(Number(e.target.value))}
            className="w-44 accent-[#154D38]"
          />
        </label>
        <div className="font-mono text-xs font-semibold">
          {converges ? (
            <span className="text-[#154D38]">CONVERGES · S∞ = {sInf!.toFixed(2)}</span>
          ) : (
            <span className="text-[#9F2B2B]">DIVERGES · |r| ≥ 1 (no finite limit)</span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <line x1={padL} y1={toY(0)} x2={W - padR} y2={toY(0)} stroke="#C9C0B0" strokeWidth="1" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#C9C0B0" strokeWidth="1" />
        {sInf !== null && sInf <= cap && (
          <>
            <line
              x1={padL}
              y1={toY(sInf)}
              x2={W - padR}
              y2={toY(sInf)}
              stroke="#154D38"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text x={W - padR} y={toY(sInf) - 5} textAnchor="end" className="fill-[#154D38] font-mono text-[10px]">
              Limit S∞ = {sInf.toFixed(1)}
            </text>
          </>
        )}
        <path d={path} fill="none" stroke={converges ? '#154D38' : '#9F2B2B'} strokeWidth="2.2" />
        {sums.map((v, i) => (
          <g key={i}>
            <circle cx={toX(i)} cy={toY(v)} r="3.5" fill={converges ? '#154D38' : '#9F2B2B'} />
            <text x={toX(i)} y={H - 8} textAnchor="middle" className="fill-[#83908B] font-mono text-[9px]">
              S{i + 1}
            </text>
          </g>
        ))}
        <text x={padL - 6} y={toY(0) + 3} textAnchor="end" className="fill-[#83908B] font-mono text-[9px]">
          0
        </text>
      </svg>
    </div>
  )
}

/* 2. Quadratic Pattern Constant Second Difference Lab */
function QuadPatternLab() {
  const [a, setA] = useState(2)
  const b = 1
  const c = 0
  const terms = [1, 2, 3, 4, 5].map((n) => a * n * n + b * n + c)
  const d1 = terms.slice(1).map((t, i) => t - terms[i])
  const d2 = d1.slice(1).map((d, i) => d - d1[i])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-xs font-medium">
          <span className="font-mono">Coefficient a = {a}</span>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-36 accent-[#154D38]"
          />
        </label>
        <span className="font-mono text-xs font-semibold text-[#154D38]">
          Tₙ = {a}n² + n · Second difference = 2a = {2 * a}
        </span>
      </div>

      <div className="grid gap-2 text-center font-mono text-xs">
        <div className="grid grid-cols-5 gap-2">
          {terms.map((t, i) => (
            <div key={i} className="border border-[#DDD5C5] bg-white py-2">
              <div className="text-[9px] text-[#83908B]">T{i + 1}</div>
              <div className="text-sm font-semibold text-[#11241E]">{t}</div>
            </div>
          ))}
        </div>
        <div className="mx-6 grid grid-cols-4 gap-2">
          {d1.map((d, i) => (
            <div key={i} className="border border-[#E4DDD0] bg-[#FAF5EA] py-1.5 text-[#8C5011]">
              <div className="text-[9px]">1st diff</div>
              <div className="font-semibold">+{d}</div>
            </div>
          ))}
        </div>
        <div className="mx-12 grid grid-cols-3 gap-2">
          {d2.map((d, i) => (
            <div key={i} className="border border-[#154D38] bg-[#EEF5F1] py-1.5 text-[#154D38]">
              <div className="text-[9px]">2nd diff (2a)</div>
              <div className="font-bold">+{d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* 3. First Principles Limit Explorer (Secant -> Tangent on f(x) = x^2) */
function FirstPrinciplesLab() {
  const [h, setH] = useState(1.2)
  const x0 = 1
  const y0 = x0 * x0
  const x1 = x0 + h
  const y1 = x1 * x1
  const secantSlope = (y1 - y0) / h
  const tangentSlope = 2 * x0

  const W = 520
  const H = 195
  const toX = (x: number) => 55 + ((x + 0.4) / 3.6) * (W - 80)
  const toY = (y: number) => H - 24 - (y / 9.5) * (H - 40)

  const curvePts: string[] = []
  for (let x = -0.3; x <= 3.05; x += 0.08) {
    curvePts.push(`${curvePts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(x * x).toFixed(1)}`)
  }

  // Tangent line at x=1: y = 2(x - 1) + 1
  const tanY = (x: number) => tangentSlope * (x - x0) + y0
  // Secant line through (x0, y0) and (x1, y1)
  const secY = (x: number) => secantSlope * (x - x0) + y0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-xs font-medium">
          <span className="font-mono">h = {h.toFixed(2)}</span>
          <input
            type="range"
            min={0.05}
            max={1.8}
            step={0.05}
            value={h}
            onChange={(e) => setH(Number(e.target.value))}
            className="w-40 accent-[#154D38]"
          />
        </label>
        <div className="flex gap-4 font-mono text-xs">
          <span className="text-[#B86B1A]">Secant = {secantSlope.toFixed(2)}</span>
          <span className="font-semibold text-[#154D38]">Exact f&apos;(1) = {tangentSlope.toFixed(2)}</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <line x1={40} y1={toY(0)} x2={W - 15} y2={toY(0)} stroke="#C9C0B0" />
        <line x1={toX(0)} y1={10} x2={toX(0)} y2={H - 12} stroke="#C9C0B0" />

        {/* Curve y = x^2 */}
        <path d={curvePts.join(' ')} fill="none" stroke="#11241E" strokeWidth="2.2" />

        {/* Exact Tangent Line */}
        <line
          x1={toX(0)}
          y1={toY(tanY(0))}
          x2={toX(2.9)}
          y2={toY(tanY(2.9))}
          stroke="#154D38"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />

        {/* Dynamic Secant Line */}
        <line
          x1={toX(0.1)}
          y1={toY(secY(0.1))}
          x2={toX(2.9)}
          y2={toY(secY(2.9))}
          stroke="#B86B1A"
          strokeWidth="2"
        />

        {/* Rise/run triangle */}
        <line x1={toX(x0)} y1={toY(y0)} x2={toX(x1)} y2={toY(y0)} stroke="#B86B1A" strokeDasharray="2 2" />
        <line x1={toX(x1)} y1={toY(y0)} x2={toX(x1)} y2={toY(y1)} stroke="#B86B1A" strokeDasharray="2 2" />

        <circle cx={toX(x0)} cy={toY(y0)} r="4.5" fill="#154D38" />
        <circle cx={toX(x1)} cy={toY(y1)} r="4.5" fill="#B86B1A" />
        <text x={toX(x0) - 8} y={toY(y0) - 8} textAnchor="end" className="fill-[#154D38] font-mono text-[10px]">
          (1, 1)
        </text>
        <text x={toX(x1) + 8} y={toY(y1) - 4} className="fill-[#B86B1A] font-mono text-[10px]">
          (1+h, (1+h)²)
        </text>
      </svg>
    </div>
  )
}

/* 4. Cubic Turning Point vs Stationary Point of Inflection Lab */
function CubicInflectionLab() {
  const [curve, setCurve] = useState<'inflection' | 'turning'>('inflection')
  const [xVal, setXVal] = useState(2.0)

  const f = (x: number) => (curve === 'inflection' ? Math.pow(x - 2, 3) : 0.6 * Math.pow(x - 2, 3) - 1.8 * (x - 2))
  const fp = (x: number) => (curve === 'inflection' ? 3 * Math.pow(x - 2, 2) : 1.8 * Math.pow(x - 2, 2) - 1.8)
  const fpp = (x: number) => (curve === 'inflection' ? 6 * (x - 2) : 3.6 * (x - 2))

  const y = f(xVal)
  const slope = fp(xVal)
  const conc = fpp(xVal)

  const W = 520
  const H = 185
  const toX = (x: number) => 45 + ((x - 0) / 4) * (W - 70)
  const toY = (yv: number) => H / 2 - (yv / 9) * (H / 2 - 18)

  const pts: string[] = []
  for (let x = 0.2; x <= 3.8; x += 0.05) {
    pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(x).toFixed(1)} ${toY(f(x)).toFixed(1)}`)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setCurve('inflection')
              setXVal(2)
            }}
            className={`border px-2.5 py-1 font-mono text-[11px] ${
              curve === 'inflection'
                ? 'border-[#154D38] bg-[#154D38] text-white'
                : 'border-[#D7CFC0] bg-white text-[#4C5954]'
            }`}
          >
            f(x) = (x - 2)³ (Inflection)
          </button>
          <button
            type="button"
            onClick={() => {
              setCurve('turning')
              setXVal(3)
            }}
            className={`border px-2.5 py-1 font-mono text-[11px] ${
              curve === 'turning'
                ? 'border-[#154D38] bg-[#154D38] text-white'
                : 'border-[#D7CFC0] bg-white text-[#4C5954]'
            }`}
          >
            Cubic with Max &amp; Min
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs">
          <span className="font-mono">x = {xVal.toFixed(1)}</span>
          <input
            type="range"
            min={0.5}
            max={3.5}
            step={0.1}
            value={xVal}
            onChange={(e) => setXVal(Number(e.target.value))}
            className="w-28 accent-[#154D38]"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-4 font-mono text-[11px]">
        <span>f&apos;(x) = <strong>{slope.toFixed(2)}</strong></span>
        <span>f&apos;&apos;(x) = <strong>{conc.toFixed(2)}</strong></span>
        <span className="font-semibold text-[#154D38]">
          {Math.abs(slope) < 0.08 && Math.abs(conc) < 0.08
            ? 'Stationary Point of Inflection (no turning point!)'
            : Math.abs(slope) < 0.08 && conc > 0
              ? 'Local Minimum (concave up)'
              : Math.abs(slope) < 0.08 && conc < 0
                ? 'Local Maximum (concave down)'
                : conc > 0
                  ? 'Concave Up (∪)'
                  : 'Concave Down (∩)'}
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <line x1={30} y1={toY(0)} x2={W - 20} y2={toY(0)} stroke="#C9C0B0" />
        <path d={pts.join(' ')} fill="none" stroke="#11241E" strokeWidth="2.2" />
        <line
          x1={toX(xVal - 0.55)}
          y1={toY(y - slope * 0.55)}
          x2={toX(xVal + 0.55)}
          y2={toY(y + slope * 0.55)}
          stroke="#B86B1A"
          strokeWidth="2"
        />
        <circle cx={toX(xVal)} cy={toY(y)} r="5" fill="#154D38" />
      </svg>
    </div>
  )
}

/* 5. Trig Restrictions & tan(theta) Asymptote Lab */
function TrigRestrictionsLab() {
  const [deg, setDeg] = useState(90)
  const rad = (deg * Math.PI) / 180
  const cosV = Math.cos(rad)
  const sinV = Math.sin(rad)
  const isUndefined = Math.abs(cosV) < 0.04

  const W = 520
  const H = 175
  const toX = (d: number) => 40 + (d / 360) * (W - 65)
  const toY = (v: number) => H / 2 - v * (H / 2 - 22)

  const sinPath: string[] = []
  const cosPath: string[] = []
  for (let d = 0; d <= 360; d += 4) {
    const r = (d * Math.PI) / 180
    sinPath.push(`${d === 0 ? 'M' : 'L'} ${toX(d).toFixed(1)} ${toY(Math.sin(r)).toFixed(1)}`)
    cosPath.push(`${d === 0 ? 'M' : 'L'} ${toX(d).toFixed(1)} ${toY(Math.cos(r)).toFixed(1)}`)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-xs font-medium">
          <span className="font-mono">θ = {deg}°</span>
          <input
            type="range"
            min={0}
            max={360}
            step={5}
            value={deg}
            onChange={(e) => setDeg(Number(e.target.value))}
            className="w-44 accent-[#154D38]"
          />
        </label>
        <div className="font-mono text-xs">
          cos({deg}°) = <strong>{cosV.toFixed(2)}</strong> ·{' '}
          {isUndefined ? (
            <span className="font-bold text-[#9F2B2B]">tan({deg}°) UNDEFINED (÷ 0!)</span>
          ) : (
            <span className="text-[#154D38]">tan({deg}°) = {(sinV / cosV).toFixed(2)}</span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <line x1={40} y1={toY(0)} x2={W - 25} y2={toY(0)} stroke="#C9C0B0" />
        {[90, 270].map((a) => (
          <g key={a}>
            <line
              x1={toX(a)}
              y1={14}
              x2={toX(a)}
              y2={H - 18}
              stroke="#9F2B2B"
              strokeWidth="1.4"
              strokeDasharray="4 3"
            />
            <text x={toX(a)} y={H - 4} textAnchor="middle" className="fill-[#9F2B2B] font-mono text-[9px]">
              {a}° (undef)
            </text>
          </g>
        ))}
        <path d={sinPath.join(' ')} fill="none" stroke="#154D38" strokeWidth="2" />
        <path d={cosPath.join(' ')} fill="none" stroke="#B86B1A" strokeWidth="1.8" strokeDasharray="4 3" />
        <line x1={toX(deg)} y1={14} x2={toX(deg)} y2={H - 18} stroke="#11241E" strokeWidth="1" />
        <circle
          cx={toX(deg)}
          cy={toY(sinV)}
          r="5"
          fill={isUndefined ? '#FDFCF9' : '#154D38'}
          stroke={isUndefined ? '#9F2B2B' : '#154D38'}
          strokeWidth="2"
        />
        <text x={W - 25} y={24} textAnchor="end" className="fill-[#154D38] font-mono text-[10px]">
          — sin(θ)
        </text>
        <text x={W - 25} y={38} textAnchor="end" className="fill-[#B86B1A] font-mono text-[10px]">
          -- cos(θ)
        </text>
      </svg>
    </div>
  )
}

/* 6. Compound Angle Disprover: sin(A+B) vs sin(A)+sin(B) */
function TrigCompoundLab() {
  const [A, setA] = useState(30)
  const [B, setB] = useState(60)
  const trueVal = Math.sin(((A + B) * Math.PI) / 180)
  const bogusVal = Math.sin((A * Math.PI) / 180) + Math.sin((B * Math.PI) / 180)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-6 text-xs">
        <label className="flex items-center gap-2 font-mono">
          A = {A}°
          <input type="range" min={10} max={80} step={5} value={A} onChange={(e) => setA(Number(e.target.value))} className="w-28 accent-[#154D38]" />
        </label>
        <label className="flex items-center gap-2 font-mono">
          B = {B}°
          <input type="range" min={10} max={80} step={5} value={B} onChange={(e) => setB(Number(e.target.value))} className="w-28 accent-[#154D38]" />
        </label>
      </div>

      <div className="space-y-2.5 font-mono text-xs">
        <div>
          <div className="flex justify-between">
            <span className="font-semibold text-[#154D38]">True sin({A}° + {B}°) = sin({A + B}°)</span>
            <span className="font-bold text-[#154D38]">{trueVal.toFixed(3)}</span>
          </div>
          <div className="relative mt-1 h-4 bg-[#EAE4D8]">
            <div className="h-full bg-[#154D38]" style={{ width: `${Math.max(0, (trueVal / 2) * 100)}%` }} />
            <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-[#11241E]" title="Maximum possible sine = 1.0" />
          </div>
        </div>
        <div>
          <div className="flex justify-between">
            <span className="font-semibold text-[#9F2B2B]">Invalid sin({A}°) + sin({B}°)</span>
            <span className="font-bold text-[#9F2B2B]">
              {bogusVal.toFixed(3)} {bogusVal > 1 ? '(> 1 IMPOSSIBLE for sine!)' : ''}
            </span>
          </div>
          <div className="relative mt-1 h-4 bg-[#EAE4D8]">
            <div className="h-full bg-[#9F2B2B]" style={{ width: `${Math.min(100, (bogusVal / 2) * 100)}%` }} />
            <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-[#11241E]" />
          </div>
        </div>
        <div className="text-center text-[10px] text-[#6B7873]">Dashed center line = 1.000 (upper bound of sine)</div>
      </div>
    </div>
  )
}

/* 7. Vertical Projectile Motion Interactive Simulator (Animated Ball + Velocity/Gravity Vectors + v-t Graph) */
function VpmProjectileLab() {
  const [t, setT] = useState(2.0) // Starts right at maximum height so the key insight pops immediately!
  const [playing, setPlaying] = useState(false)
  const vi = 19.6
  const g = 9.8
  const y = Math.max(0, vi * t - 0.5 * g * t * t)
  const v = vi - g * t
  const atTop = Math.abs(t - 2.0) < 0.08

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      setT((prev) => {
        const next = Number((prev + 0.05).toFixed(2))
        return next > 4.0 ? 0 : next
      })
    }, 60)
    return () => clearInterval(id)
  }, [playing])

  const ballY = 160 - (y / 21) * 130
  const velArrowLen = (v / 19.6) * 42

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 bg-[#11241E] px-3 py-1.5 font-mono text-[11px] text-[#FDFCF9] hover:bg-[#154D38]"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {playing ? 'Pause' : 'Animate Throw'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false)
              setT(2.0)
            }}
            className="border border-[#D7CFC0] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#141D1A] hover:bg-[#F3EFE6]"
          >
            Jump to Max Height (t = 2.0s)
          </button>
        </div>

        <label className="flex items-center gap-2 font-mono text-xs">
          t = {t.toFixed(2)}s
          <input
            type="range"
            min={0}
            max={4.0}
            step={0.05}
            value={t}
            onChange={(e) => {
              setPlaying(false)
              setT(Number(e.target.value))
            }}
            className="w-32 accent-[#154D38]"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Physical Motion + Force/Velocity Vectors */}
        <svg viewBox="0 0 240 185" className="w-full border border-[#E4DDD0] bg-white">
          <line x1={25} y1={165} x2={215} y2={165} stroke="#11241E" strokeWidth="1.5" />
          <text x={30} y={24} className="fill-[#55625D] font-mono text-[10px]">
            Height y = {y.toFixed(1)} m
          </text>
          <text x={30} y={38} className="fill-[#154D38] font-mono text-[10px] font-semibold">
            v = {v.toFixed(1)} m/s {atTop ? '(ZERO!)' : ''}
          </text>
          <text x={30} y={52} className="fill-[#9F2B2B] font-mono text-[10px] font-semibold">
            a = -9.8 m/s² (CONSTANT ↓)
          </text>

          {/* Dashed trajectory guide */}
          <line x1={120} y1={32} x2={120} y2={165} stroke="#E4DDD0" strokeDasharray="3 3" />

          {/* Constant downward gravity arrow g (always full length!) */}
          <line x1={142} y1={ballY} x2={142} y2={ballY + 34} stroke="#9F2B2B" strokeWidth="2.5" />
          <polygon points={`138,${ballY + 30} 146,${ballY + 30} 142,${ballY + 38}`} fill="#9F2B2B" />
          <text x={150} y={ballY + 24} className="fill-[#9F2B2B] font-mono text-[9px] font-bold">
            g = 9.8↓
          </text>

          {/* Dynamic velocity arrow v */}
          {Math.abs(velArrowLen) > 2 && (
            <>
              <line x1={98} y1={ballY} x2={98} y2={ballY - velArrowLen} stroke="#154D38" strokeWidth="2.5" />
              <text x={88} y={ballY - velArrowLen / 2} textAnchor="end" className="fill-[#154D38] font-mono text-[9px] font-bold">
                v
              </text>
            </>
          )}

          {/* Ball */}
          <circle cx={120} cy={ballY} r="9" fill="#11241E" />
          {atTop && (
            <text x={120} y={ballY - 14} textAnchor="middle" className="fill-[#B86B1A] font-mono text-[9px] font-bold">
              MAX HEIGHT: v=0, g≠0
            </text>
          )}
        </svg>

        {/* Synced Velocity-Time Graph */}
        <svg viewBox="0 0 240 185" className="w-full border border-[#E4DDD0] bg-white">
          <text x={16} y={18} className="fill-[#55625D] font-mono text-[10px]">
            Velocity–Time Graph (slope = -9.8)
          </text>
          <line x1={32} y1={95} x2={220} y2={95} stroke="#C9C0B0" strokeWidth="1" />
          <line x1={32} y1={28} x2={32} y2={165} stroke="#C9C0B0" strokeWidth="1" />
          <line x1={32} y1={35} x2={212} y2={155} stroke="#154D38" strokeWidth="2.2" />
          <circle cx={32 + (t / 4) * 180} cy={95 - (v / 19.6) * 60} r="5" fill="#9F2B2B" />
          <text x={122} y={108} textAnchor="middle" className="fill-[#83908B] font-mono text-[9px]">
            t = 2.0s (v crosses 0)
          </text>
          <text x={28} y={38} textAnchor="end" className="fill-[#83908B] font-mono text-[8px]">
            +19.6
          </text>
          <text x={28} y={158} textAnchor="end" className="fill-[#83908B] font-mono text-[8px]">
            -19.6
          </text>
        </svg>
      </div>
    </div>
  )
}

/* 8. Impulse-Momentum Airbag F-t Constant-Area Lab */
function ImpulseAirbagLab() {
  const [dt, setDt] = useState(0.2)
  const dp = 1400 // kg.m/s constant
  const fAvg = dp / dt

  const W = 520
  const H = 170
  const barW = Math.min(380, (dt / 0.45) * 380)
  const barH = Math.min(115, (fAvg / 30000) * 115)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-xs font-medium">
          <span className="font-mono">Contact time Δt = {dt.toFixed(2)}s</span>
          <input
            type="range"
            min={0.05}
            max={0.45}
            step={0.05}
            value={dt}
            onChange={(e) => setDt(Number(e.target.value))}
            className="w-40 accent-[#154D38]"
          />
        </label>
        <div className="font-mono text-xs">
          Δp = <strong>1 400 N·s (FIXED)</strong> · Fₙₑₜ ={' '}
          <strong className={fAvg > 12000 ? 'text-[#9F2B2B]' : 'text-[#154D38]'}>
            {Math.round(fAvg).toLocaleString()} N
          </strong>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full border border-[#E4DDD0] bg-white">
        <line x1={55} y1={140} x2={495} y2={140} stroke="#11241E" />
        <line x1={55} y1={18} x2={55} y2={140} stroke="#11241E" />
        <rect
          x={65}
          y={140 - barH}
          width={barW}
          height={barH}
          fill={fAvg > 12000 ? '#FAF0EE' : '#EEF5F1'}
          stroke={fAvg > 12000 ? '#9F2B2B' : '#154D38'}
          strokeWidth="2"
        />
        <text x={65 + barW / 2} y={140 - barH / 2 + 4} textAnchor="middle" className="fill-[#11241E] font-mono text-[10px] font-semibold">
          Area = Impulse Δp = 1 400 N·s
        </text>
        <text x={50} y={28} textAnchor="end" className="fill-[#6B7873] font-mono text-[9px]">
          Force (N)
        </text>
        <text x={490} y={156} textAnchor="end" className="fill-[#6B7873] font-mono text-[9px]">
          Contact Time Δt (s)
        </text>
      </svg>
    </div>
  )
}

/* 9. Inelastic Collision Momentum vs Kinetic Energy Bar Lab */
function InelasticCollisionLab() {
  const [after, setAfter] = useState(true)
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-[#55625D]">2 kg at 6 m/s hits &amp; sticks to 2 kg at rest</span>
        <button
          type="button"
          onClick={() => setAfter((v) => !v)}
          className="bg-[#11241E] px-3 py-1.5 font-mono text-[11px] text-[#FDFCF9] hover:bg-[#154D38]"
        >
          {after ? 'Show Before Impact' : 'Collide & Stick Together'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 font-mono text-xs">
        <div className="border border-[#E4DDD0] bg-white p-3.5">
          <div className="text-[10px] uppercase text-[#6B7873]">Total Linear Momentum (Σp)</div>
          <div className="mt-1 text-lg font-bold text-[#154D38]">12 kg·m·s⁻¹ (100% CONSERVED)</div>
          <div className="mt-2 h-3 bg-[#EAE4D8]">
            <div className="h-full w-full bg-[#154D38]" />
          </div>
          <div className="mt-1 text-[10px] text-[#55625D]">
            {after ? '(2 + 2 kg) × 3 m/s = 12' : '2 kg × 6 m/s + 0 = 12'}
          </div>
        </div>
        <div className="border border-[#E4DDD0] bg-white p-3.5">
          <div className="text-[10px] uppercase text-[#6B7873]">Total Kinetic Energy (ΣEₖ)</div>
          <div className={`mt-1 text-lg font-bold ${after ? 'text-[#B86B1A]' : 'text-[#154D38]'}`}>
            {after ? '18 J (+ 18 J Heat & Sound)' : '36 J (Initial Kinetic)'}
          </div>
          <div className="mt-2 flex h-3 bg-[#EAE4D8]">
            <div className="h-full bg-[#154D38]" style={{ width: after ? '50%' : '100%' }} />
            {after && <div className="h-full w-1/2 bg-[#B86B1A]" />}
          </div>
          <div className="mt-1 text-[10px] text-[#55625D]">
            {after ? '½(4)(3)² = 18 J kinetic; 18 J transformed' : '½(2)(6)² = 36 J kinetic'}
          </div>
        </div>
      </div>
    </div>
  )
}

/* 10. Inclined Plane Free-Body Diagram + Energy Conversion Lab */
function InclinedFbdLab() {
  const [angle, setAngle] = useState(30)
  const [mu, setMu] = useState(0.2)
  const m = 5
  const g = 9.8
  const d = 4
  const rad = (angle * Math.PI) / 180
  const wg = m * g * Math.sin(rad) * d
  const nForce = m * g * Math.cos(rad)
  const fForce = mu * nForce
  const wf = Math.min(wg, fForce * d)
  const ek = Math.max(0, wg - wf)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-5 text-xs font-mono">
        <label className="flex items-center gap-2">
          Slope θ = {angle}°
          <input type="range" min={15} max={45} step={5} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-28 accent-[#154D38]" />
        </label>
        <label className="flex items-center gap-2">
          Friction μₖ = {mu.toFixed(2)}
          <input type="range" min={0} max={0.45} step={0.05} value={mu} onChange={(e) => setMu(Number(e.target.value))} className="w-28 accent-[#9F2B2B]" />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Crisp Free-Body Diagram on Incline */}
        <svg viewBox="0 0 250 175" className="w-full border border-[#E4DDD0] bg-white">
          <polygon points="25,150 225,150 25,60" fill="#F6F3EC" stroke="#C9C0B0" strokeWidth="1.5" />
          <g transform="translate(115,100) rotate(24)">
            <rect x="-18" y="-14" width="36" height="24" fill="#11241E" />
            {/* Normal Force N (90 deg to slope -> W_N = 0) */}
            <line x1="0" y1="-14" x2="0" y2="-52" stroke="#154D38" strokeWidth="2.2" />
            <text x="6" y="-44" className="fill-[#154D38] font-mono text-[9px] font-bold">N (W=0)</text>
            {/* Gravity parallel downslope */}
            <line x1="18" y1="-2" x2="62" y2="-2" stroke="#11241E" strokeWidth="2.2" />
            <text x="36" y="12" className="fill-[#11241E] font-mono text-[9px] font-bold">mg sinθ</text>
            {/* Friction upslope */}
            {mu > 0 && (
              <>
                <line x1="-18" y1="-2" x2="-52" y2="-2" stroke="#9F2B2B" strokeWidth="2.2" />
                <text x="-52" y="-10" className="fill-[#9F2B2B] font-mono text-[9px] font-bold">fₖ (W&lt;0)</text>
              </>
            )}
          </g>
          <text x={185} y={144} className="fill-[#6B7873] font-mono text-[9px]">θ = {angle}°</text>
        </svg>

        {/* Live Energy Bar Breakdown */}
        <div className="flex flex-col justify-center space-y-2.5 border border-[#E4DDD0] bg-white p-4 font-mono text-xs">
          <div>
            <div className="flex justify-between">
              <span>W_gravity (+ΔEₚ released)</span>
              <strong>+{wg.toFixed(1)} J</strong>
            </div>
            <div className="mt-1 h-2.5 bg-[#EAE4D8]">
              <div className="h-full w-full bg-[#11241E]" />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[#154D38]">
              <span>Final Kinetic Energy (ΔEₖ)</span>
              <strong>{ek.toFixed(1)} J</strong>
            </div>
            <div className="mt-1 h-2.5 bg-[#EAE4D8]">
              <div className="h-full bg-[#154D38]" style={{ width: `${(ek / Math.max(1, wg)) * 100}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[#9F2B2B]">
              <span>Heat Dissipated (|W_f|)</span>
              <strong>{wf.toFixed(1)} J</strong>
            </div>
            <div className="mt-1 h-2.5 bg-[#EAE4D8]">
              <div className="h-full bg-[#9F2B2B]" style={{ width: `${(wf / Math.max(1, wg)) * 100}%` }} />
            </div>
          </div>
          <div className="pt-1 text-[10px] text-[#55625D]">
            W_N = 0 J (90°) · W_net = ΔEₖ = {ek.toFixed(1)} J
          </div>
        </div>
      </div>
    </div>
  )
}

/* 11 & 12. Dynamic Chemical Equilibrium & Le Chatelier Temperature Stress Lab */
function EquilibriumLab({ initialStress }: { initialStress: 'none' | 'heat' }) {
  const [stress, setStress] = useState<'none' | 'heat' | 'cool'>(initialStress)

  // Rate curve coordinates after t=50% stress
  const fwdEndY = stress === 'heat' ? 42 : stress === 'cool' ? 105 : 74
  const fwdJumpY = stress === 'heat' ? 58 : stress === 'cool' ? 88 : 74
  const revJumpY = stress === 'heat' ? 24 : stress === 'cool' ? 124 : 74

  // Concentration curve coordinates after t=50% stress
  const nh3EndY = stress === 'heat' ? 118 : stress === 'cool' ? 46 : 82
  const n2EndY = stress === 'heat' ? 38 : stress === 'cool' ? 98 : 64
  const kcLabel = stress === 'heat' ? 'Kc DECREASES (0.42 → 0.16)' : stress === 'cool' ? 'Kc INCREASES (0.42 → 1.15)' : 'Kc CONSTANT (0.42)'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStress('none')}
            className={`border px-2.5 py-1 font-mono text-[11px] ${
              stress === 'none' ? 'border-[#154D38] bg-[#154D38] text-white' : 'border-[#D7CFC0] bg-white text-[#4C5954]'
            }`}
          >
            <RotateCcw className="mr-1 inline h-3 w-3" />
            Steady Equilibrium
          </button>
          <button
            type="button"
            onClick={() => setStress('heat')}
            className={`border px-2.5 py-1 font-mono text-[11px] ${
              stress === 'heat' ? 'border-[#9F2B2B] bg-[#9F2B2B] text-white' : 'border-[#D7CFC0] bg-white text-[#4C5954]'
            }`}
          >
            Increase Temp (Heat)
          </button>
          <button
            type="button"
            onClick={() => setStress('cool')}
            className={`border px-2.5 py-1 font-mono text-[11px] ${
              stress === 'cool' ? 'border-[#11241E] bg-[#11241E] text-white' : 'border-[#D7CFC0] bg-white text-[#4C5954]'
            }`}
          >
            Decrease Temp (Cool)
          </button>
        </div>
        <span className="font-mono text-xs font-semibold text-[#154D38]">{kcLabel}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Rate vs Time Graph */}
        <svg viewBox="0 0 245 155" className="w-full border border-[#E4DDD0] bg-white">
          <text x={14} y={16} className="fill-[#55625D] font-mono text-[9px] font-semibold">
            Reaction Rate vs Time (Rates become EQUAL)
          </text>
          <line x1={26} y1={134} x2={230} y2={134} stroke="#C9C0B0" />
          <line x1={26} y1={24} x2={26} y2={134} stroke="#C9C0B0" />
          <line x1={120} y1={24} x2={120} y2={134} stroke="#E4DDD0" strokeDasharray="3 3" />

          {/* Forward rate (solid emerald) */}
          <path
            d={`M 26 36 Q 60 74 120 74 L 122 ${fwdJumpY} Q 155 ${fwdEndY} 225 ${fwdEndY}`}
            fill="none"
            stroke="#154D38"
            strokeWidth="2.2"
          />
          {/* Reverse rate (dashed crimson) */}
          <path
            d={`M 26 126 Q 60 74 120 74 L 122 ${revJumpY} Q 155 ${fwdEndY} 225 ${fwdEndY}`}
            fill="none"
            stroke="#9F2B2B"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <text x={120} y={147} textAnchor="middle" className="fill-[#83908B] font-mono text-[8px]">
            t₁ (stress)
          </text>
          <text x={225} y={147} textAnchor="end" className="fill-[#154D38] font-mono text-[8px]">
            — Fwd · -- Rev
          </text>
        </svg>

        {/* Concentration vs Time Graph */}
        <svg viewBox="0 0 245 155" className="w-full border border-[#E4DDD0] bg-white">
          <text x={14} y={16} className="fill-[#55625D] font-mono text-[9px] font-semibold">
            Concentration vs Time (CONSTANT, not equal)
          </text>
          <line x1={26} y1={134} x2={230} y2={134} stroke="#C9C0B0" />
          <line x1={26} y1={24} x2={26} y2={134} stroke="#C9C0B0" />
          <line x1={120} y1={24} x2={120} y2={134} stroke="#E4DDD0" strokeDasharray="3 3" />

          {/* [N2] / Reactants */}
          <path
            d={`M 26 42 Q 65 64 120 64 Q 155 ${n2EndY} 225 ${n2EndY}`}
            fill="none"
            stroke="#B86B1A"
            strokeWidth="2.2"
          />
          {/* [NH3] / Product */}
          <path
            d={`M 26 126 Q 65 82 120 82 Q 155 ${nh3EndY} 225 ${nh3EndY}`}
            fill="none"
            stroke="#154D38"
            strokeWidth="2.2"
          />
          <text x={225} y={n2EndY - 4} textAnchor="end" className="fill-[#B86B1A] font-mono text-[8px] font-bold">
            [N₂],[H₂]
          </text>
          <text x={225} y={nh3EndY - 4} textAnchor="end" className="fill-[#154D38] font-mono text-[8px] font-bold">
            [NH₃]
          </text>
        </svg>
      </div>
    </div>
  )
}
