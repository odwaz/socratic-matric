import { DEMO_ACCOUNTS, ensureDemoEnvironmentSeeded } from '@/lib/demo-seed'
import type { UserRole } from '@/lib/types'

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { role?: UserRole }
    const role: UserRole =
      body.role === 'teacher' ? 'teacher' : body.role === 'admin' ? 'admin' : 'learner'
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
