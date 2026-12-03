import { ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { leftOnPurpose, useSession } from '@/hooks/use-session'
import type { Role } from '@/lib/types'
import { EmptyState } from '../feedback'
import { Title } from '../PageHeader'
import { Button } from '../ui/button'
import { Card } from '../ui/card'

/** Only same-site paths are accepted as a "return here after sign-in" target, never full URLs. */
export function safeNext(next: string | null): string | null {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : null
}

/** Pages behind sign-in. Visitors are sent to the sign-in page and brought back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { data } = useSession()
  const location = useLocation()
  if (data?.user) return children
  if (leftOnPurpose()) return <Navigate to="/" replace />
  const next = location.pathname + location.search
  return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
}

/** Landing, sign-in and sign-up: signed-in visitors go straight to their dashboard (or back where they were). */
export function PublicOnly({ children }: { children: ReactNode }) {
  const { data } = useSession()
  const [params] = useSearchParams()
  if (data?.user) return <Navigate to={safeNext(params.get('next')) ?? '/dashboard'} replace />
  return children
}

/** Pages for one role only. Everyone else gets a clear "no access" message. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { data } = useSession()
  if (data?.user?.role === role) return children
  return (
    <Card className="mx-auto mt-10 max-w-lg">
      <Title>No access</Title>
      <EmptyState icon={ShieldAlert} title="You do not have access to this page" action={<Button asChild><Link to="/dashboard">Back to dashboard</Link></Button>}>
        This area is for {role === 'admin' ? 'administrators' : role === 'trader' ? 'traders' : 'users posting orders'} only.
      </EmptyState>
    </Card>
  )
}
