import type { QuizAnswerRecord, QuizQuestion, SubjectName } from './types'

export const NSC_QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'nsc-m-1',
    subject: 'Mathematics',
    topicId: 'math-sequences',
    topicTitle: 'Sequences & Series',
    capsCode: 'CAPS-M12-P1-T1',
    prompt: 'For which values of $x$ does the geometric series $\\sum_{k=1}^{\\infty} 3(2x - 1)^{k-1}$ converge?',
    options: [
      { id: 'a', text: '$0 < x < 1$' },
      { id: 'b', text: '$0 \\le x \\le 1$' },
      { id: 'c', text: '$x < 1$' },
      { id: 'd', text: '$-1 < x < 1$' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'Convergence requires $-1 < r < 1$, so $-1 < 2x - 1 < 1 \\implies 0 < 2x < 2 \\implies 0 < x < 1$. Strict inequalities exclude $r = \\pm 1$.',
    misconceptionTrap: 'Including endpoints ($\\le$) or forgetting to solve for $x$ inside $r = 2x - 1$.',
  },
  {
    id: 'nsc-m-2',
    subject: 'Mathematics',
    topicId: 'math-sequences',
    topicTitle: 'Sequences & Series',
    capsCode: 'CAPS-M12-P1-T1',
    prompt: 'A quadratic sequence has general term $T_n = an^2 + bn + c$ and constant second difference equal to $6$. What is the value of $a$?',
    options: [
      { id: 'a', text: '$a = 3$' },
      { id: 'b', text: '$a = 6$' },
      { id: 'c', text: '$a = 12$' },
      { id: 'd', text: '$a = 2$' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'In every quadratic pattern $T_n = an^2 + bn + c$, the constant second difference equals $2a$. Thus $2a = 6 \\implies a = 3$.',
    misconceptionTrap: 'Setting $a$ directly equal to the second difference ($a = 6$) instead of $2a = 6$.',
  },
  {
    id: 'nsc-m-3',
    subject: 'Mathematics',
    topicId: 'math-calculus',
    topicTitle: 'Differential Calculus',
    capsCode: 'CAPS-M12-P1-T4',
    prompt: 'If $f(x) = (x - 2)^3$, which statement is true at $x = 2$?',
    options: [
      { id: 'a', text: '$f\'(2) = 0$ and $x = 2$ is a stationary point of inflection (neither max nor min)' },
      { id: 'b', text: '$f\'(2) = 0$, so $x = 2$ must be a local minimum' },
      { id: 'c', text: '$f\'(2) = 0$, so $x = 2$ must be a local maximum' },
      { id: 'd', text: '$f\'(2)$ is undefined at $x = 2$' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      '$f\'(x) = 3(x-2)^2 \\ge 0$ everywhere, so $f\'(2) = 0$ without changing sign across $x = 2$, and $f\'\'(2) = 0$ with concavity changing from concave down to concave up.',
    misconceptionTrap: 'Assuming $f\'(x) = 0$ always guarantees a local turning point.',
  },
  {
    id: 'nsc-m-4',
    subject: 'Mathematics',
    topicId: 'math-calculus',
    topicTitle: 'Differential Calculus',
    capsCode: 'CAPS-M12-P1-T4',
    prompt: 'At a stationary point $x = c$ of a smooth curve $y = f(x)$, we find $f\'(c) = 0$ and $f\'\'(c) > 0$. What type of point is $(c, f(c))$?',
    options: [
      { id: 'a', text: 'A local minimum (curve is concave up)' },
      { id: 'b', text: 'A local maximum (curve is concave down)' },
      { id: 'c', text: 'A point of inflection' },
      { id: 'd', text: 'An $x$-intercept' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'When $f\'\'(c) > 0$, the gradient is increasing through zero (from negative to positive), forming a cup-shaped concave-up local minimum.',
    misconceptionTrap: 'Thinking $f\'\'(c) > 0$ means maximum because "$> 0$" sounds larger.',
  },
  {
    id: 'nsc-m-5',
    subject: 'Mathematics',
    topicId: 'math-trig',
    topicTitle: 'Trigonometric Identities & Equations',
    capsCode: 'CAPS-M12-P2-T3',
    prompt: 'For which values of $\\theta$ is the identity $\\tan(\\theta)\\cos(\\theta) = \\sin(\\theta)$ undefined?',
    options: [
      { id: 'a', text: '$\\theta = 90^\\circ + k\\cdot 180^\\circ,\\; k \\in \\mathbb{Z}$' },
      { id: 'b', text: '$\\theta = 0^\\circ + k\\cdot 180^\\circ,\\; k \\in \\mathbb{Z}$' },
      { id: 'c', text: 'Only $\\theta = 90^\\circ$' },
      { id: 'd', text: 'It is defined for all $\\theta \\in \\mathbb{R}$' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'Since $\\tan(\\theta) = \\frac{\\sin(\\theta)}{\\cos(\\theta)}$, the LHS is undefined whenever $\\cos(\\theta) = 0$, i.e., $\\theta = 90^\\circ + k\\cdot 180^\\circ$ for any integer $k$.',
    misconceptionTrap: 'Forgetting the hidden denominator $\\cos(\\theta)$ inside $\\tan(\\theta)$ or listing only $90^\\circ$.',
  },
  {
    id: 'nsc-m-6',
    subject: 'Mathematics',
    topicId: 'math-trig',
    topicTitle: 'Trigonometric Identities & Equations',
    capsCode: 'CAPS-M12-P2-T3',
    prompt: 'Which expression is identically equal to $\\cos(2\\theta)$?',
    options: [
      { id: 'a', text: '$1 - 2\\sin^2(\\theta)$' },
      { id: 'b', text: '$2\\cos(\\theta)$' },
      { id: 'c', text: '$\\cos^2(\\theta) + \\sin^2(\\theta)$' },
      { id: 'd', text: '$2\\sin(\\theta)\\cos(\\theta)$' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'From $\\cos(2\\theta) = \\cos^2(\\theta) - \\sin^2(\\theta)$ and $\\cos^2(\\theta) = 1 - \\sin^2(\\theta)$, we obtain $\\cos(2\\theta) = 1 - 2\\sin^2(\\theta)$.',
    misconceptionTrap: 'Confusing $\\cos(2\\theta)$ with $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta$ or pulling the $2$ outside.',
  },
  {
    id: 'nsc-p-1',
    subject: 'Physical Sciences',
    topicId: 'phys-newton',
    topicTitle: 'Momentum, Impulse & Vertical Projectile Motion',
    capsCode: 'CAPS-PS12-P1-T1',
    prompt: 'A stone is projected vertically upwards (ignore air resistance). At its maximum height, what are its velocity $v$ and acceleration $a$?',
    options: [
      { id: 'a', text: '$v = 0\\text{ m}\\cdot\\text{s}^{-1}$ and $a = 9.8\\text{ m}\\cdot\\text{s}^{-2}$ downwards' },
      { id: 'b', text: '$v = 0\\text{ m}\\cdot\\text{s}^{-1}$ and $a = 0\\text{ m}\\cdot\\text{s}^{-2}$' },
      { id: 'c', text: '$v = 9.8\\text{ m}\\cdot\\text{s}^{-1}$ upwards and $a = 0\\text{ m}\\cdot\\text{s}^{-2}$' },
      { id: 'd', text: '$v = 0\\text{ m}\\cdot\\text{s}^{-1}$ and $a = 9.8\\text{ m}\\cdot\\text{s}^{-2}$ upwards' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'The stone momentarily reverses direction ($v = 0$), but gravitational force $F_g = mg$ acts continuously downwards, keeping $a = g = 9.8\\text{ m}\\cdot\\text{s}^{-2}$ downwards.',
    misconceptionTrap: 'Equating zero instantaneous velocity with zero acceleration.',
  },
  {
    id: 'nsc-p-2',
    subject: 'Physical Sciences',
    topicId: 'phys-newton',
    topicTitle: 'Momentum, Impulse & Vertical Projectile Motion',
    capsCode: 'CAPS-PS12-P1-T1',
    prompt: 'During a collision, a car airbag inflates to protect the driver. Compared to hitting the steering wheel directly, how does the airbag affect $\\Delta p$, $\\Delta t$, and $F_{\\text{net}}$?',
    options: [
      { id: 'a', text: '$\\Delta p$ is the same, $\\Delta t$ increases, and $F_{\\text{net}}$ decreases' },
      { id: 'b', text: '$\\Delta p$ decreases, $\\Delta t$ stays the same, and $F_{\\text{net}}$ decreases' },
      { id: 'c', text: '$\\Delta p$ increases, $\\Delta t$ increases, and $F_{\\text{net}}$ stays the same' },
      { id: 'd', text: '$\\Delta p$ is the same, $\\Delta t$ decreases, and $F_{\\text{net}}$ decreases' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'The driver still decelerates from $v_i$ to $0$, so $\\Delta p$ is unchanged. Extending contact time $\\Delta t$ lowers $F_{\\text{net}} = \\frac{\\Delta p}{\\Delta t}$.',
    misconceptionTrap: 'Claiming airbags reduce the change in momentum $\\Delta p$.',
  },
  {
    id: 'nsc-p-3',
    subject: 'Physical Sciences',
    topicId: 'phys-newton',
    topicTitle: 'Momentum, Impulse & Vertical Projectile Motion',
    capsCode: 'CAPS-PS12-P1-T1',
    prompt: 'Two trolleys collide on a frictionless track (isolated system) and stick together. Which conservation statement is correct?',
    options: [
      { id: 'a', text: 'Total linear momentum is conserved, but total kinetic energy is NOT conserved' },
      { id: 'b', text: 'Both total linear momentum and total kinetic energy are conserved' },
      { id: 'c', text: 'Neither total linear momentum nor total kinetic energy is conserved' },
      { id: 'd', text: 'Total kinetic energy is conserved, but total linear momentum is NOT conserved' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'With zero net external force, linear momentum is always conserved. Sticking together indicates a completely inelastic collision where kinetic energy transforms into heat, sound, and deformation.',
    misconceptionTrap: 'Thinking inelastic collisions lose linear momentum as well as kinetic energy.',
  },
  {
    id: 'nsc-p-4',
    subject: 'Physical Sciences',
    topicId: 'phys-work-energy',
    topicTitle: 'Work, Energy & Power',
    capsCode: 'CAPS-PS12-P1-T2',
    prompt: 'A block slides down a rough inclined plane with kinetic friction $f_k$. Which force does ZERO work on the block?',
    options: [
      { id: 'a', text: 'The normal force $N$ (acts at $90^\\circ$ to displacement)' },
      { id: 'b', text: 'Kinetic friction $f_k$' },
      { id: 'c', text: 'The component of gravity parallel to the slope $mg\\sin\\theta$' },
      { id: 'd', text: 'The net force $F_{\\text{net}}$' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      '$W = F\\Delta x\\cos\\theta$. Since the normal force acts perpendicular ($\\theta = 90^\\circ$) to the displacement along the plane, $\\cos 90^\\circ = 0 \\implies W_N = 0$.',
    misconceptionTrap: 'Including the normal force in $W_{\\text{net}}$ or assigning positive work to friction.',
  },
  {
    id: 'nsc-p-5',
    subject: 'Physical Sciences',
    topicId: 'phys-equilibrium',
    topicTitle: 'Chemical Equilibrium & Le Chatelier',
    capsCode: 'CAPS-PS12-P2-T3',
    prompt: 'Which statement accurately describes a reversible reaction at dynamic chemical equilibrium in a closed system?',
    options: [
      { id: 'a', text: 'Forward and reverse reaction rates are equal, and concentrations remain constant' },
      { id: 'b', text: 'Forward and reverse reactions stop, and concentrations are equal' },
      { id: 'c', text: 'Reactant concentration always equals product concentration' },
      { id: 'd', text: 'Only the forward reaction continues at a constant rate' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'Dynamic equilibrium means $\\text{rate}_{\\text{forward}} = \\text{rate}_{\\text{reverse}} > 0$, keeping macroscopic concentrations constant (not necessarily equal).',
    misconceptionTrap: 'Confusing "constant concentrations" with "equal concentrations".',
  },
  {
    id: 'nsc-p-6',
    subject: 'Physical Sciences',
    topicId: 'phys-equilibrium',
    topicTitle: 'Chemical Equilibrium & Le Chatelier',
    capsCode: 'CAPS-PS12-P2-T3',
    prompt: 'For $\\text{N}_2(g) + 3\\text{H}_2(g) \\rightleftharpoons 2\\text{NH}_3(g)$ with $\\Delta H < 0$, the temperature is increased at equilibrium. What happens to the yield of $\\text{NH}_3$ and the value of $K_c$?',
    options: [
      { id: 'a', text: 'Yield of $\\text{NH}_3$ decreases and $K_c$ decreases' },
      { id: 'b', text: 'Yield of $\\text{NH}_3$ increases and $K_c$ increases' },
      { id: 'c', text: 'Yield of $\\text{NH}_3$ decreases and $K_c$ stays constant' },
      { id: 'd', text: 'Yield of $\\text{NH}_3$ increases and $K_c$ stays constant' },
    ],
    correctOptionId: 'a',
    memoExplanation:
      'Higher temperature favours the endothermic (reverse) reaction, lowering $[\\text{NH}_3]$ and raising $[\\text{N}_2], [\\text{H}_2]$, which strictly lowers $K_c = \\frac{[\\text{NH}_3]^2}{[\\text{N}_2][\\text{H}_2]^3}$.',
    misconceptionTrap: 'Thinking higher temperature favours the exothermic reaction or leaves $K_c$ unchanged.',
  },
]

function shuffleArray<T>(items: T[]): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function buildShuffledQuiz(subject: SubjectName | 'Mixed', count = 6): QuizQuestion[] {
  const pool =
    subject === 'Mixed' ? NSC_QUIZ_BANK : NSC_QUIZ_BANK.filter((q) => q.subject === subject)
  return shuffleArray(pool)
    .slice(0, Math.min(count, pool.length))
    .map((q) => ({
      ...q,
      options: shuffleArray(q.options),
    }))
}

export function gradeQuizSubmission(
  submissions: Array<{ questionId: string; selectedOptionId: string }>
): {
  score: number
  correctCount: number
  totalQuestions: number
  weakTopics: string[]
  answers: QuizAnswerRecord[]
} {
  const bankById = new Map(NSC_QUIZ_BANK.map((q) => [q.id, q]))
  const answers: QuizAnswerRecord[] = []
  const weakSet = new Set<string>()
  let correctCount = 0

  for (const sub of submissions) {
    const q = bankById.get(sub.questionId)
    if (!q) continue
    const isCorrect = sub.selectedOptionId === q.correctOptionId
    if (isCorrect) correctCount += 1
    else weakSet.add(q.topicTitle)
    answers.push({
      questionId: q.id,
      selectedOptionId: sub.selectedOptionId,
      correctOptionId: q.correctOptionId,
      isCorrect,
      topicTitle: q.topicTitle,
    })
  }

  const totalQuestions = answers.length
  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0
  return {
    score,
    correctCount,
    totalQuestions,
    weakTopics: Array.from(weakSet),
    answers,
  }
}
