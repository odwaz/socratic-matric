'use client'

import { X } from 'lucide-react'
import { MathText } from './MathText'

interface FormulaSheetDrawerProps {
  open: boolean
  onClose: () => void
}

const FORMULA_SECTIONS = [
  {
    title: 'Mathematics · Sequences & Series (Paper 1)',
    items: [
      { label: 'Arithmetic general term', formula: '$T_n = a + (n - 1)d$' },
      { label: 'Arithmetic sum', formula: '$S_n = \\frac{n}{2}[2a + (n - 1)d]$' },
      { label: 'Geometric general term', formula: '$T_n = ar^{n-1}$' },
      { label: 'Geometric sum', formula: '$S_n = \\frac{a(r^n - 1)}{r - 1}, \\; r \\neq 1$' },
      { label: 'Sum to infinity', formula: '$S_\\infty = \\frac{a}{1 - r}, \\; -1 < r < 1$' },
      { label: 'Quadratic pattern', formula: '$T_n = an^2 + bn + c, \\; 2a = d_2$' },
    ],
  },
  {
    title: 'Mathematics · Calculus & Trigonometry',
    items: [
      { label: 'First principles', formula: '$f\'(x) = \\lim_{h \\to 0} \\frac{f(x + h) - f(x)}{h}$' },
      { label: 'Power rule', formula: '$\\frac{d}{dx}[x^n] = nx^{n-1}$' },
      { label: 'Compound sine', formula: '$\\sin(\\alpha \\pm \\beta) = \\sin\\alpha\\cos\\beta \\pm \\cos\\alpha\\sin\\beta$' },
      { label: 'Compound cosine', formula: '$\\cos(\\alpha \\pm \\beta) = \\cos\\alpha\\cos\\beta \\mp \\sin\\alpha\\sin\\beta$' },
      { label: 'Double angles', formula: '$\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha, \\; \\cos 2\\alpha = 1 - 2\\sin^2\\alpha$' },
    ],
  },
  {
    title: 'Physical Sciences · Mechanics & Energy (Paper 1)',
    items: [
      { label: 'Equations of motion', formula: '$v_f = v_i + a\\Delta t, \\quad \\Delta y = v_i\\Delta t + \\frac{1}{2}a\\Delta t^2$' },
      { label: 'Gravitational acceleration', formula: '$g = 9.8\\text{ m}\\cdot\\text{s}^{-2}\\text{ downwards}$' },
      { label: 'Linear momentum', formula: '$p = mv, \\quad \\sum p_i = \\sum p_f$' },
      { label: 'Impulse-momentum', formula: '$F_{\\text{net}}\\Delta t = \\Delta p = m(v_f - v_i)$' },
      { label: 'Work done', formula: '$W = F\\Delta x\\cos\\theta$' },
      { label: 'Work-energy theorem', formula: '$W_{\\text{net}} = \\Delta E_k = \\frac{1}{2}mv_f^2 - \\frac{1}{2}mv_i^2$' },
      { label: 'Non-conservative work', formula: '$W_{\\text{nc}} = \\Delta E_k + \\Delta E_p$' },
    ],
  },
  {
    title: 'Physical Sciences · Chemical Equilibrium (Paper 2)',
    items: [
      { label: 'Equilibrium constant', formula: '$K_c = \\frac{[\\text{Products}]^p}{[\\text{Reactants}]^r}$' },
      { label: 'Concentration', formula: '$c = \\frac{n}{V} = \\frac{m}{MV}$' },
      { label: 'Exothermic / Endothermic', formula: '$\\Delta H < 0 \\text{ (exo)} \\quad | \\quad \\Delta H > 0 \\text{ (endo)}$' },
    ],
  },
]

export function FormulaSheetDrawer({ open, onClose }: FormulaSheetDrawerProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[#DDD5C5] bg-[#FDFCF9] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E4DDD0] bg-[#11241E] px-6 py-4 text-[#FDFCF9]">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#E5C185]">
              DBE Grade 12 Reference
            </div>
            <h2 className="font-editorial text-xl font-medium">NSC Information &amp; Formula Sheet</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#9AB3A8] hover:text-white"
            aria-label="Close formula sheet"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {FORMULA_SECTIONS.map((sec) => (
            <section key={sec.title}>
              <h3 className="border-b border-[#E4DDD0] pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#154D38]">
                {sec.title}
              </h3>
              <dl className="mt-2 divide-y divide-[#EFEAE0]">
                {sec.items.map((item) => (
                  <div key={item.label} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-xs">
                    <dt className="text-[#55625D]">{item.label}</dt>
                    <dd className="text-sm text-[#11241E]">
                      <MathText text={item.formula} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
