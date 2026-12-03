import { Clock } from 'lucide-react'
import { useNow } from '@/hooks/use-now'
import { formatFull, formatRemaining } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Tooltip } from './ui/tooltip'

/** Milliseconds until `iso`, ticking every second (never negative). */
export function useRemaining(iso: string) {
  const now = useNow()
  return Math.max(0, new Date(iso).getTime() - now)
}

interface CountdownProps {
  /** ISO time of the deadline. */
  to: string
  /** Shown once the deadline has passed. */
  doneLabel?: string
  /** Show a clock icon in front. */
  icon?: boolean
  /** Show the exact date and time on hover or focus. Leave off inside clickable rows. */
  tip?: boolean
  className?: string
}

/** A live "14:32" style countdown in mono figures. Turns caution under five minutes and negative under one. */
export function Countdown({ to, doneLabel = 'Time is up', icon, tip, className }: CountdownProps) {
  const ms = useRemaining(to)
  const urgency = ms === 0 ? 'text-ink-3' : ms < 60_000 ? 'text-negative' : ms < 5 * 60_000 ? 'text-caution' : ''
  const clock = (
    <time dateTime={to} className={cn('num inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm', className, urgency)} tabIndex={tip ? 0 : undefined}>
      {icon && <Clock className="size-3.5 shrink-0" aria-hidden />}
      {ms === 0 ? doneLabel : formatRemaining(ms)}
    </time>
  )
  return tip ? <Tooltip label={formatFull(to)}>{clock}</Tooltip> : clock
}
