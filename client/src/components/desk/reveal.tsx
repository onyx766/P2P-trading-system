import { useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { cn } from '@/lib/utils'

// Entrances for the landing page: hairlines that draw, content that rises 12px, values that are wiped in.
// All of them work the same way: the element is rendered in its final state; once the script runs, it is "armed"
// (hidden) only if it can be watched, and shown again the first time it scrolls into view. So with no script,
// with no IntersectionObserver, and under prefers-reduced-motion, the content is simply there.

export type EnterState = 'idle' | 'wait' | 'in'

export interface EnterOptions {
  /** Share of the element that must be visible before it enters (0 to 1). Default 0.3. */
  amount?: number
  /** IntersectionObserver rootMargin. The default lets things enter a little above the bottom edge. */
  margin?: string
  /** Controlled mode: pass a boolean to decide yourself when the element enters (no scroll watching). */
  play?: boolean
}

/**
 * Watches an element and reports the first time it scrolls into view. Put `ref` on the element to watch and spread
 * `props` on the element that animates (usually the same one; a different one when the animation clips it away).
 */
export function useEnter<T extends HTMLElement = HTMLDivElement>({ amount = 0.3, margin = '0px 0px -6% 0px', play }: EnterOptions = {}): {
  ref: RefObject<T | null>
  /** True once the element has entered (immediately under reduced motion). */
  entered: boolean
  props: { 'data-enter'?: EnterState }
} {
  const ref = useRef<T | null>(null)
  const reduced = useReducedMotion()
  const [state, setState] = useState<EnterState>('idle')
  const done = useRef(false) // an entrance happens once, even if the options change later
  const controlled = play !== undefined

  useLayoutEffect(() => {
    const el = ref.current
    if (controlled || done.current) return
    if (!el || reduced || typeof IntersectionObserver === 'undefined') {
      done.current = true
      setState('in')
      return
    }
    setState('wait')
    // An element taller than the window can never be 30% visible on a phone: lower the bar for it.
    const height = el.getBoundingClientRect().height
    const reachable = height > 0 ? (window.innerHeight / height) * 0.8 : 1
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          done.current = true
          setState('in')
          observer.disconnect()
        }
      },
      { threshold: Math.min(amount, reachable), rootMargin: margin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [amount, margin, reduced, controlled])

  const current: EnterState = controlled ? (play || reduced ? 'in' : 'wait') : state
  return { ref, entered: current === 'in', props: current === 'idle' ? {} : { 'data-enter': current } }
}

/** Inline style carrying the delay and duration (both in ms) that desk.css reads as --d and --dur. */
function timing(delay?: number, duration?: number, style?: CSSProperties): CSSProperties | undefined {
  if (!delay && !duration && !style) return undefined
  return { ...(delay ? { '--d': `${delay}ms` } : null), ...(duration ? { '--dur': `${duration}ms` } : null), ...style } as CSSProperties
}

export interface RevealProps extends EnterOptions {
  children: ReactNode
  /** Milliseconds to wait after entering view (use 60ms steps to stagger siblings). */
  delay?: number
  /** Milliseconds the move takes: 320 for small pieces, 480 (default) for large ones. */
  duration?: number
  /** Where the travel starts: below (default), to the left, to the right, or none (fade only). */
  from?: 'below' | 'left' | 'right' | 'none'
  /** How far it travels, in pixels. Default 12 (the paper sheet of § 4 uses 16). */
  distance?: number
  /** The element to render. Default div. */
  as?: 'div' | 'li' | 'span' | 'section' | 'article' | 'p' | 'dl' | 'ul' | 'ol' | 'figure'
  className?: string
  style?: CSSProperties
}

/** The starting offset as the two CSS variables desk.css reads. */
function offset(from: NonNullable<RevealProps['from']>, distance: number): CSSProperties {
  const [x, y] = from === 'left' ? [-distance, 0] : from === 'right' ? [distance, 0] : from === 'none' ? [0, 0] : [0, distance]
  return { '--rx': `${x}px`, '--ry': `${y}px` } as CSSProperties
}

/** Content that follows a rule onto the page: a 12px rise and fade, once, when it scrolls into view. */
export function Reveal({ children, delay, duration, from = 'below', distance = 12, as = 'div', className, style, ...enter }: RevealProps) {
  const { ref, props } = useEnter<HTMLElement>(enter)
  const Tag = as as 'div' // every allowed tag takes the same props; this keeps the ref type simple
  return (
    <Tag ref={ref as RefObject<HTMLDivElement | null>} className={cn('desk-reveal', className)} style={timing(delay, duration, { ...offset(from, distance), ...style })} {...props}>
      {children}
    </Tag>
  )
}

export interface RuleProps extends EnterOptions {
  /** Draw from the left (from the top when vertical) once, when the rule enters view. */
  draw?: boolean
  /** Use the stronger rule colour, for rules that carry meaning (deep green on paper). */
  strong?: boolean
  /** The accounting double rule that goes under totals: two 1px lines 3px apart. */
  double?: boolean
  /** A vertical rule. It stretches to the height of its flex or grid row; otherwise give it a height. */
  vertical?: boolean
  /** A dashed rule. */
  dashed?: boolean
  /** Milliseconds to wait before drawing. */
  delay?: number
  /** Milliseconds the draw takes. Default 800 (use 600 for rows of a table). */
  duration?: number
  className?: string
  style?: CSSProperties
}

/** A 1px hairline: the separator for sections, rows and totals. Decorative, so hidden from assistive tech. */
export function Rule({ draw, strong, double, vertical, dashed, delay, duration, className, style, amount = 0, margin, play }: RuleProps) {
  // A rule that does not draw is never armed: play=true keeps it in its final state without watching it.
  const { ref, props } = useEnter<HTMLDivElement>({ amount, margin, play: draw ? play : true })
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('desk-rule', className)}
      data-strong={strong || undefined}
      data-double={double || undefined}
      data-vertical={vertical || undefined}
      data-dashed={dashed || undefined}
      style={timing(delay, duration, style)}
      {...(draw ? props : null)}
    />
  )
}

export interface WipeProps extends EnterOptions {
  children: ReactNode
  /** Milliseconds to wait before the wipe starts. */
  delay?: number
  /** Milliseconds the wipe takes. Default 320 (ticket values use 240). */
  duration?: number
  className?: string
}

/** A value revealed left to right by a clip wipe, as if printed. Plays on entering view, or when `play` turns true. */
export function Wipe({ children, delay, duration, className, ...enter }: WipeProps) {
  // The outer span is the one watched: a clipped element has no visible area for the observer to measure.
  const { ref, props } = useEnter<HTMLSpanElement>(enter)
  return (
    <span ref={ref} className={cn('inline-block', className)}>
      <span className="desk-wipe" style={timing(delay, duration)} {...props}>{children}</span>
    </span>
  )
}
