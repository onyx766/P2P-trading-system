import { useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

const twoDecimals = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const upToTwo = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const MINUS = '−' // a true minus sign, the width of a digit

/** 1000 -> "1,000.00". Negative amounts get a true minus sign; `sign: true` also puts a plus on positive ones. */
export function usdt(n: number, options?: { sign?: boolean }): string {
  const value = Number.isFinite(n) ? n : 0
  const cents = Math.round(Math.abs(value) * 100)
  const body = twoDecimals.format(cents / 100)
  if (cents === 0) return body
  return value < 0 ? MINUS + body : options?.sign ? '+' + body : body
}

/** 0.8 -> "0.80%": a percentage with two decimals, as the bid ladder prints costs. */
export function pct(n: number): string {
  return `${twoDecimals.format(Number.isFinite(n) ? n : 0)}%`
}

/** 0.5 -> "0.5": a setting printed without trailing zeros (at most two decimals). */
export function plain(n: number): string {
  return upToTwo.format(Number.isFinite(n) ? n : 0)
}

/** 20 -> "20:00", 60 -> "60:00", 120 -> "2:00:00" (h:mm:ss above 99 minutes). Fractions are seconds: 59.5 -> "59:30". */
export function clock(minutes: number): string {
  const total = Math.max(0, Math.round((Number.isFinite(minutes) ? minutes : 0) * 60))
  const two = (n: number) => String(n).padStart(2, '0')
  const s = total % 60
  const m = Math.floor(total / 60)
  if (m <= 99) return `${two(m)}:${two(s)}`
  return `${Math.floor(m / 60)}:${two(m % 60)}:${two(s)}`
}

/** One character cell. When its character changes, the old one leaves upward and the new one comes up from below. */
function RollCell({ char, animate }: { char: string; animate: boolean }) {
  const [shown, setShown] = useState(char)
  const [leaving, setLeaving] = useState<string | null>(null)
  const [turn, setTurn] = useState(0)
  // Adjust state while rendering (the supported way to derive state from a changed prop).
  if (char !== shown) {
    setShown(char)
    setLeaving(animate ? shown : null)
    setTurn(turn + 1)
  }
  const rolling = animate && leaving !== null
  return (
    <span className="desk-roll">
      {rolling && <span key={`out${turn}`} className="desk-roll__out">{leaving}</span>}
      <span key={`in${turn}`} className={rolling ? 'desk-roll__in' : undefined} onAnimationEnd={() => setLeaving(null)}>{shown}</span>
    </span>
  )
}

export interface RollingNumberProps {
  /** The value. A number is printed with `format`; a string is printed as it is. */
  value: number | string
  /** How a numeric value is printed. Default `usdt` (1,000.00). */
  format?: (n: number) => string
  className?: string
}

/**
 * A figure that changes only when its value changes: the characters that differ roll (240ms), the rest stay still.
 * It never counts up. Cells are matched from the right, so decimals stay aligned when the number grows a digit.
 * Under reduced motion the value simply swaps.
 */
export function RollingNumber({ value, format = usdt, className }: RollingNumberProps) {
  const reduced = useReducedMotion()
  const text = typeof value === 'number' ? format(value) : value
  const chars = [...text]
  return (
    <span className={cn('inline-block whitespace-nowrap tabular-nums', className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {chars.map((char, i) => (
          <RollCell key={chars.length - i} char={char} animate={!reduced} />
        ))}
      </span>
    </span>
  )
}
