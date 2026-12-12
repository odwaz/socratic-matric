'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardList,
  Loader2,
  LogOut,
  Menu,
  PenLine,
  ShieldCheck,
  Timer,
  TrendingUp,
  X,
} from 'lucide-react'
import { getBackendClient, isBackendConfigured } from '@/lib/amplify-client'
import type {
  CurriculumObjective,
  CurriculumTopic,
  DialogAttempt,
  QuizSession,
  UserProfile,
} from '@/lib/types'
import { AdminDashboard } from './AdminDashboard'
import { AuthGate } from './AuthGate'
import { LearnerWorkspace } from './LearnerWorkspace'
import { TeacherDashboard } from './TeacherDashboard'

export type AppSection =
  | 'study'
  | 'quiz'
  | 'progress'
  | 'class-pulse'
  | 'roster'
  | 'author'
  | 'admin-calibration'
  | 'admin-users'

export function SocraticMatricApp() {
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [topics, setTopics] = useState<CurriculumTopic[]>([])
  const [objectives, setObjectives] = useState<CurriculumObjective[]>([])
  const [attempts, setAttempts] = useState<DialogAttempt[]>([])
  const [quizSessions, setQuizSessions] = useState<QuizSession[]>([])
  const [section, setSection] = useState<AppSection>('study')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const loadAuthenticatedWorkspace = useCallback(async () => {
    if (!isBackendConfigured()) {
      setProfile(null)
      setCheckingAuth(false)
      return
    }

    const backend = getBackendClient()
    const { data: sessionData } = await backend.auth.getSession()
    const sessionUser = sessionData?.session?.user

    if (!sessionUser?.id) {
      setProfile(null)
      setCheckingAuth(false)
      return
    }

    let { data: prof } = await backend
      .from('user_profiles')
      .select('*')
      .eq('id', sessionUser.id)
      .maybeSingle()

    if (!prof) {
      const upserted = await backend
        .from('user_profiles')
        .upsert(
          {
            id: sessionUser.id,
            display_name: sessionUser.name || sessionUser.email?.split('@')[0] || 'Matric Learner',
            role: 'learner',
            school_name: 'South African Public High School',
            home_language: 'isiXhosa (EFAL)',
            grade: 12,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single()
      prof = upserted.data
    }

    const resolvedProfile = (prof as UserProfile) ?? {
      id: sessionUser.id,
      display_name: sessionUser.name || 'Matric Learner',
      role: 'learner',
      school_name: 'South African Public High School',
      home_language: 'EFAL',
      grade: 12,
    }

    const [topicsRes, objectivesRes, attemptsRes, quizzesRes] = await Promise.all([
      backend.from('curriculum_topics').select('*').order('sort_order', { ascending: true }),
      backend.from('curriculum_objectives').select('*').order('sort_order', { ascending: true }),
      resolvedProfile.role === 'learner'
        ? backend.from('dialog_attempts').select('*').order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
      resolvedProfile.role === 'learner'
        ? backend.from('quiz_sessions').select('*').order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
    ])

    setProfile(resolvedProfile)
    setTopics((topicsRes.data ?? []) as CurriculumTopic[])
    setObjectives((objectivesRes.data ?? []) as CurriculumObjective[])
    setAttempts((attemptsRes.data ?? []) as DialogAttempt[])
    setQuizSessions((quizzesRes.data ?? []) as QuizSession[])
    setSection(
      resolvedProfile.role === 'admin'
        ? 'admin-calibration'
        : resolvedProfile.role === 'teacher'
          ? 'class-pulse'
          : 'study'
    )
    setCheckingAuth(false)
  }, [])

  useEffect(() => {
    loadAuthenticatedWorkspace().catch(() => setCheckingAuth(false))
  }, [loadAuthenticatedWorkspace])

  async function handleSignOut() {
    if (isBackendConfigured()) {
      await getBackendClient().auth.signOut()
    }
    setProfile(null)
    setAttempts([])
    setQuizSessions([])
    setMobileNavOpen(false)
  }

  function navigateTo(next: AppSection) {
    setSection(next)
    setMobileNavOpen(false)
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F3EC]">
        <div className="flex items-center gap-2.5 border border-[#DDD5C5] bg-[#FDFCF9] px-5 py-3.5 text-sm text-[#4C5954]">
          <Loader2 className="h-4 w-4 animate-spin text-[#154D38]" />
          Restoring session...
        </div>
      </div>
    )
  }

  if (!profile) {
    return <AuthGate onAuthenticated={loadAuthenticatedWorkspace} />
  }

  // Strictly separated role navigation — no cross-role learner drill UI for Teachers or Admins
  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#11241E] text-[#E6E2D8]">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div>
            <div className="font-editorial text-xl font-medium tracking-tight text-[#FDFCF9]">
              SocraticMatric
            </div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-[#9AB3A8]">
              {profile.role === 'admin'
                ? 'District Governance'
                : profile.role === 'teacher'
                  ? 'Educator Workspace'
                  : 'CAPS Grade 12'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="p-1 text-[#9AB3A8] hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-6 px-3 py-5">
          {profile.role === 'admin' && (
            <>
              <NavGroup label="District Governance">
                <NavItem
                  active={section === 'admin-calibration'}
                  icon={<Activity className="h-4 w-4" />}
                  label="Calibration Lab"
                  onClick={() => navigateTo('admin-calibration')}
                />
                <NavItem
                  active={section === 'admin-users'}
                  icon={<ShieldCheck className="h-4 w-4" />}
                  label="Users & Roles"
                  onClick={() => navigateTo('admin-users')}
                />
              </NavGroup>
              <NavGroup label="School Oversight">
                <NavItem
                  active={section === 'class-pulse'}
                  icon={<BarChart3 className="h-4 w-4" />}
                  label="School Class Pulse"
                  onClick={() => navigateTo('class-pulse')}
                />
                <NavItem
                  active={section === 'roster'}
                  icon={<ClipboardList className="h-4 w-4" />}
                  label="Learner Evidence"
                  onClick={() => navigateTo('roster')}
                />
              </NavGroup>
            </>
          )}

          {profile.role === 'teacher' && (
            <NavGroup label="Classroom">
              <NavItem
                active={section === 'class-pulse'}
                icon={<BarChart3 className="h-4 w-4" />}
                label="Class Pulse"
                onClick={() => navigateTo('class-pulse')}
              />
              <NavItem
                active={section === 'roster'}
                icon={<ClipboardList className="h-4 w-4" />}
                label="Learner Roster"
                onClick={() => navigateTo('roster')}
              />
              <NavItem
                active={section === 'author'}
                icon={<PenLine className="h-4 w-4" />}
                label="Curriculum & Authoring"
                onClick={() => navigateTo('author')}
              />
            </NavGroup>
          )}

          {profile.role === 'learner' && (
            <NavGroup label="My Studies">
              <NavItem
                active={section === 'study'}
                icon={<BookOpen className="h-4 w-4" />}
                label="Study Studio"
                onClick={() => navigateTo('study')}
              />
              <NavItem
                active={section === 'quiz'}
                icon={<Timer className="h-4 w-4" />}
                label="Timed NSC Drills"
                badge={quizSessions.length > 0 ? String(quizSessions.length) : undefined}
                onClick={() => navigateTo('quiz')}
              />
              <NavItem
                active={section === 'progress'}
                icon={<TrendingUp className="h-4 w-4" />}
                label="Progress & History"
                onClick={() => navigateTo('progress')}
              />
            </NavGroup>
          )}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-[#FDFCF9]">{profile.display_name}</div>
            <div className="truncate text-[11px] text-[#9AB3A8]">{profile.school_name}</div>
          </div>
          <span className="shrink-0 border border-white/20 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#E5C185]">
            {profile.role}
          </span>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-3 flex w-full items-center justify-center gap-2 border border-white/15 py-2 text-xs font-medium text-[#D6D2C7] transition hover:border-white/30 hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#F6F3EC]">
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {sidebarContent}
      </aside>

      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-[#E4DDD0] bg-[#11241E] px-4 py-3 text-[#FDFCF9] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="inline-flex items-center gap-2 text-sm font-medium"
        >
          <Menu className="h-5 w-5" />
          <span className="font-editorial text-lg">SocraticMatric</span>
        </button>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#E5C185]">
          {profile.role} · {profile.display_name}
        </span>
      </div>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-64 shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      <main className="min-w-0 flex-1 pt-14 lg:pl-64 lg:pt-0">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-10">
          {profile.role === 'admin' && (section === 'admin-calibration' || section === 'admin-users') ? (
            <AdminDashboard
              activeView={section === 'admin-users' ? 'users' : 'calibration'}
              currentUserId={profile.id}
            />
          ) : profile.role === 'teacher' || profile.role === 'admin' ? (
            <TeacherDashboard
              activeView={section === 'author' ? 'author' : section === 'roster' ? 'roster' : 'analytics'}
              topics={topics}
              objectives={objectives}
              onObjectivePublished={(obj) => setObjectives((prev) => [...prev, obj])}
            />
          ) : (
            <LearnerWorkspace
              activeView={section === 'quiz' ? 'quiz' : section === 'progress' ? 'progress' : 'studio'}
              onChangeView={(v) => navigateTo(v === 'quiz' ? 'quiz' : v === 'progress' ? 'progress' : 'study')}
              profile={profile}
              topics={topics}
              objectives={objectives}
              attempts={attempts}
              quizSessions={quizSessions}
              onAttemptCreated={(attempt) => setAttempts((prev) => [attempt, ...prev])}
              onQuizCompleted={(session) => setQuizSessions((prev) => [session, ...prev])}
            />
          )}
        </div>
      </main>
    </div>
  )
}

function NavGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7D9B8F]">
        {label}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}

function NavItem({
  active,
  icon,
  label,
  badge,
  onClick,
}: {
  active: boolean
  icon: React.ReactNode
  label: string
  badge?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-xs font-medium transition ${
        active
          ? 'border-l-2 border-[#E5C185] bg-white/10 text-[#FDFCF9]'
          : 'border-l-2 border-transparent text-[#B8C7C0] hover:bg-white/5 hover:text-white'
      }`}
    >
      <span className="flex items-center gap-2.5">
        {icon}
        {label}
      </span>
      {badge && <span className="font-mono text-[10px] text-[#E5C185]">{badge}</span>}
    </button>
  )
}
