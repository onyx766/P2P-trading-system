import { useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type PointerEvent } from 'react'
import type { ExampleOrder, LadderBid } from '@/components/desk'

// The timeline of the § 1 Price demo: order #42 is posted, three traders bid on it, one bid is accepted.
// It is a list of timed beats; the panel shows the frame of the current beat and the kit's components animate the
// changes between frames (wipes, rows opening, the layout spring, rolling digits). Timings are the spec's (price.md).

/** Which of the three steps is active: 1 Post, 2 Bid, 3 Accept. */
export type PriceStep = 1 | 2 | 3

/** Everything the demo panel shows at one moment. */
export interface PriceFrame {
  step: PriceStep
  /** The ticket's five values are printed. False only before the demo first plays. */
  printed: boolean
  /** The bids received so far, in the order they arrived (the ladder sorts them). */
  bids: LadderBid[]
  /** The bid that was just improved (it carries the IMPROVED tag). */
  improvedId: string | null
  /** The bid whose Accept button shows the focus ring, just before it is accepted. */
  ringId: string | null
  /** The accepted bid. */
  acceptedId: string | null
}

/** One beat: when it happens (ms after the demo starts) and what the panel shows from then on. */
interface Beat {
  at: number
  step: PriceStep
  /** How many entries of the example's bid history have arrived. */
  received: number
  /** The latest entry improved an earlier bid. */
  improved?: boolean
  ring?: boolean
  accepted?: boolean
}

const BEATS: readonly Beat[] = [
  { at: 0, step: 1, received: 0 }, // posted: the values wipe in, OPEN stamps in
  { at: 1600, step: 2, received: 1 }, // Trader A bids 988.00
  { at: 2600, step: 2, received: 2 }, // Trader B bids 989.00, above A
  { at: 3800, step: 2, received: 3, improved: true }, // Trader A improves to 990.50 and moves to the top (IMPROVED for 1.2s)
  { at: 5000, step: 2, received: 4 }, // Trader C bids 992.00 and takes BEST
  { at: 6600, step: 3, received: 4, ring: true }, // step 03: the focus ring on C's Accept for 400ms
  { at: 7000, step: 3, received: 4, accepted: true }, // C accepted, the others not selected; then it stops
]

/** The state before the demo first plays: the ticket is blank and no bids have arrived. */
const PREROLL = -1
const LAST = BEATS.length - 1
/** The beat each step column jumps to: the end of that step. */
const STEP_END: Record<PriceStep, number> = { 1: 0, 2: 4, 3: LAST }
/** A blank moment before the values print, so a replay reads as a fresh ticket (and the wipe has a start state). */
const LEAD_IN = 160

/** The example order was posted this long before the panel is first seen: "closes in 59:41" at the usual 60 minutes. */
export const POSTED_SECONDS_AGO = 19

/** The destination after Flip direction (the example order only carries its Solana address). Made up, like all of the panel. */
export const ETHEREUM_DESTINATION = '0x8f2B…41aC'

/** The bids after the first `count` entries of the example's history: a later bid by a trader replaces their earlier one. */
function bidsAfter(order: ExampleOrder, count: number): LadderBid[] {
  const bids: LadderBid[] = []
  for (const { id, trader, delivers } of order.history.slice(0, count)) {
    const at = bids.findIndex((bid) => bid.id === id)
    if (at >= 0) bids[at] = { id, trader, delivers }
    else bids.push({ id, trader, delivers })
  }
  return bids
}

/** The frame at a beat (PREROLL is the blank ticket). */
function frameAt(order: ExampleOrder, beat: number): PriceFrame {
  if (beat < 0) return { step: 1, printed: false, bids: [], improvedId: null, ringId: null, acceptedId: null }
  const b = BEATS[Math.min(beat, LAST)]
  return {
    step: b.step,
    printed: true,
    bids: bidsAfter(order, b.received),
    improvedId: b.improved ? order.history[b.received - 1].id : null,
    ringId: b.ring ? order.winner.id : null,
    acceptedId: b.accepted ? order.winner.id : null,
  }
}

/** True for focus a keyboard user can see. A mouse click on a button must not hold the demo, or it would stay paused. */
function isFocusVisible(target: EventTarget) {
  try {
    return target instanceof Element && target.matches(':focus-visible')
  } catch {
    return true // a browser without :focus-visible: treat all focus as visible
  }
}

function subscribeVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

/** True while the browser tab is hidden. */
function usePageHidden() {
  return useSyncExternalStore(subscribeVisibility, () => document.visibilityState === 'hidden', () => false)
}

/** True while the window is at least `px` wide. */
export function useMinWidth(px: number) {
  const query = `(min-width: ${px}px)`
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => true,
  )
}

type Mode = 'idle' | 'playing' | 'stopped'

/** What the demo is doing, for the data-price-demo attribute (tests and screenshots read it). */
export type PriceDemoState = 'waiting' | 'playing' | 'paused' | 'done' | 'stopped'

/**
 * Runs the price demo. It plays once when the panel is 60% visible; it pauses while the pointer is over the panel,
 * while a keyboard user is focused inside it, while it is off-screen and while the tab is hidden. Replay starts it
 * again; a step column jumps to the end of that step; an Accept button performs step 03 on its row.
 * With `reduced` (or without IntersectionObserver) it never plays by itself and opens on the end of step 02.
 */
export function usePriceDemo(order: ExampleOrder, reduced: boolean) {
  const [still] = useState(() => reduced || typeof IntersectionObserver === 'undefined')
  const [mode, setMode] = useState<Mode>(still ? 'stopped' : 'idle')
  const [beat, setBeat] = useState(still ? STEP_END[2] : PREROLL)
  /** A bid accepted with its button: step 03 performed on that row, with the bids that had arrived by then. */
  const [pick, setPick] = useState<string | null>(null)
  const [run, setRun] = useState(0)
  const [onScreen, setOnScreen] = useState(() => typeof IntersectionObserver === 'undefined')
  const [hovering, setHovering] = useState(false)
  const [focused, setFocused] = useState(false)
  /** Seconds the panel has been on screen since the demo last started: the header countdown. */
  const [seconds, setSeconds] = useState(0)
  const hidden = usePageHidden()
  const paused = hovering || focused || !onScreen || hidden
  const panelRef = useRef<HTMLDivElement | null>(null)
  // Playback time of the current run: `played` ms banked so far, plus the time since `since` while it is playing.
  const time = useRef({ run: 0, played: -LEAD_IN, since: null as number | null })

  // Start once the panel is 60% visible, and know when it is off-screen.
  useEffect(() => {
    const el = panelRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    // A panel taller than the window can never be 60% visible (phones): lower the bar for it, as the kit's reveals do.
    const height = el.getBoundingClientRect().height
    const start = Math.min(0.6, height > 0 ? (window.innerHeight / height) * 0.8 : 0.6)
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting)
        if (entry.isIntersecting && entry.intersectionRatio >= start - 0.01) setMode((m) => (m === 'idle' ? 'playing' : m))
      },
      { threshold: [0, start] },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // The timeline: wait for the next beat, counting only the time the demo is actually playing.
  useEffect(() => {
    const t = time.current
    if (t.run !== run) Object.assign(t, { run, played: -LEAD_IN, since: null }) // a new run starts from the top
    if (mode !== 'playing' || paused || beat >= LAST) return
    const next = beat + 1
    t.since = performance.now()
    const timer = window.setTimeout(() => {
      Object.assign(t, { played: BEATS[next].at, since: null })
      setBeat(next)
    }, Math.max(0, BEATS[next].at - t.played))
    return () => {
      window.clearTimeout(timer)
      if (t.since !== null) Object.assign(t, { played: t.played + performance.now() - t.since, since: null })
    }
  }, [mode, paused, beat, run])

  // The header countdown ticks once a second while the panel is on screen.
  const ticking = onScreen && !hidden
  useEffect(() => {
    if (!ticking) return
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(timer)
  }, [ticking])

  const base = frameAt(order, beat)
  const frame: PriceFrame = pick ? { ...base, step: 3, printed: true, improvedId: null, ringId: null, acceptedId: pick } : base

  // The lock countdown starts at the moment a bid is accepted (state adjusted while rendering, as React recommends).
  const acceptKey = frame.acceptedId ? `${run}:${pick ?? 'timeline'}:${frame.acceptedId}` : null
  const [lock, setLock] = useState({ key: acceptKey, from: seconds })
  if (lock.key !== acceptKey) setLock({ key: acceptKey, from: seconds })

  const status: PriceDemoState =
    mode === 'idle' ? 'waiting' : mode === 'stopped' ? 'stopped' : beat >= LAST ? 'done' : paused ? 'paused' : 'playing'

  return {
    frame,
    status,
    /** Changes on every replay: a key for things that should start over (the OPEN stamp). */
    run,
    /** Seconds since the demo started (for "closes in") and since the bid was accepted (for "lock within"). */
    seconds,
    lockSeconds: seconds - lock.from,
    panelRef,
    /** Spread on the panel: hover and keyboard focus hold the demo. */
    panelProps: {
      onPointerEnter: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== 'touch') setHovering(true)
      },
      onPointerLeave: () => setHovering(false),
      onFocus: (event: FocusEvent<HTMLElement>) => setFocused(isFocusVisible(event.target)),
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false)
      },
    },
    /** A step column: show the end of that step and stop. */
    jump: (step: PriceStep) => {
      setPick(null)
      setBeat(STEP_END[step])
      setMode('stopped')
    },
    /** An Accept button: perform step 03 on that row and stop. */
    accept: (id: string) => {
      setPick(id)
      setMode('stopped')
    },
    /** Replay: start again from the blank ticket. It plays even under the pointer or with focus on the button. */
    replay: () => {
      setPick(null)
      setBeat(PREROLL)
      setRun((r) => r + 1)
      setSeconds(0)
      setHovering(false)
      setFocused(false)
      setMode('playing')
    },
  }
}
