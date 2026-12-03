import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useEnter, type EnterOptions } from './reveal'
import { typo } from './typo'

export interface TickRulerProps extends EnterOptions {
  /** How many units the ruler measures. It gets units + 1 ticks: a 6px tick every unit, a 10px tick every second unit. */
  units: number
  /** Every n-th tick is the taller 10px one. Default 2. */
  major?: number
  /** Share of the available width the ruler takes, 0 to 1 (20 minutes of a 60-minute scale = 1/3). Default 1. */
  fraction?: number
  /** Printed in mono at the start of the ruler. */
  startLabel?: ReactNode
  /** Printed in mono at the end of the ruler. */
  endLabel?: ReactNode
  /** below (default): labels sit under the two ends. beside: the end label follows the end tick on the same line (the "0:00" of a deadline). */
  labels?: 'below' | 'beside'
  /** Make the last tick the taller 16px end tick. Default: true when labels are beside. */
  endTick?: boolean
  /** A dashed baseline (the scale under the bid ladder). */
  dashed?: boolean
  /** Ticks hang down from the baseline (default) or stand up on it. */
  ticks?: 'down' | 'up'
  /** Draw from left to right with its ticks, once, when it enters view (900ms). */
  draw?: boolean
  /** Milliseconds to wait before drawing. */
  delay?: number
  className?: string
}

/**
 * The tick ruler: a 1px baseline with a 6px tick every unit and a 10px tick every second unit. It measures time in
 * § 3 and is the scale under the bid ladder. The ticks are decorative (hidden from assistive tech); the labels are read.
 */
export function TickRuler({
  units, major = 2, fraction = 1, startLabel, endLabel, labels = 'below', endTick = labels === 'beside', dashed, ticks = 'down', draw, delay, className, amount = 0.5, margin, play,
}: TickRulerProps) {
  const { ref, props } = useEnter<HTMLDivElement>({ amount, margin, play: draw ? play : true })
  const count = Math.max(1, Math.min(240, Math.round(units)))
  const share = Math.min(1, Math.max(0, fraction))
  const beside = labels === 'beside'

  const ruler = (
    <div
      aria-hidden
      className="desk-ruler"
      data-dashed={dashed || undefined}
      data-ticks={ticks}
      style={delay ? ({ '--d': `${delay}ms` } as CSSProperties) : undefined}
      {...(draw ? props : null)}
    >
      <span className="desk-ruler__base" />
      {Array.from({ length: count + 1 }, (_, i) => (
        <span
          key={i}
          className="desk-ruler__tick"
          data-major={i % major === 0 || undefined}
          data-end={(endTick && i === count) || undefined}
          style={{ '--at': i / count } as CSSProperties}
        />
      ))}
    </div>
  )

  if (beside) {
    // The end label needs room even when the ruler fills the scale, so 56px of the width is kept for it.
    return (
      <div className={cn('flex items-center gap-x-2', className)}>
        {startLabel != null && <span className={cn(typo.label, 'shrink-0 tabular-nums')}>{startLabel}</span>}
        <div ref={ref} className="min-w-px" style={{ width: `calc((100% - 56px) * ${share})` }}>{ruler}</div>
        {endLabel != null && <span className={cn(typo.label, 'shrink-0 tabular-nums text-ink-2')}>{endLabel}</span>}
      </div>
    )
  }
  return (
    <div className={className}>
      <div ref={ref} className="min-w-px" style={share < 1 ? { width: `${share * 100}%` } : undefined}>{ruler}</div>
      {(startLabel != null || endLabel != null) && (
        <div className={cn(typo.label, 'mt-1.5 flex items-start justify-between gap-x-4 tabular-nums')}>
          <span>{startLabel}</span>
          <span className="text-right">{endLabel}</span>
        </div>
      )}
    </div>
  )
}
