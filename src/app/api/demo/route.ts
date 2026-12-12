import { DEMO_ACCOUNTS, ensureDemoEnvironmentSeeded } from '@/lib/demo-seed'

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { role?: 'learner' | 'teacher' }
    const role = body.role === 'teacher' ? 'teacher' : 'learner'
    await ensureDemoEnvironmentSeeded()
    const account = DEMO_ACCOUNTS[role]
    return Response.json({
      email: account.email,
      password: account.password,
      displayName: account.displayName,
      role: account.role,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to prepare demo environment.'
    return Response.json({ error: message }, { status: 500 })
  }
}
