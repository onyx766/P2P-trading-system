import { CircleAlert, FlaskConical, Info, RefreshCw, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '@/lib/query'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'
import { Card } from './ui/card'

type NoticeTone = 'info' | 'warning' | 'danger' | 'success'
const NOTICE: Record<NoticeTone, { box: string; icon: string; Icon: LucideIcon }> = {
  info: { box: 'border-sky-400/30 bg-sky-400/[0.07]', icon: 'text-sky-300', Icon: Info },
  warning: { box: 'border-amber-400/30 bg-amber-400/[0.07]', icon: 'text-amber-300', Icon: TriangleAlert },
  danger: { box: 'border-rose-400/35 bg-rose-400/[0.08]', icon: 'text-rose-300', Icon: CircleAlert },
  success: { box: 'border-primary/40 bg-primary/[0.08]', icon: 'text-primary', Icon: Info },
}

/** An inline message box. */
export function Notice({ tone = 'info', icon, title, children, className, role }: {
  tone?: NoticeTone; icon?: LucideIcon; title?: ReactNode; children?: ReactNode; className?: string; role?: 'alert' | 'status'
}) {
  const n = NOTICE[tone]
  const Icon = icon ?? n.Icon
  return (
    <div role={role} className={cn('flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed', n.box, className)}>
      <Icon className={cn('mt-0.5 size-4 shrink-0', n.icon)} aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn('text-foreground/85', title && 'mt-0.5')}>{children}</div>}
      </div>
    </div>
  )
}

/** Shown wherever transaction hashes are entered while the server runs with MOCK_CHAIN=true. */
export function DemoNotice({ className }: { className?: string }) {
  return (
    <Notice tone="warning" icon={FlaskConical} title="Demo mode" className={className}>
      Transaction hashes are not checked on-chain. Any 8 or more letters and digits are accepted.
    </Notice>
  )
}

/** Centered "nothing here yet" block with an icon and an optional action. */
export function EmptyState({ icon: Icon, title, children, action, className }: {
  icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      <span className="relative grid size-14 place-items-center rounded-2xl border border-primary/30 bg-primary/[0.07] text-primary shadow-[0_0_30px_-10px_var(--primary)]">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** A failed data load, with a retry button. */
export function LoadError({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <Card className={cn('border-rose-400/30', className)}>
      <EmptyState
        icon={CircleAlert}
        title="This could not be loaded"
        action={onRetry && <Button variant="outline" onClick={onRetry}><RefreshCw /> Try again</Button>}
      >
        {errorMessage(error)}
      </EmptyState>
    </Card>
  )
}
