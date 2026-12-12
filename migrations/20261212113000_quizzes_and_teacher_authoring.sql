-- Additive migration: Timed NSC Self-Check Quizzes + Teacher-Authored CAPS Objectives + KaTeX LaTeX prompts
-- Never modifies earlier applied migration 20261212091500_init_socratic_matric.sql.

-- 1. Timed NSC Self-Check Quiz Sessions (strict owner-only RLS)
create table public.quiz_sessions (
  id               bigint generated always as identity primary key,
  owner_id         text not null default auth.uid() references auth."user"(id) on delete cascade,
  subject          text not null check (subject in ('Mathematics', 'Physical Sciences', 'Mixed')),
  score            integer not null check (score >= 0 and score <= 100),
  correct_count    integer not null check (correct_count >= 0),
  total_questions  integer not null check (total_questions > 0),
  duration_seconds integer not null check (duration_seconds >= 0),
  weak_topics      jsonb not null default '[]'::jsonb,
  answers          jsonb not null default '[]'::jsonb,
  created_at       timestamptz not null default now()
);

create index quiz_sessions_owner_created_idx on public.quiz_sessions (owner_id, created_at desc);

alter table public.quiz_sessions enable row level security;

create policy "quiz_sessions_select_own" on public.quiz_sessions
  for select to authenticated using ((select auth.uid()) = owner_id);

create policy "quiz_sessions_insert_own" on public.quiz_sessions
  for insert to authenticated with check ((select auth.uid()) = owner_id);

create policy "quiz_sessions_delete_own" on public.quiz_sessions
  for delete to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, delete on public.quiz_sessions to authenticated;

-- 2. Teacher-authored objective attribution (nullable/defaulted safely for existing rows)
alter table public.curriculum_objectives
  add column if not exists authored_by text references auth."user"(id) on delete set null,
  add column if not exists created_at timestamptz not null default now();

-- 3. Upgrade seeded CAPS prompts with clean inline LaTeX ($...$) for KaTeX rendering
update public.curriculum_objectives
set socratic_prompt = 'A classmate argues that because a geometric series has infinitely many terms, its sum must always grow to infinity. Explain in your own words why an infinite geometric series can have a finite sum $S_\infty = \frac{a}{1 - r}$, what condition the common ratio $r$ must satisfy ($-1 < r < 1$), and why $r = 1$ or $r = -1$ fails.'
where id = 'obj-math-conv-geom';

update public.curriculum_objectives
set socratic_prompt = 'Given a sequence whose first differences are $5, 9, 13, 17, \dots$, explain how you know this sequence is quadratic rather than arithmetic, and explain how the constant second difference determines the value of $a$ in $T_n = an^2 + bn + c$.'
where id = 'obj-math-quad-pattern';

update public.curriculum_objectives
set socratic_prompt = 'When differentiating $f(x) = x^2$ from first principles using $f''(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}$, why can we not substitute $h = 0$ right at the start, what algebraic step allows us to evaluate the limit, and what does the resulting expression $2x$ tell us about the graph of $f(x)$?'
where id = 'obj-math-first-principles';

update public.curriculum_objectives
set socratic_prompt = 'Suppose a cubic function $f(x)$ has $f''(2) = 0$. Does that guarantee $x = 2$ is a local turning point (maximum or minimum)? Explain how you would test whether $x = 2$ is a local maximum, a local minimum, or a stationary point of inflection using $f''(x)$ or $f''''(x)$.'
where id = 'obj-math-turning-points';

update public.curriculum_objectives
set socratic_prompt = 'When proving the identity $\tan(x)\cos(x) = \sin(x)$, a learner claims the identity is true for every real angle $x$. Explain why that claim is incomplete and describe which angles $x$ must be excluded and why.'
where id = 'obj-math-trig-restrictions';

update public.curriculum_objectives
set socratic_prompt = 'A friend writes $\sin(30^\circ + 60^\circ) = \sin(30^\circ) + \sin(60^\circ)$ in an exam. Show clearly why their step is wrong using a counterexample or reasoning, and explain what identity should be used instead to expand $\sin(A + B)$.'
where id = 'obj-math-trig-compound';

update public.curriculum_objectives
set socratic_prompt = 'Using the impulse-momentum relationship $F_{\text{net}}\Delta t = \Delta p$, explain how a car airbag reduces the severity of injury to a driver during a sudden crash. Be explicit about which quantity stays the same and which quantities change.'
where id = 'obj-phys-impulse-airbag';

update public.curriculum_objectives
set socratic_prompt = 'A crate slides down a rough inclined plane with friction. Explain why the principle of conservation of mechanical energy cannot be used directly here, and explain how the work-energy theorem ($W_{\text{net}} = \Delta E_k$) accounts for friction.'
where id = 'obj-phys-work-energy';

update public.curriculum_objectives
set socratic_prompt = 'In a closed flask, $\text{N}_2(g) + 3\text{H}_2(g) \rightleftharpoons 2\text{NH}_3(g)$ reaches chemical equilibrium. A learner writes: "At equilibrium, the reaction has stopped and the concentrations of reactants and products are equal." Identify both errors in their statement and explain what dynamic equilibrium actually means.'
where id = 'obj-phys-dynamic-eq';

update public.curriculum_objectives
set socratic_prompt = 'For the exothermic Haber process $\text{N}_2(g) + 3\text{H}_2(g) \rightleftharpoons 2\text{NH}_3(g)$ ($\Delta H < 0$) at equilibrium, the temperature is increased. Use Le Chatelier''s Principle to explain which reaction is favoured, what happens to the yield of $\text{NH}_3$, and how the value of $K_c$ changes.'
where id = 'obj-phys-le-chatelier-temp';
