import { CircleAlert, FlaskConical, Info, RefreshCw, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { errorMessage } from '@/lib/query'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'
import { Card } from './ui/card'

type NoticeTone = 'info' | 'warning' | 'danger' | 'success'
// A notice is a small ticket; its tone is a 2px rule on the left edge and the colour of its icon.
const NOTICE: Record<NoticeTone, { rule: string; icon: string; Icon: LucideIcon }> = {
  info: { rule: 'border-l-rule-strong', icon: 'text-ink-3', Icon: Info },
  warning: { rule: 'border-l-caution', icon: 'text-caution', Icon: TriangleAlert },
  danger: { rule: 'border-l-negative', icon: 'text-negative', Icon: CircleAlert },
  success: { rule: 'border-l-ledger', icon: 'text-ledger', Icon: Info },
}

/** An inline message box. */
export function Notice({ tone = 'info', icon, title, children, className, role }: {
  tone?: NoticeTone; icon?: LucideIcon; title?: ReactNode; children?: ReactNode; className?: string; role?: 'alert' | 'status'
}) {
  const n = NOTICE[tone]
  const Icon = icon ?? n.Icon
  return (
    <div role={role} className={cn('flex gap-3 rounded-md border border-l-2 border-rule bg-surface-1 px-4 py-3 text-sm leading-relaxed', n.rule, className)}>
      <Icon className={cn('mt-[3px] size-4 shrink-0', n.icon)} aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-semibold text-ink">{title}</p>}
        {children && <div className={cn('text-ink-2', title && 'mt-0.5')}>{children}</div>}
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

/** Centered "nothing here yet" block: an icon inline with the title, a sentence, and an optional action. */
export function EmptyState({ icon: Icon, title, children, action, className }: {
  icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      <h3 className="flex items-center gap-2 text-base font-semibold text-ink"><Icon className="size-4 shrink-0 text-ink-3" aria-hidden />{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** A failed data load, with a retry button. */
export function LoadError({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <Card className={cn('border-l-2 border-l-negative', className)}>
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
