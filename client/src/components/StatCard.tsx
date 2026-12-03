import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { Skeleton } from './ui/skeleton'

/** The summary strip: one ruled ticket whose cells are StatCards, two across on phones and four from desktop.
    The hairlines between cells are the strip's own background showing through 1px gaps. */
export function StatStrip({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-rule bg-rule lg:grid-cols-4', className)}>{children}</div>
}

interface StatCardProps {
  label: string
  value: ReactNode
  /** Small text after the value, e.g. "USDT". */
  unit?: string
  /** Something here is waiting on the viewer: the cell gets a caution rule on its left edge. */
  attention?: boolean
  /** Make the whole cell a link. */
  to?: string
  loading?: boolean
}

/** One figure of the summary strip: a mono label over a mono value. */
export function StatCard({ label, value, unit, attention, to, loading }: StatCardProps) {
  const body = (
    <>
      <p className="mono-caps text-ink-3">{label}</p>
      {loading
        ? <Skeleton className="mt-2.5 h-7 w-16" />
        : (
          <p className="num mt-1.5 truncate text-[1.375rem] font-medium leading-8 text-ink sm:text-[1.75rem] sm:leading-9">
            {value}{unit && <span className="mono-caps ml-2 text-ink-3">{unit}</span>}
          </p>
        )}
    </>
  )
  const classes = cn(
    'relative block bg-surface-1 px-4 py-3.5 sm:px-5 sm:py-4',
    attention && 'before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-caution',
    to && 'transition-colors duration-[120ms] hover:bg-surface-2 focus-visible:-outline-offset-2',
  )
  return to ? <Link to={to} className={classes}>{body}</Link> : <div className={classes}>{body}</div>
}
