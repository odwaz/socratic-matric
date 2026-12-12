export type DiagramKind =
  | 'geom-convergence'
  | 'quad-pattern'
  | 'first-principles'
  | 'cubic-inflection'
  | 'trig-restrictions'
  | 'trig-compound'
  | 'vpm-projectile'
  | 'impulse-airbag'
  | 'inelastic-collision'
  | 'inclined-fbd'
  | 'dynamic-equilibrium'
  | 'le-chatelier-temp'

export interface WorkedStep {
  step: string
  math: string
  why: string
}

export interface LessonGuide {
  objectiveId: string
  diagramKind: DiagramKind
  diagramCaption: string
  efalIntuition: string
  keyFormulas: string[]
  workedExampleTitle: string
  workedExampleProblem: string
  workedSteps: WorkedStep[]
  examTip: string
}

export const LESSON_GUIDES: Record<string, LessonGuide> = {
  'obj-math-conv-geom': {
    objectiveId: 'obj-math-conv-geom',
    diagramKind: 'geom-convergence',
    diagramCaption: 'Drag the common ratio $r$ to watch partial sums settle to $S_\\infty$ when $-1 < r < 1$ and explode outside.',
    efalIntuition:
      'Think of walking halfway to a wall, then half of what remains, then half again. Even though you take infinitely many steps, each new step becomes tiny—so your total distance never passes the wall. That only happens when the multiplier $r$ shrinks each term ($-1 < r < 1$).',
    keyFormulas: [
      '$T_n = a r^{n-1}$',
      '$S_n = \\frac{a(1 - r^n)}{1 - r} \\; (r \\neq 1)$',
      '$S_\\infty = \\frac{a}{1 - r} \\;\\text{for}\\; -1 < r < 1$',
    ],
    workedExampleTitle: 'NSC Paper 1 Worked Example',
    workedExampleProblem: 'Determine $S_\\infty$ for the geometric series $12 + 6 + 3 + \\frac{3}{2} + \\dots$',
    workedSteps: [
      {
        step: 'Find first term $a$ and common ratio $r$',
        math: '$a = 12, \\quad r = \\frac{6}{12} = \\frac{1}{2}$',
        why: 'Divide any term by the term before it to confirm $r$ is constant.',
      },
      {
        step: 'Check the convergence condition',
        math: '$-1 < \\frac{1}{2} < 1 \\implies \\text{series converges}$',
        why: 'Since $|r| < 1$, $r^n \\to 0$ as $n \\to \\infty$, so later terms become negligible.',
      },
      {
        step: 'Apply the sum-to-infinity formula',
        math: '$S_\\infty = \\frac{12}{1 - \\frac{1}{2}} = \\frac{12}{\\frac{1}{2}} = 24$',
        why: 'No matter how many terms you add, the sum approaches $24$ and never exceeds it.',
      },
    ],
    examTip: 'Always write the strict inequality $-1 < r < 1$ (never $\\le$). At $r = 1$ you add $a$ forever; at $r = -1$ the partial sums bounce between $a$ and $0$.',
  },

  'obj-math-quad-pattern': {
    objectiveId: 'obj-math-quad-pattern',
    diagramKind: 'quad-pattern',
    diagramCaption: 'Explore how changing $a$ in $T_n = an^2 + bn + c$ scales the constant second difference by exactly $2a$.',
    efalIntuition:
      'An arithmetic pattern adds the same step every time (constant first difference). A quadratic pattern speeds up steadily: the steps themselves grow by a fixed amount each time—that constant second difference is always $2a$.',
    keyFormulas: [
      '$T_n = an^2 + bn + c$',
      '$2a = \\text{constant second difference}$',
      '$3a + b = T_2 - T_1$',
      '$a + b + c = T_1$',
    ],
    workedExampleTitle: 'Finding $T_n$ from Differences',
    workedExampleProblem: 'A pattern begins $3;\\; 8;\\; 17;\\; 30;\\; \\dots$ Find $a, b, c$ in $T_n = an^2 + bn + c$.',
    workedSteps: [
      {
        step: 'Compute first differences',
        math: '$8-3 = 5, \\quad 17-8 = 9, \\quad 30-17 = 13$',
        why: 'First differences are $5, 9, 13$ — not constant, so the sequence is not arithmetic.',
      },
      {
        step: 'Compute second differences and solve for $a$',
        math: '$9-5 = 4, \\; 13-9 = 4 \\implies 2a = 4 \\implies a = 2$',
        why: 'Constant second difference proves the sequence is quadratic and equals $2a$.',
      },
      {
        step: 'Solve for $b$ and $c$',
        math: '$3(2)+b = 5 \\implies b = -1; \\quad 2 + (-1) + c = 3 \\implies c = 2$',
        why: 'Substitute $a=2$ into $3a+b = T_2-T_1$ and $a+b+c = T_1$ to get $T_n = 2n^2 - n + 2$.',
      },
    ],
    examTip: 'The #1 Matric error is writing $a = 4$ instead of $2a = 4$. Always divide the constant second difference by $2$.',
  },

  'obj-math-first-principles': {
    objectiveId: 'obj-math-first-principles',
    diagramKind: 'first-principles',
    diagramCaption: 'Slide $h \\to 0$ to watch the secant line pivot cleanly onto the tangent line of $f(x) = x^2$.',
    efalIntuition:
      'Gradient needs two points, so we take a nearby point at $x + h$ and compute the slope between them. We want $h$ to shrink toward zero—but if you plug $h = 0$ in too early, both points collapse into one and you divide by zero ($\\frac{0}{0}$). Factoring and cancelling $h$ first removes the hole.',
    keyFormulas: [
      '$f\'(x) = \\lim_{h \\to 0} \\frac{f(x + h) - f(x)}{h}$',
      'Instantaneous gradient at $x = a$ is $m_{\\text{tan}} = f\'(a)$',
    ],
    workedExampleTitle: 'Differentiating $f(x) = x^2$ from First Principles',
    workedExampleProblem: 'Determine $f\'(x)$ from first principles if $f(x) = x^2$.',
    workedSteps: [
      {
        step: 'Substitute $f(x+h)$ and $f(x)$',
        math: '$f\'(x) = \\lim_{h \\to 0} \\frac{(x+h)^2 - x^2}{h} = \\lim_{h \\to 0} \\frac{x^2 + 2xh + h^2 - x^2}{h}$',
        why: 'Expand carefully; every non-$h$ term cancels out if your algebra is right.',
      },
      {
        step: 'Factor out $h$ and cancel before substituting $h = 0$',
        math: '$= \\lim_{h \\to 0} \\frac{h(2x + h)}{h} = \\lim_{h \\to 0} (2x + h)$',
        why: 'Since $h$ approaches $0$ without equalling $0$, $\\frac{h}{h} = 1$ safely eliminates division by zero.',
      },
      {
        step: 'Evaluate the limit',
        math: '$f\'(x) = 2x$',
        why: 'Drop $\\lim_{h \\to 0}$ ONLY on the exact line where you substitute $h = 0$.',
      },
    ],
    examTip: 'NSC markers deduct a notation mark if you drop $\\lim_{h \\to 0}$ too early or leave it on after substituting $h = 0$.',
  },

  'obj-math-turning-points': {
    objectiveId: 'obj-math-turning-points',
    diagramKind: 'cubic-inflection',
    diagramCaption: 'Switch between a classic cubic turning point and $f(x) = (x-2)^3$ to see why $f\'(2) = 0$ does not guarantee a max or min.',
    efalIntuition:
      'Setting $f\'(x) = 0$ finds every place where the road goes flat for an instant. Usually that is the top of a hill (max) or bottom of a valley (min)—but sometimes a road flattens briefly and keeps climbing! Checking whether $f\'(x)$ changes sign (or checking $f\'\'(x)$ concavity) tells you which one you have.',
    keyFormulas: [
      'Stationary point: $f\'(x) = 0$',
      '$f\'\'(x) < 0 \\implies$ concave down (local max)',
      '$f\'\'(x) > 0 \\implies$ concave up (local min)',
      'Point of inflection: $f\'\'(x) = 0$ with concavity change',
    ],
    workedExampleTitle: 'Classifying $x = 2$ on $f(x) = (x - 2)^3$',
    workedExampleProblem: 'Test whether $x = 2$ is a turning point or a stationary point of inflection for $f(x) = (x - 2)^3$.',
    workedSteps: [
      {
        step: 'Compute first and second derivatives',
        math: '$f\'(x) = 3(x-2)^2, \\quad f\'\'(x) = 6(x-2)$',
        why: 'At $x = 2$, both $f\'(2) = 0$ and $f\'\'(2) = 0$, so the second-derivative test is inconclusive.',
      },
      {
        step: 'Check the sign of $f\'(x)$ on both sides of $x = 2$',
        math: '$f\'(1) = 3 > 0 \\;\\text{and}\\; f\'(3) = 3 > 0$',
        why: 'The gradient stays positive before and after $x = 2$ (no sign change = no turning point!).',
      },
      {
        step: 'Check concavity change via $f\'\'(x)$',
        math: '$f\'\'(1) = -6 < 0 \\;\\to\\; f\'\'(3) = +6 > 0$',
        why: 'Concavity switches from down to up, confirming a horizontal point of inflection.',
      },
    ],
    examTip: 'Memory anchor: $f\'\'(x) > 0$ smiles upward like a cup ($\\cup$) → local MINIMUM. $f\'\'(x) < 0$ frowns downward ($\\cap$) → local MAXIMUM.',
  },

  'obj-math-trig-restrictions': {
    objectiveId: 'obj-math-trig-restrictions',
    diagramKind: 'trig-restrictions',
    diagramCaption: 'Drag $\\theta$ across $90^\\circ$ and $270^\\circ$ to see $\\cos(\\theta)$ hit zero and create an undefined asymptote in $\\tan(\\theta)$.',
    efalIntuition:
      'An identity is only true where both sides actually exist. Even though $\\tan(x)\\cos(x)$ simplifies to $\\sin(x)$, the left-hand side secretly hides division by $\\cos(x)$ inside $\\tan(x) = \\frac{\\sin x}{\\cos x}$. Whenever $\\cos(x) = 0$, the LHS blows up.',
    keyFormulas: [
      '$\\tan(\\theta) = \\frac{\\sin(\\theta)}{\\cos(\\theta)}$',
      'Restriction: $\\cos(\\theta) \\neq 0$',
      '$\\theta \\neq 90^\\circ + k \\cdot 180^\\circ, \\; k \\in \\mathbb{Z}$',
    ],
    workedExampleTitle: 'Finding All Restrictions on an Identity',
    workedExampleProblem: 'State all values of $x$ for which $\\frac{\\sin(2x)}{\\cos(x)} = 2\\sin(x)$ and $\\tan(x)\\cos(x) = \\sin(x)$ are undefined.',
    workedSteps: [
      {
        step: 'Identify every explicit or hidden denominator',
        math: '$\\tan(x) = \\frac{\\sin x}{\\cos x} \\implies \\text{denominator is } \\cos(x)$',
        why: 'Always rewrite $\\tan(x)$ as $\\frac{\\sin x}{\\cos x}$ so hidden denominators become visible.',
      },
      {
        step: 'Solve denominator $= 0$ for the general solution',
        math: '$\\cos(x) = 0 \\implies x = 90^\\circ + k \\cdot 180^\\circ, \\; k \\in \\mathbb{Z}$',
        why: 'Cosine crosses zero every $180^\\circ$ ($\\dots, -90^\\circ, 90^\\circ, 270^\\circ, \\dots$).',
      },
    ],
    examTip: 'Never list just $90^\\circ$ unless the exam explicitly restricts the domain to $[0^\\circ; 180^\\circ]$. Always include $+ k \\cdot 180^\\circ, k \\in \\mathbb{Z}$.',
  },

  'obj-math-trig-compound': {
    objectiveId: 'obj-math-trig-compound',
    diagramKind: 'trig-compound',
    diagramCaption: 'Adjust angles $A$ and $B$ to compare true $\\sin(A+B)$ (always $\\le 1$) against the invalid $\\sin(A) + \\sin(B)$.',
    efalIntuition:
      'In algebra, $3(A + B) = 3A + 3B$ works because multiplication is linear. Sine is NOT multiplication—it is a curved wave trapped between $-1$ and $+1$. Adding two sines can easily exceed $1$, which is mathematically impossible for $\\sin(A + B)$.',
    keyFormulas: [
      '$\\sin(A + B) = \\sin A \\cos B + \\cos A \\sin B$',
      '$\\sin(A - B) = \\sin A \\cos B - \\cos A \\sin B$',
      '$\\cos(A + B) = \\cos A \\cos B - \\sin A \\sin B$',
    ],
    workedExampleTitle: 'Counterexample & Exact Expansion',
    workedExampleProblem: 'Disprove $\\sin(30^\\circ + 60^\\circ) = \\sin 30^\\circ + \\sin 60^\\circ$, then evaluate correctly using the compound identity.',
    workedSteps: [
      {
        step: 'Evaluate LHS and bogus RHS',
        math: '$\\text{LHS} = \\sin(90^\\circ) = 1, \\quad \\text{Bogus RHS} = \\frac{1}{2} + \\frac{\\sqrt{3}}{2} \\approx 1.366 \\neq 1$',
        why: 'A single counterexample disproves a claimed identity—and $\\sin$ can never exceed $1$!',
      },
      {
        step: 'Expand properly with the compound angle identity',
        math: '$\\sin 30^\\circ \\cos 60^\\circ + \\cos 30^\\circ \\sin 60^\\circ = \\frac{1}{2}\\cdot\\frac{1}{2} + \\frac{\\sqrt{3}}{2}\\cdot\\frac{\\sqrt{3}}{2} = \\frac{1}{4} + \\frac{3}{4} = 1$',
        why: 'The compound identity matches $\\sin(90^\\circ) = 1$ identically.',
      },
    ],
    examTip: 'Remember the sign pattern: $\\sin(A \\pm B)$ keeps the SAME sign; $\\cos(A \\pm B)$ FLIPS the sign.',
  },

  'obj-phys-vpm-top': {
    objectiveId: 'obj-phys-vpm-top',
    diagramKind: 'vpm-projectile',
    diagramCaption: 'Scrub time $t$ to $2.0\\text{ s}$ (maximum height) and watch $\\vec{v}$ vanish while $\\vec{g} = 9.8\\text{ m}\\cdot\\text{s}^{-2}$ stays constant downward.',
    efalIntuition:
      'Velocity tells you how fast the ball is moving right now; acceleration tells you how fast the velocity is changing. At the very top, the ball freezes for an instant ($v = 0$), so its upward motion turns into downward motion. Because velocity is actively changing from positive to negative, acceleration CANNOT be zero—Earth’s gravity never switches off.',
    keyFormulas: [
      '$v_f = v_i + a\\Delta t$',
      '$\\Delta y = v_i\\Delta t + \\frac{1}{2}a\\Delta t^2$',
      '$a = g = 9.8\\text{ m}\\cdot\\text{s}^{-2}\\;\\text{downwards (constant)}$',
    ],
    workedExampleTitle: 'NSC P1 Vertical Projectile Check',
    workedExampleProblem: 'A ball is thrown vertically upwards at $19.6\\text{ m}\\cdot\\text{s}^{-1}$. Find the time to maximum height and state both $v$ and $a$ there.',
    workedSteps: [
      {
        step: 'Choose upwards as positive',
        math: '$v_i = +19.6\\text{ m}\\cdot\\text{s}^{-1}, \\quad a = -9.8\\text{ m}\\cdot\\text{s}^{-2}, \\quad v_f = 0$',
        why: 'Define sign convention clearly; gravity always points downwards ($-9.8$).',
      },
      {
        step: 'Solve for time to apex',
        math: '$0 = 19.6 + (-9.8)\\Delta t \\implies \\Delta t = 2.0\\text{ s}$',
        why: 'Velocity decreases by $9.8\\text{ m}\\cdot\\text{s}^{-1}$ every second.',
      },
      {
        step: 'State velocity and acceleration at $t = 2.0\\text{ s}$',
        math: '$v = 0\\text{ m}\\cdot\\text{s}^{-1}, \\quad a = 9.8\\text{ m}\\cdot\\text{s}^{-2}\\text{ downwards}$',
        why: 'Only gravitational force $F_g = mg$ acts on the ball throughout free fall.',
      },
    ],
    examTip: 'Never write "the throwing force ran out at the top." Once the ball leaves your hand, ONLY gravity acts on it.',
  },

  'obj-phys-impulse-airbag': {
    objectiveId: 'obj-phys-impulse-airbag',
    diagramKind: 'impulse-airbag',
    diagramCaption: 'Widen the collision time $\\Delta t$ to see how the area (impulse $\\Delta p$) stays identical while peak force $F_{\\text{net}}$ plunges.',
    efalIntuition:
      'Whether a driver stops against a hard dashboard or a soft airbag, they still go from driving speed to zero—so their change in momentum $\\Delta p$ is the exact same. The airbag stretches the stopping time $\\Delta t$, spreading that exact same momentum change over more milliseconds so the average force on the body is much smaller.',
    keyFormulas: [
      '$F_{\\text{net}}\\Delta t = \\Delta p = m(v_f - v_i)$',
      '$F_{\\text{net}} = \\frac{\\Delta p}{\\Delta t}$',
      'For constant $\\Delta p$: $F_{\\text{net}} \\propto \\frac{1}{\\Delta t}$',
    ],
    workedExampleTitle: 'Airbag vs Steering Wheel Calculation',
    workedExampleProblem: 'A $70\\text{ kg}$ driver moving at $20\\text{ m}\\cdot\\text{s}^{-1}$ stops in $0.05\\text{ s}$ without an airbag vs $0.40\\text{ s}$ with an airbag. Compare $F_{\\text{net}}$.',
    workedSteps: [
      {
        step: 'Calculate change in momentum $\\Delta p$ (same in both cases)',
        math: '$\\Delta p = 70(0 - 20) = -1400\\text{ kg}\\cdot\\text{m}\\cdot\\text{s}^{-1}$',
        why: 'Both initial and final velocities are identical regardless of airbag.',
      },
      {
        step: 'Compare average net force',
        math: '$F_{\\text{no airbag}} = \\frac{1400}{0.05} = 28\\,000\\text{ N} \\quad\\text{vs}\\quad F_{\\text{airbag}} = \\frac{1400}{0.40} = 3\\,500\\text{ N}$',
        why: 'Multiplying $\\Delta t$ by $8$ cuts the impact force by a factor of $8$.',
      },
    ],
    examTip: 'For full 3 marks in NSC Paper 1, always state ALL three bullets: (1) $\\Delta p$ is constant, (2) $\\Delta t$ increases, (3) $F_{\\text{net}} = \\frac{\\Delta p}{\\Delta t}$ so $F_{\\text{net}}$ decreases.',
  },

  'obj-phys-elastic-collision': {
    objectiveId: 'obj-phys-elastic-collision',
    diagramKind: 'inelastic-collision',
    diagramCaption: 'Compare total momentum $\\sum p$ (100% conserved) against total kinetic energy $\\sum E_k$ (partially converted to heat/sound) when trolleys stick together.',
    efalIntuition:
      'Think of two separate conservation rules. Momentum conservation only asks: "Did an outside force push the system?" On a frictionless track, the answer is no—so total momentum stays 100% unchanged even in a messy crash. Kinetic energy, however, easily turns into sound, heat, and bent metal when objects stick together.',
    keyFormulas: [
      '$\\sum p_i = \\sum p_f$ (all collisions in an isolated system)',
      '$E_k = \\frac{1}{2}mv^2$',
      'Elastic: $\\sum E_{k,i} = \\sum E_{k,f}$ · Inelastic: $\\sum E_{k,i} > \\sum E_{k,f}$',
    ],
    workedExampleTitle: 'Trolleys Sticking Together',
    workedExampleProblem: 'A $2\\text{ kg}$ trolley at $6\\text{ m}\\cdot\\text{s}^{-1}$ hits and sticks to a stationary $2\\text{ kg}$ trolley on a frictionless track. Check momentum and $E_k$.',
    workedSteps: [
      {
        step: 'Use conservation of momentum to find final speed $v_f$',
        math: '$(2)(6) + (2)(0) = (2 + 2)v_f \\implies v_f = 3\\text{ m}\\cdot\\text{s}^{-1}$',
        why: 'Zero net external force means total momentum stays $12\\text{ kg}\\cdot\\text{m}\\cdot\\text{s}^{-1}$.',
      },
      {
        step: 'Compare total kinetic energy before and after',
        math: '$E_{k,i} = \\frac{1}{2}(2)(6)^2 = 36\\text{ J}, \\quad E_{k,f} = \\frac{1}{2}(4)(3)^2 = 18\\text{ J}$',
        why: '$18\\text{ J}$ of kinetic energy transformed into heat, sound, and deformation—so the collision is inelastic.',
      },
    ],
    examTip: 'Never say energy was "destroyed." Total energy is conserved; kinetic energy was *transformed* into heat and sound.',
  },

  'obj-phys-work-energy': {
    objectiveId: 'obj-phys-work-energy',
    diagramKind: 'inclined-fbd',
    diagramCaption: 'Adjust slope angle $\\theta$ and friction $\\mu_k$ to inspect the Free-Body Diagram and watch friction convert mechanical energy into heat.',
    efalIntuition:
      'Mechanical energy ($E_p + E_k$) is only conserved when gravity is the only force doing work. As soon as rough friction rubs against the crate, friction steals mechanical energy and turns it into heat. That is why we use the Work-Energy Theorem ($W_{\\text{net}} = \\Delta E_k$), which includes ALL forces doing work.',
    keyFormulas: [
      '$W = F\\Delta x \\cos\\theta$',
      '$W_{\\text{net}} = \\Delta E_k = E_{k,f} - E_{k,i}$',
      '$W_{\\text{nc}} = \\Delta E_p + \\Delta E_k$',
      '$W_N = N\\Delta x\\cos(90^\\circ) = 0$',
    ],
    workedExampleTitle: 'Crate Sliding Down a Rough Slope',
    workedExampleProblem: 'A $5\\text{ kg}$ crate starts from rest and slides $4\\text{ m}$ down a $30^\\circ$ incline against $10\\text{ N}$ friction. Find its final kinetic energy.',
    workedSteps: [
      {
        step: 'Identify the work done by each force',
        math: '$W_N = 0, \\quad W_{g\\parallel} = (5)(9.8)\\sin(30^\\circ)(4) = +98\\text{ J}, \\quad W_f = (10)(4)\\cos(180^\\circ) = -40\\text{ J}$',
        why: 'Normal force is perpendicular ($\\cos 90^\\circ = 0$); friction opposes motion ($\\cos 180^\\circ = -1$).',
      },
      {
        step: 'Apply the Work-Energy Theorem',
        math: '$W_{\\text{net}} = 98 - 40 = +58\\text{ J} = \\Delta E_k \\implies E_{k,f} = 58\\text{ J}$',
        why: 'The remaining $40\\text{ J}$ of gravitational potential energy was dissipated as heat by friction.',
      },
    ],
    examTip: 'Always double-check $\\cos(180^\\circ) = -1$ for friction. Making $W_f$ positive is one of the most frequent sign errors in Paper 1.',
  },

  'obj-phys-dynamic-eq': {
    objectiveId: 'obj-phys-dynamic-eq',
    diagramKind: 'dynamic-equilibrium',
    diagramCaption: 'Watch forward and reverse reaction rates converge to EQUAL values while concentrations settle to CONSTANT (not equal) levels.',
    efalIntuition:
      'Picture a busy shopping mall where 10 people walk in every minute and 10 people walk out every minute. The movement has NOT stopped, and the number of people inside does NOT have to equal the number outside—it simply stays CONSTANT because the entry rate equals the exit rate.',
    keyFormulas: [
      '$\\text{Rate}_{\\text{forward}} = \\text{Rate}_{\\text{reverse}} > 0$',
      '$[\\text{Reactants}]\\;\\text{and}\\;[\\text{Products}]\\;\\text{remain CONSTANT}$',
      '$K_c = \\frac{[\\text{NH}_3]^2}{[\\text{N}_2][\\text{H}_2]^3}$',
    ],
    workedExampleTitle: 'Diagnosing Equilibrium Statements',
    workedExampleProblem: 'In a closed flask, $\\text{N}_2(g) + 3\\text{H}_2(g) \\rightleftharpoons 2\\text{NH}_3(g)$ reaches equilibrium with $[\\text{N}_2]=0.4$, $[\\text{H}_2]=0.6$, $[\\text{NH}_3]=0.2\\text{ mol}\\cdot\\text{dm}^{-3}$. Is the system at equilibrium?',
    workedSteps: [
      {
        step: 'Check whether concentrations must be equal',
        math: '$0.4 \\neq 0.6 \\neq 0.2 \\;\\text{(completely normal at equilibrium!)}$',
        why: 'Equilibrium requires concentrations to stop changing (constant), NOT to equal each other.',
      },
      {
        step: 'Check what IS equal',
        math: '$\\text{Rate}(\\text{N}_2 + 3\\text{H}_2 \\to 2\\text{NH}_3) = \\text{Rate}(2\\text{NH}_3 \\to \\text{N}_2 + 3\\text{H}_2)$',
        why: 'Both reactions continue simultaneously inside a closed system at identical rates.',
      },
    ],
    examTip: 'Golden NSC distinction: **Rates are EQUAL. Concentrations are CONSTANT.** Never swap those two words!',
  },

  'obj-phys-le-chatelier-temp': {
    objectiveId: 'obj-phys-le-chatelier-temp',
    diagramKind: 'le-chatelier-temp',
    diagramCaption: 'Click "Increase Temperature" or "Cool Down" to watch the Haber Process rates, concentrations, and $K_c$ respond live.',
    efalIntuition:
      'Le Chatelier’s Principle says a closed equilibrium resists whatever change you impose. Because the forward Haber reaction releases heat ($\\Delta H < 0$, exothermic), heating the flask adds excess heat. To absorb that added heat, the system shifts in the heat-absorbing (endothermic) reverse direction—breaking down $\\text{NH}_3$ and lowering $K_c$.',
    keyFormulas: [
      '$\\text{N}_2(g) + 3\\text{H}_2(g) \\rightleftharpoons 2\\text{NH}_3(g), \\quad \\Delta H < 0$',
      'Higher $T$ favours the ENDOTHERMIC direction',
      '$K_c = \\frac{[\\text{NH}_3]^2}{[\\text{N}_2][\\text{H}_2]^3}$ (ONLY temperature changes $K_c$)',
    ],
    workedExampleTitle: 'Temperature Stress Analysis (NSC P2)',
    workedExampleProblem: 'The temperature of the equilibrium $\\text{N}_2(g) + 3\\text{H}_2(g) \\rightleftharpoons 2\\text{NH}_3(g)\\;(\\Delta H < 0)$ is increased. Predict the shift and effect on $K_c$.',
    workedSteps: [
      {
        step: 'Identify exothermic and endothermic directions',
        math: '$\\Delta H < 0 \\implies \\text{forward is exothermic, reverse is endothermic}$',
        why: 'Write "heat" as a product: $\\text{N}_2 + 3\\text{H}_2 \\rightleftharpoons 2\\text{NH}_3 + \\text{heat}$.',
      },
      {
        step: 'Apply Le Chatelier’s Principle',
        math: '$T \\uparrow \\;\\implies\\; \\text{endothermic (reverse) reaction favoured}$',
        why: 'Both rates increase when heated, but the reverse rate increases MORE than the forward rate.',
      },
      {
        step: 'Deduce effect on yield and $K_c$',
        math: '$[\\text{NH}_3] \\downarrow,\\; [\\text{N}_2],[\\text{H}_2] \\uparrow \\implies K_c \\text{ DECREASES}$',
        why: 'Numerator shrinks while denominator grows—and temperature is the ONLY factor that changes $K_c$.',
      },
    ],
    examTip: 'Remember: increasing temperature increases BOTH forward and reverse rates—it just increases the endothermic rate MORE.',
  },
}
