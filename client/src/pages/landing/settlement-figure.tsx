import { useCallback, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { ChainMark, MonoLabel, Tag, usdt, useExampleOrder } from '@/components/desk'
import { CHAINS } from '@/lib/chains'
import type { Chain } from '@/lib/types'
import { cn } from '@/lib/utils'

// The HTML layer of FIG. 1 (§ 2 Settlement): column heads, lane labels and state tags laid over the 3D stage or
// one of its stills. The positions are percentages of the 768:504 canvas box and come from the shared screen
// positions in the spec (00-READ-FIRST.md, "FIG. 1 settlement"), so the labels sit beside the 3D objects:
//   coin at You / Trader on the Ethereum lane: 15.1% / 84.9% left, 36.5% top (radius ≈ 9.3% wide, 8.7% tall)
//   the same on the Solana lane: 61.6% top; coin standing in the escrow stand: 50% / 24.3%;
//   escrow stand: 38.4% to 61.6% wide, 28% to 42% tall; fee chip in its well: 41.6% / 43.9%.

/** The four poses of FIG. 1 that exist as pre-rendered stills. */
export type SettlementState = 'start' | 'locked' | 'delivered' | 'paid'

/** The progress value each still was rendered at (the 3D team uses the same numbers). */
export const STILL_PROGRESS: Record<SettlementState, number> = { start: 0, locked: 0.33, delivered: 0.68, paid: 1 }

/** Which state tags show at progress p. The thresholds are the spec's; the 3D choreography uses the same ones. */
export interface FigureTags {
  /** The user's coin, before it starts moving (step 04 starts at 0.06). */
  yours: boolean
  /** The trader's coin, before it starts moving (step 05 starts at 0.40). */
  traders: boolean
  locked: boolean
  delivered: boolean
  paid: boolean
  fee: boolean
}

export function tagsAt(p: number): FigureTags {
  return {
    yours: p < 0.06,
    traders: p < 0.4,
    locked: p >= 0.3 && p < 0.74,
    delivered: p >= 0.64,
    paid: p >= 0.94,
    fee: p >= 0.94,
  }
}

/** The active step (0 = 04 Lock, 1 = 05 Deliver, 2 = 06 Confirm) at progress p. */
export function stepAt(p: number): 0 | 1 | 2 {
  return p < 0.36 ? 0 : p <= 0.7 ? 1 : 2
}

/** True while the media query matches; follows changes (window resizes). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

/** Places a child at a point of the canvas box. `x`/`y` say which edge or the centre of the child sits on the point. */
function Pin({ left, right, top, x = 'start', y = 'start', className, children }: {
  left?: string; right?: string; top: string; x?: 'start' | 'center' | 'end'; y?: 'start' | 'center' | 'end'; className?: string; children: ReactNode
}) {
  const style: CSSProperties = { left, right, top, ['--tx' as string]: x === 'center' ? '-50%' : '0', ['--ty' as string]: y === 'center' ? '-50%' : y === 'end' ? '-100%' : '0' }
  return (
    <div className={cn('absolute [transform:translate(var(--tx),var(--ty))]', className)} style={style}>
      {children}
    </div>
  )
}

/**
 * A state tag over the figure: label and amount on one line. With `stack`, the long ones break into two lines
 * (label over amount) when the canvas is narrower than 512px, so they fit beside their coin on a phone.
 */
function StateTag({ label, amount, shown, animate, stack }: { label: string; amount: string; shown: boolean; animate: boolean; stack?: boolean }) {
  return (
    <Tag
      filled
      className={cn(
        'text-ink',
        stack && '@max-[511px]/fig:flex-col @max-[511px]/fig:items-start',
        animate ? 'transition-[opacity,translate] duration-160 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none' : 'transition-none',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0',
      )}
    >
      <span>{label}</span>
      <span className={cn('whitespace-pre', stack && '@max-[511px]/fig:hidden')}> · </span>
      <span className="tabular-nums text-ink-2">{amount}</span>
    </Tag>
  )
}

/** A lane label with its 10px chain mark. On a narrow canvas the standard drops under the name, clear of the stand. */
function LaneLabel({ chain }: { chain: Chain }) {
  return (
    <MonoLabel className="grid grid-cols-[10px_auto] items-center gap-x-1.5 whitespace-nowrap @max-[511px]/fig:items-start">
      <ChainMark chain={chain} size={10} className="@max-[511px]/fig:mt-[2px]" />
      <span className="flex flex-col @min-[512px]/fig:flex-row">
        <span>{CHAINS[chain].label}<span className="whitespace-pre @max-[511px]/fig:hidden"> · </span></span>
        <span>{CHAINS[chain].standard}</span>
      </span>
    </MonoLabel>
  )
}

/**
 * The three column heads over x = -3 / 0 / +3. Over the top edge of the canvas; on a narrow canvas (a phone) in a
 * ruled strip just above it, at the same horizontal positions, so the figure itself stays clear.
 */
function ColumnHeads() {
  const head = (left: string, text: string) => (
    <Pin left={left} top="50%" x="center" y="center"><MonoLabel className="block whitespace-nowrap">{text}</MonoLabel></Pin>
  )
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-9 border-b border-rule @min-[512px]/figbox:top-[7px] @min-[512px]/figbox:border-b-0">
      {head('15.1%', 'You')}
      {head('50%', 'Escrow (platform wallet)')}
      {head('84.9%', 'Trader')}
    </div>
  )
}

export interface FigureBoxProps {
  /** The 3D stage or a still. It is laid out to fill the 768:504 canvas box. */
  children: ReactNode
  /** Which state tags are visible. */
  tags: FigureTags
  /** Fade tags in and out (6px rise, 160ms). Off for stills and under reduced motion. */
  animate?: boolean
}

/** The canvas box of FIG. 1 at 768:504 with the stage or still underneath and the HTML labels on top. */
export function FigureBox({ children, tags, animate }: FigureBoxProps) {
  return (
    <div className="@container/figbox">
      <div className="relative pt-9 @min-[512px]/figbox:pt-0">
        <ColumnHeads />
        <div className="relative aspect-[768/504] w-full">
          <div aria-hidden className="absolute inset-0">{children}</div>
          <FigureOverlay tags={tags} animate={animate} />
        </div>
      </div>
    </div>
  )
}

export interface FigureOverlayProps {
  /** Which state tags are visible. */
  tags: FigureTags
  /** Fade tags in and out (6px rise, 160ms). Off for stills and under reduced motion. */
  animate?: boolean
}

/**
 * The labels of FIG. 1 as live HTML over the canvas box. Decorative for assistive tech: the figure carries a
 * visually hidden text alternative instead. Fills its positioned parent (the 768:504 box).
 */
export function FigureOverlay({ tags, animate = false }: FigureOverlayProps) {
  const ex = useExampleOrder()
  return (
    <div aria-hidden className="@container/fig pointer-events-none absolute inset-0 select-none">
      {/* Lane labels at the left edge, on the outer side of each lane so the coins never cover them. */}
      <Pin left="max(2.2%, 10px)" top="25.6%" y="end"><LaneLabel chain="ethereum" /></Pin>
      <Pin left="max(2.2%, 10px)" top="72.6%"><LaneLabel chain="solana" /></Pin>

      {/* The user's coin, before it moves: just under it, in the band between the lanes. */}
      <Pin left="max(2.2%, 10px)" top="46.6%" className="@min-[512px]/fig:left-[15.1%]! @min-[512px]/fig:[--tx:-50%]!">
        <StateTag label="Yours" amount={usdt(ex.amount)} shown={tags.yours} animate={animate} />
      </Pin>
      {/* The trader's coin, before it moves: on its lane, on the inner side. */}
      <Pin right="25.4%" top="61.6%" y="center">
        <StateTag label="Trader’s" amount={usdt(ex.accepted)} shown={tags.traders} animate={animate} stack />
      </Pin>
      {/* Beside the coin standing in the escrow stand. */}
      <Pin left="60.6%" top="24.3%" y="center">
        <StateTag label="Locked in escrow" amount={usdt(ex.amount)} shown={tags.locked} animate={animate} stack />
      </Pin>
      {/* The trader's coin, arrived at You: on its lane, on the inner side. */}
      <Pin left="25.4%" top="61.6%" y="center">
        <StateTag label="Delivered to you" amount={usdt(ex.accepted)} shown={tags.delivered} animate={animate} stack />
      </Pin>
      {/* The user's coin, paid out to the Trader: under it in the band; on a narrow canvas above it, where there is room. */}
      <Pin
        right="max(2.2%, 10px)"
        top="27%"
        y="end"
        className="@min-[512px]/fig:top-[46.6%]! @min-[512px]/fig:right-auto! @min-[512px]/fig:left-[84.9%]! @min-[512px]/fig:[--tx:-50%]! @min-[512px]/fig:[--ty:0]!"
      >
        <StateTag label="Paid to trader" amount={usdt(ex.traderPaid)} shown={tags.paid} animate={animate} stack />
      </Pin>
      {/* The fee chip in the stand's well: to its left. */}
      <Pin right="61.6%" top="43.9%" y="center">
        <StateTag label="Fee" amount={usdt(ex.fee)} shown={tags.fee} animate={animate} />
      </Pin>
    </div>
  )
}

