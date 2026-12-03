import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { Skeleton } from './ui/skeleton'

interface StatCardProps {
  label: string
  value: ReactNode
  /** Small text after the value, e.g. "USDT". */
  unit?: string
  icon: LucideIcon
  /** Highlight the card: something here needs attention. */
  attention?: boolean
  /** Make the whole card a link. */
  to?: string
  loading?: boolean
}

/** One headline number with a label and icon. */
export function StatCard({ label, value, unit, icon: Icon, attention, to, loading }: StatCardProps) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', attention ? 'bg-amber-400/15 text-amber-300' : 'bg-primary/10 text-primary')}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      {loading
        ? <Skeleton className="mt-2 h-8 w-20" />
        : (
          <p className="mt-1 truncate text-[1.7rem] font-bold leading-9 tracking-tight tabular-nums">
            {value}{unit && <span className="ml-1.5 text-sm font-medium text-muted-foreground">{unit}</span>}
          </p>
        )}
    </>
  )
  const classes = cn('glass block rounded-xl p-4 sm:p-5', attention && 'border-amber-400/40', to && 'lift outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50')
  return to ? <Link to={to} className={classes}>{body}</Link> : <div className={classes}>{body}</div>
}
