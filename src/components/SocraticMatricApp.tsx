'use client'

import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Cpu, GraduationCap, Loader2, LogOut, Users } from 'lucide-react'
import { getBackendClient, isBackendConfigured } from '@/lib/amplify-client'
import type {
  CurriculumObjective,
  CurriculumTopic,
  DialogAttempt,
  QuizSession,
  UserProfile,
} from '@/lib/types'
import { ArchitectureModal } from './ArchitectureModal'
import { AuthGate } from './AuthGate'
import { LearnerWorkspace } from './LearnerWorkspace'
import { TeacherDashboard } from './TeacherDashboard'

export function SocraticMatricApp() {
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [topics, setTopics] = useState<CurriculumTopic[]>([])
  const [objectives, setObjectives] = useState<CurriculumObjective[]>([])
  const [attempts, setAttempts] = useState<DialogAttempt[]>([])
  const [quizSessions, setQuizSessions] = useState<QuizSession[]>([])
  const [activeTab, setActiveTab] = useState<'learner' | 'teacher'>('learner')
  const [showArchModal, setShowArchModal] = useState(false)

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

    const [topicsRes, objectivesRes, attemptsRes, quizzesRes] = await Promise.all([
      backend.from('curriculum_topics').select('*').order('sort_order', { ascending: true }),
      backend.from('curriculum_objectives').select('*').order('sort_order', { ascending: true }),
      backend.from('dialog_attempts').select('*').order('created_at', { ascending: false }),
      backend.from('quiz_sessions').select('*').order('created_at', { ascending: false }),
    ])

    const resolvedProfile = (prof as UserProfile) ?? {
      id: sessionUser.id,
      display_name: sessionUser.name || 'Matric Learner',
      role: 'learner',
      school_name: 'South African Public High School',
      home_language: 'EFAL',
      grade: 12,
    }

    setProfile(resolvedProfile)
    setTopics((topicsRes.data ?? []) as CurriculumTopic[])
    setObjectives((objectivesRes.data ?? []) as CurriculumObjective[])
    setAttempts((attemptsRes.data ?? []) as DialogAttempt[])
    setQuizSessions((quizzesRes.data ?? []) as QuizSession[])
    setActiveTab(resolvedProfile.role === 'teacher' ? 'teacher' : 'learner')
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
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8faf9]">
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
          Checking sign-in...
        </div>
      </div>
    )
  }

  if (!profile) {
    return <AuthGate onAuthenticated={loadAuthenticatedWorkspace} />
  }

  return (
    <div className="min-h-screen bg-[#f8faf9]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-slate-900">SocraticMatric</div>
              <div className="text-[11px] text-slate-500">
                {profile.display_name} · {profile.school_name}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profile.role === 'teacher' && (
              <div className="flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('teacher')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    activeTab === 'teacher' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Teacher Hub
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('learner')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    activeTab === 'learner' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Learner View
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowArchModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Cpu className="h-3.5 w-3.5 text-emerald-700" />
              <span className="hidden sm:inline">AWS Stack &amp; Cost</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'teacher' && profile.role === 'teacher' ? (
          <TeacherDashboard
            topics={topics}
            onObjectivePublished={(obj) => setObjectives((prev) => [...prev, obj])}
          />
        ) : (
          <LearnerWorkspace
            profile={profile}
            topics={topics}
            objectives={objectives}
            attempts={attempts}
            quizSessions={quizSessions}
            onAttemptCreated={(attempt) => setAttempts((prev) => [attempt, ...prev])}
            onQuizCompleted={(session) => setQuizSessions((prev) => [session, ...prev])}
          />
        )}
      </main>

      <ArchitectureModal open={showArchModal} onClose={() => setShowArchModal(false)} />
    </div>
  )
}
