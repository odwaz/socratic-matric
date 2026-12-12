-- Initial schema & Grade 12 CAPS reference curriculum for SocraticMatric
-- Strictly follows Amplify Gen 3 PostgreSQL 17 + RLS + GRANT guidelines.

-- 1. Reference Catalog: CAPS Grade 12 Topics (public read-only)
create table public.curriculum_topics (
  id                    text primary key,
  subject               text not null check (subject in ('Mathematics', 'Physical Sciences')),
  grade                 integer not null default 12,
  caps_code             text not null,
  title                 text not null,
  summary               text not null,
  prerequisite_topic_id text references public.curriculum_topics(id),
  sort_order            integer not null
);

alter table public.curriculum_topics enable row level security;

create policy "curriculum_topics_public_read" on public.curriculum_topics
  for select to anon, authenticated using (true);

grant select on public.curriculum_topics to anon, authenticated;

-- 2. Reference Catalog: Bloom-Aligned CAPS Objectives (public read-only)
create table public.curriculum_objectives (
  id                   text primary key,
  topic_id             text not null references public.curriculum_topics(id) on delete cascade,
  bloom_level          text not null check (bloom_level in ('understand', 'apply', 'analyze', 'evaluate')),
  title                text not null,
  description          text not null,
  socratic_prompt      text not null,
  key_concepts         jsonb not null default '[]'::jsonb,
  common_misconceptions jsonb not null default '[]'::jsonb,
  caps_memo_guidance   text not null,
  sort_order           integer not null
);

create index curriculum_objectives_topic_idx on public.curriculum_objectives (topic_id);

alter table public.curriculum_objectives enable row level security;

create policy "curriculum_objectives_public_read" on public.curriculum_objectives
  for select to anon, authenticated using (true);

grant select on public.curriculum_objectives to anon, authenticated;

-- 3. User Profiles (strict owner-only RLS; references auth."user"(id))
create table public.user_profiles (
  id            text primary key default auth.uid() references auth."user"(id) on delete cascade,
  display_name  text not null,
  role          text not null default 'learner' check (role in ('learner', 'teacher')),
  school_name   text not null default 'South African Public High School',
  home_language text not null default 'isiXhosa / EFAL',
  grade         integer not null default 12,
  created_at    timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

create policy "user_profiles_select_own" on public.user_profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "user_profiles_insert_own" on public.user_profiles
  for insert to authenticated with check ((select auth.uid()) = id);

create policy "user_profiles_update_own" on public.user_profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select, insert, update on public.user_profiles to authenticated;

-- 4. Dialog Attempts & 3-Model Bedrock Consensus Audits (strict owner-only RLS)
create table public.dialog_attempts (
  id                     bigint generated always as identity primary key,
  owner_id               text not null default auth.uid() references auth."user"(id) on delete cascade,
  objective_id           text not null references public.curriculum_objectives(id) on delete cascade,
  learner_response       text not null,
  handwriting_s3_key     text,
  overall_score          integer not null check (overall_score >= 0 and overall_score <= 100),
  concept_coverage       integer not null check (concept_coverage >= 0 and concept_coverage <= 100),
  reasoning_depth        integer not null check (reasoning_depth >= 0 and reasoning_depth <= 100),
  mastery_status         text not null check (mastery_status in ('needs_support', 'developing', 'mastered')),
  demonstrated_concepts  jsonb not null default '[]'::jsonb,
  missing_concepts       jsonb not null default '[]'::jsonb,
  detected_misconceptions jsonb not null default '[]'::jsonb,
  efal_fairness_note     text not null default '',
  learner_feedback       text not null,
  socratic_followup      text not null,
  panel_audit            jsonb not null default '{}'::jsonb,
  created_at             timestamptz not null default now()
);

create index dialog_attempts_owner_created_idx on public.dialog_attempts (owner_id, created_at desc);
create index dialog_attempts_objective_idx on public.dialog_attempts (objective_id);

alter table public.dialog_attempts enable row level security;

create policy "dialog_attempts_select_own" on public.dialog_attempts
  for select to authenticated using ((select auth.uid()) = owner_id);

create policy "dialog_attempts_insert_own" on public.dialog_attempts
  for insert to authenticated with check ((select auth.uid()) = owner_id);

create policy "dialog_attempts_delete_own" on public.dialog_attempts
  for delete to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, delete on public.dialog_attempts to authenticated;

-- 5. Socratic Study Coach Messages (strict owner-only RLS)
create table public.coach_messages (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  attempt_id bigint not null references public.dialog_attempts(id) on delete cascade,
  sender     text not null check (sender in ('learner', 'coach')),
  message    text not null,
  created_at timestamptz not null default now()
);

create index coach_messages_owner_attempt_idx on public.coach_messages (owner_id, attempt_id, created_at asc);

alter table public.coach_messages enable row level security;

create policy "coach_messages_select_own" on public.coach_messages
  for select to authenticated using ((select auth.uid()) = owner_id);

create policy "coach_messages_insert_own" on public.coach_messages
  for insert to authenticated with check ((select auth.uid()) = owner_id);

create policy "coach_messages_delete_own" on public.coach_messages
  for delete to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, delete on public.coach_messages to authenticated;

-- 6. Reference Curriculum Seed: Grade 12 CAPS Mathematics & Physical Sciences
insert into public.curriculum_topics (id, subject, grade, caps_code, title, summary, prerequisite_topic_id, sort_order)
values
  ('math-sequences', 'Mathematics', 12, 'CAPS-M12-P1-T1', 'Sequences & Series', 'Arithmetic, geometric, and quadratic number patterns including convergence of infinite geometric series.', null, 1),
  ('math-calculus', 'Mathematics', 12, 'CAPS-M12-P1-T4', 'Differential Calculus', 'First principles, stationary points, concavity, and real-world optimisation problems.', 'math-sequences', 2),
  ('math-trig', 'Mathematics', 12, 'CAPS-M12-P2-T3', 'Trigonometric Identities & Equations', 'Compound angles, double angles, general solutions, and restrictions on trigonometric expressions.', null, 3),
  ('phys-newton', 'Physical Sciences', 12, 'CAPS-PS12-P1-T1', 'Momentum, Impulse & Vertical Projectile Motion', 'Conservation of linear momentum, elastic vs inelastic collisions, and motion under gravity alone.', null, 4),
  ('phys-work-energy', 'Physical Sciences', 12, 'CAPS-PS12-P1-T2', 'Work, Energy & Power', 'Work-energy theorem, conservative vs non-conservative forces, and mechanical energy conservation.', 'phys-newton', 5),
  ('phys-equilibrium', 'Physical Sciences', 12, 'CAPS-PS12-P2-T3', 'Chemical Equilibrium & Le Chatelier', 'Dynamic equilibrium in closed systems, Kc interpretation, and stress-response shifts.', null, 6);

insert into public.curriculum_objectives (id, topic_id, bloom_level, title, description, socratic_prompt, key_concepts, common_misconceptions, caps_memo_guidance, sort_order)
values
  (
    'obj-math-conv-geom',
    'math-sequences',
    'understand',
    'Condition for Convergence of an Infinite Geometric Series',
    'Explain why an infinite geometric series converges only when -1 < r < 1 and what happens to the terms as n approaches infinity.',
    'A classmate argues that because a geometric series has infinitely many terms, its sum must always grow to infinity. Explain in your own words why an infinite geometric series can have a finite sum, what condition the common ratio r must satisfy, and why r = 1 or r = -1 fails.',
    '["common ratio condition -1 < r < 1", "terms shrink toward zero as n grows", "partial sums approach a finite limit S_infinity = a / (1 - r)", "at r = 1 or r = -1 terms do not shrink to zero"]'::jsonb,
    '[{"code":"CONV-POS-ONLY","label":"Forgetting negative r values","explanation":"Learners often write r < 1 instead of -1 < r < 1, allowing r = -2 which diverges."},{"code":"CONV-INCLUDE-ONE","label":"Including r = 1 or r = -1","explanation":"Writing -1 <= r <= 1 fails because at r = 1 every term equals a and the sum grows without bound."}]'::jsonb,
    'Award full conceptual credit if learner explains that |r| < 1 (or -1 < r < 1) makes r^n approach 0 so each added term becomes negligible and partial sums settle at a/(1-r). Do not penalise informal English if mathematical meaning is sound.',
    1
  ),
  (
    'obj-math-quad-pattern',
    'math-sequences',
    'analyze',
    'Constant Second Difference in Quadratic Number Patterns',
    'Connect the constant second difference of a quadratic sequence to the coefficient a in T_n = an^2 + bn + c.',
    'Given a sequence whose first differences are 5, 9, 13, 17..., explain how you know this sequence is quadratic rather than arithmetic, and explain how the constant second difference determines the value of a in T_n = an^2 + bn + c.',
    '["first differences are not constant so not arithmetic", "second differences are constant (4) confirming quadratic", "relationship 2a equals the constant second difference", "therefore a = 2"]'::jsonb,
    '[{"code":"QUAD-A-EQUALS-D2","label":"Setting a equal to the second difference instead of 2a","explanation":"Learners frequently confuse a = 4 instead of 2a = 4 -> a = 2."}]'::jsonb,
    'CAPS NSC P1 standard: constant second difference = 2a. Here second difference is 4, so 2a = 4 and a = 2. Reward clear causal explanation over formula memorisation.',
    2
  ),
  (
    'obj-math-first-principles',
    'math-calculus',
    'understand',
    'Meaning of the Limit in Differentiation from First Principles',
    'Explain why h cannot simply be substituted as 0 immediately in f''(x) = lim(h->0) [f(x+h) - f(x)] / h and what the derivative represents geometrically.',
    'When differentiating f(x) = x^2 from first principles, why can we not substitute h = 0 right at the start, what algebraic step allows us to evaluate the limit, and what does the resulting expression 2x tell us about the graph of f(x)?',
    '["substituting h=0 early gives 0/0 undefined", "factoring and cancelling h before taking limit", "secant gradient approaches tangent gradient as h->0", "2x gives the instantaneous gradient at any point x"]'::jsonb,
    '[{"code":"CALC-DROP-LIM","label":"Dropping limit notation or setting h=0 before cancelling","explanation":"Substituting h=0 into the fraction causes division by zero; h approaches 0 without equalling 0 until simplified."},{"code":"CALC-GRADIENT-YVAL","label":"Confusing derivative f''(x) with y-value f(x)","explanation":"2x is the gradient of the tangent at x, not the height of the curve."}]'::jsonb,
    'NSC Memo P1: Must recognise division by zero (0/0 indeterminate), algebraic cancellation of h from numerator and denominator, and geometric meaning as gradient of tangent / instantaneous rate of change.',
    3
  ),
  (
    'obj-math-turning-points',
    'math-calculus',
    'evaluate',
    'Distinguishing Local Maxima, Minima & Points of Inflection',
    'Use the first and second derivatives to classify stationary points and identify concavity changes on a cubic graph.',
    'Suppose a cubic function f(x) has f''(2) = 0. Does that guarantee x = 2 is a local turning point (maximum or minimum)? Explain how you would test whether x = 2 is a local maximum, a local minimum, or a stationary point of inflection.',
    '["f''(2)=0 only confirms horizontal tangent / stationary point", "sign change of f''(x) around x=2 confirms turning point", "second derivative test: f''''(2) < 0 local max, f''''(2) > 0 local min", "if f''''(2) = 0 and concavity changes without f'' changing sign, it is an inflection point"]'::jsonb,
    '[{"code":"CALC-ZERO-ALWAYS-TP","label":"Assuming f''(x) = 0 always means a turning point","explanation":"Functions like f(x) = (x-2)^3 have f''(2) = 0 yet no local extremum—only a horizontal point of inflection."},{"code":"CALC-SECOND-DERIV-SIGN","label":"Reversing f''''(x) sign rule","explanation":"Learners often think f''''(x) > 0 means maximum because > 0 sounds bigger, when > 0 actually means concave up (minimum)."}]'::jsonb,
    'Accept either sign-table reasoning on f''(x) or second-derivative concavity reasoning. Explicitly credit EFAL learners who describe curving upwards/downwards or slope going from positive to negative.',
    4
  ),
  (
    'obj-math-trig-restrictions',
    'math-trig',
    'analyze',
    'Restrictions on Trigonometric Identities',
    'Identify values of theta where a trigonometric identity is undefined due to division by zero or asymptotes of tan(theta).',
    'When proving the identity tan(x) * cos(x) = sin(x), a learner claims the identity is true for every real angle x. Explain why that claim is incomplete and describe which angles x must be excluded and why.',
    '["tan(x) = sin(x)/cos(x) requires cos(x) != 0", "division by zero makes LHS undefined even though RHS sin(x) exists", "excluded angles are x = 90° + k*180° (k in Z)", "identities only hold where both sides are defined"]'::jsonb,
    '[{"code":"TRIG-IGNORE-TAN","label":"Forgetting implicit denominator inside tan(x)","explanation":"Because tan(x) has no visible fraction bar, learners miss that cos(x) = 0 makes tan(x) undefined."},{"code":"TRIG-ONLY-90","label":"Listing only 90 degrees instead of general solution","explanation":"Cos(x) = 0 repeats every 180 degrees (90°, 270°, -90°, ...)."}]'::jsonb,
    'NSC P2: Learner should identify cos(x) != 0 because tan(x) = sin(x)/cos(x), and state x != 90° + k·180°, k ∈ Z (or equivalent in radians).',
    5
  ),
  (
    'obj-math-trig-compound',
    'math-trig',
    'apply',
    'Why sin(A + B) Is Not Equal to sin(A) + sin(B)',
    'Disprove the linearity misconception for trigonometric functions and justify using the compound angle identity.',
    'A friend writes sin(30° + 60°) = sin(30°) + sin(60°) in an exam. Show clearly why their step is wrong using a counterexample or reasoning, and explain what identity should be used instead to expand sin(A + B).',
    '["sin(30°+60°) = sin(90°) = 1", "sin(30°)+sin(60°) = 0.5 + sqrt(3)/2 ≈ 1.366 != 1", "sine is non-linear and bounded between -1 and 1", "correct expansion: sin(A+B) = sin(A)cos(B) + cos(A)sin(B)"]'::jsonb,
    '[{"code":"TRIG-LINEAR-DIST","label":"Distributing trig functions like multiplication","explanation":"Treating sin(A+B) like k(A+B) ignores that sin is a non-linear function."}]'::jsonb,
    'Award full marks when learner disproves with concrete evaluation (LHS=1, RHS≈1.37 > 1 impossible for sine!) and cites sinAcosB + cosAsinB.',
    6
  ),
  (
    'obj-phys-vpm-top',
    'phys-newton',
    'understand',
    'Velocity vs Acceleration at Maximum Height in Vertical Projectile Motion',
    'Distinguish instantaneous velocity from gravitational acceleration at the highest point of a ball thrown vertically upwards.',
    'A ball is thrown vertically upwards into the air (ignore air resistance). At the exact instant the ball reaches its maximum height, a student says: "Both the velocity and the acceleration of the ball are zero because it stops moving." Evaluate this statement and explain what is actually happening to velocity, net force, and acceleration.',
    '["instantaneous velocity is 0 m/s at maximum height", "gravitational force still acts downward throughout the motion", "acceleration remains 9.8 m/s^2 downwards (NOT zero)", "if acceleration were zero the ball would hover motionless instead of falling back"]'::jsonb,
    '[{"code":"VPM-ACCEL-ZERO-TOP","label":"Believing acceleration is zero at maximum height","explanation":"Very common Matric misconception: equating zero velocity with zero acceleration, forgetting gravity never switches off."},{"code":"VPM-UPWARD-FORCE","label":"Inventing a lingering upward force of the throw","explanation":"Once the ball leaves the hand, only gravity acts on it."}]'::jsonb,
    'DBE CAPS Physical Sciences P1: Clearly separate v = 0 m·s⁻¹ from a = 9.8 m·s⁻² downwards due to constant gravitational force F_g. Reward intuitive reasoning like "velocity is changing from upward to downward so acceleration cannot be zero."',
    7
  ),
  (
    'obj-phys-impulse-airbag',
    'phys-newton',
    'apply',
    'Using Impulse-Momentum (F_net * Δt = Δp) to Explain Car Airbags',
    'Explain how airbags reduce injury in a collision by lengthening contact time for the same change in momentum.',
    'Using the physics relationship between net force, contact time, and change in momentum, explain how a car airbag reduces the severity of injury to a driver during a sudden crash. Be explicit about which quantity stays the same and which quantities change.',
    '["driver undergoes the same change in momentum Δp (from v to 0)", "airbag increases the contact/stopping time Δt", "since F_net = Δp / Δt, F_net is inversely proportional to Δt for constant Δp", "therefore the average net force exerted on the driver decreases"]'::jsonb,
    '[{"code":"IMP-REDUCES-DP","label":"Claiming airbags reduce the change in momentum","explanation":"The driver still goes from the same initial speed to rest, so Δp is unchanged—only Δt increases."},{"code":"IMP-SOFT-NO-PHYSICS","label":"Giving everyday softness answer without linking Δt and F_net","explanation":"NSC exams require linking constant Δp, increased Δt, and decreased F_net via F_net = Δp/Δt."}]'::jsonb,
    'NSC Marking Guideline: 3 core bullets — (1) Δp is the same, (2) Δt increases, (3) F_net = Δp/Δt so F_net decreases. Accept plain-language phrasing for EFAL learners.',
    8
  ),
  (
    'obj-phys-elastic-collision',
    'phys-newton',
    'analyze',
    'Elastic vs Inelastic Collisions in an Isolated System',
    'Differentiate conservation of linear momentum from conservation of kinetic energy during collisions.',
    'Two trolleys collide on a frictionless track and stick together after impact. Is linear momentum conserved? Is kinetic energy conserved? Explain how it is possible for one quantity to be conserved while the other is not.',
    '["total linear momentum is conserved in an isolated system (no external net force)", "total kinetic energy is NOT conserved because trolleys stick together (inelastic)", "missing kinetic energy converts into heat, sound, and deformation", "momentum conservation depends on zero net external force, not on energy form"]'::jsonb,
    '[{"code":"COLL-BOTH-LOST","label":"Thinking momentum is lost in an inelastic collision","explanation":"Linear momentum is conserved in BOTH elastic and inelastic collisions as long as the system is isolated."},{"code":"COLL-ENERGY-DESTROYED","label":"Saying kinetic energy is destroyed instead of transformed","explanation":"Total energy is conserved; kinetic energy transforms into thermal/sound/deformation energy."}]'::jsonb,
    'CAPS P1: Must affirm momentum conservation (isolated system) and deny kinetic energy conservation (transformed to heat/sound/deformation).',
    9
  ),
  (
    'obj-phys-work-energy',
    'phys-work-energy',
    'apply',
    'Work-Energy Theorem with Friction on an Inclined Plane',
    'Explain why mechanical energy is not conserved when friction acts, yet the work-energy theorem still holds.',
    'A crate slides down a rough inclined plane with friction. Explain why the principle of conservation of mechanical energy cannot be used directly here, and explain how the work-energy theorem (W_net = ΔE_k) accounts for friction.',
    '["friction is a non-conservative force doing negative work", "mechanical energy decreases by the work done by friction (W_nc = ΔE_p + ΔE_k)", "net work W_net includes gravity and friction (normal force does zero work)", "W_net equals the change in kinetic energy ΔE_k"]'::jsonb,
    '[{"code":"WEP-NORMAL-WORK","label":"Including work done by the normal force","explanation":"Normal force acts at 90 degrees to displacement (cos 90° = 0), so it does zero work."},{"code":"WEP-SIGN-FRICTION","label":"Making work done by friction positive","explanation":"Friction opposes motion (angle 180°, cos 180° = -1), so W_f is negative."}]'::jsonb,
    'CAPS P1: Recognise friction as non-conservative (energy dissipated as heat), W_nc = ΔE_k + ΔE_p, and W_net = W_g + W_f = ΔE_k with W_N = 0.',
    10
  ),
  (
    'obj-phys-dynamic-eq',
    'phys-equilibrium',
    'understand',
    'Dynamic Chemical Equilibrium vs Equal Concentrations',
    'Clarify what is equal and what is constant when a reversible reaction reaches dynamic equilibrium in a closed system.',
    'In a closed flask, N2(g) + 3H2(g) ⇌ 2NH3(g) reaches chemical equilibrium. A learner writes: "At equilibrium, the reaction has stopped and the concentrations of reactants and products are equal." Identify both errors in their statement and explain what dynamic equilibrium actually means.',
    '["reaction does NOT stop — forward and reverse reactions continue simultaneously", "rate of forward reaction equals rate of reverse reaction", "concentrations of reactants and products remain CONSTANT, not necessarily equal", "requires a closed system so no matter enters or escapes"]'::jsonb,
    '[{"code":"EQ-CONC-EQUAL","label":"Equating constant concentration with equal concentration","explanation":"Very frequent Matric error: rates are equal, concentrations are merely constant."},{"code":"EQ-REACTION-STOPS","label":"Thinking equilibrium means the reaction stopped","explanation":"Equilibrium is dynamic: molecules keep reacting in both directions at the same rate."}]'::jsonb,
    'NSC P2 Gold Standard: Forward rate = reverse rate (dynamic, ongoing), concentrations remain constant (not equal), closed system.',
    11
  ),
  (
    'obj-phys-le-chatelier-temp',
    'phys-equilibrium',
    'evaluate',
    'Temperature Changes, Le Chatelier''s Principle & Kc',
    'Predict how increasing temperature affects an exothermic equilibrium and explain why only temperature changes the equilibrium constant Kc.',
    'For the exothermic Haber process N2(g) + 3H2(g) ⇌ 2NH3(g) (ΔH < 0) at equilibrium, the temperature is increased. Use Le Chatelier''s Principle to explain which reaction is favoured, what happens to the yield of NH3, and how the value of Kc changes.',
    '["ΔH < 0 means forward reaction is exothermic and reverse is endothermic", "increasing temperature favours the endothermic (reverse) reaction to absorb added heat", "amount/concentration of NH3 decreases while N2 and H2 increase", "Kc decreases because [products]/[reactants] decreases; only temperature changes Kc"]'::jsonb,
    '[{"code":"LC-EXO-FAVOURED","label":"Thinking higher temperature favours the exothermic reaction","explanation":"Adding heat stresses the system; it responds by favouring the ENDOTHERMIC direction that absorbs heat."},{"code":"LC-KC-CONSTANT","label":"Claiming Kc stays constant when temperature changes","explanation":"Pressure and concentration leave Kc unchanged, but temperature DOES change Kc."}]'::jsonb,
    'NSC P2: Must state reverse/endothermic reaction is favoured, [NH3] decreases, [N2] & [H2] increase, and Kc decreases.',
    12
  );
