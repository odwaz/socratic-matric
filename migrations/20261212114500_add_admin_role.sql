-- Additive migration: add 'admin' role to user_profiles for District/School Governance & 3-Model Calibration Lab
-- Safe non-destructive constraint update; preserves all existing learner and teacher rows.

alter table public.user_profiles
  drop constraint if exists user_profiles_role_check;

alter table public.user_profiles
  add constraint user_profiles_role_check
  check (role in ('learner', 'teacher', 'admin'));
