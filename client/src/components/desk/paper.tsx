import type { MotionValue } from 'motion/react'
import { useEffect, useRef, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { MonoLabel } from './labels'
import { Rule, type RuleProps } from './reveal'

// Paper: the container for a document the desk hands you. Exactly two on the landing page: the settlement
// statement (§ 4) and the timeline tape (§ 7). Screens are graphite; documents are paper.
//
// Inside a Paper the page's inks and rules take their paper values by themselves (see .desk-paper in desk.css):
//   text-ink -> paper-ink, text-ink-2 and text-ink-3 -> paper-ink-2, border-rule -> paper-rule,
//   border-rule-strong -> paper-ink-2, text-ledger -> paper-accent, text-negative -> paper-negative.
// So MonoLabel, Tag, ExampleTag, Rule, Perforation, TickRuler and RollingNumber are used on paper unchanged.
// Components from @/components/ui keep their graphite colours: style inputs and sliders with the paper classes.

export interface PaperProps extends Omit<ComponentProps<'div'>, 'ref'> {
  /** A 6px zigzag torn edge along the bottom (the timeline tape). The top keeps its 2px radius. */
  serrated?: boolean
  /** Padding of the sheet: sheet = 32px 36px (the statement), tape = 28px 32px, none. All are 20px on phones. */
  pad?: 'sheet' | 'tape' | 'none'
  /**
   * For a serrated tape that feeds out: how much of its height is shown, 0 to 1, as a motion value (for example
   * from useScroll). The tear follows it; the layout height never changes. Leave out to show the whole sheet.
   */
  cut?: MotionValue<number>
  /** Classes for the sheet itself (the padded, paper-coloured box). `className` goes on the outer wrapper. */
  sheetClassName?: string
  children?: ReactNode
}

/** A paper document: paper fill and ink, 2px radius, a tight contact shadow. */
export function Paper({ serrated, pad = 'sheet', cut, className, sheetClassName, children, ...props }: PaperProps) {
  const ref = useRef<HTMLDivElement | null>(null)

  // The cut is written straight to a CSS variable: no React render per scroll frame.
  useEffect(() => {
    const el = ref.current
    if (!el || !cut) return
    const write = (value: number) => el.style.setProperty('--paper-cut', `${Math.min(1, Math.max(0, value)) * 100}%`)
    write(cut.get())
    const stop = cut.on('change', write)
    return () => {
      stop()
      el.style.removeProperty('--paper-cut')
    }
  }, [cut])

  return (
    <div ref={ref} className={cn('desk-paper', className)} data-pad={pad} data-serrated={serrated || undefined} {...props}>
      {serrated && <div aria-hidden className="desk-paper__shadow" />}
      <div className={cn('desk-paper__sheet', sheetClassName)}>{children}</div>
    </div>
  )
}

/** A rule on paper: a paper-rule hairline; `strong` and `double` are the deep green of ledger paper. */
export function PaperRule(props: RuleProps) {
  return <Rule {...props} />
}

export interface PaperRowsProps extends Omit<ComponentProps<'div'>, 'ref'> {
  /** Put every second row on the green bar. */
  zebra?: boolean
  /** Close the list with a hairline under the last row. */
  closed?: boolean
}

/** A list of PaperRow. */
export function PaperRows({ zebra, closed, className, ...props }: PaperRowsProps) {
  return <div className={cn('desk-paper-rows', className)} data-zebra={zebra || undefined} data-closed={closed || undefined} {...props} />
}

export interface PaperRowProps extends Omit<ComponentProps<'div'>, 'ref'> {
  /** Put this row on the green bar (it bleeds to the edges of the sheet). */
  bar?: boolean
  /** No hairline above this row. */
  plain?: boolean
}

/** One ruled row on paper. The hairline stays inside the margins; the green bar runs edge to edge. */
export function PaperRow({ bar, plain, className, ...props }: PaperRowProps) {
  return <div className={cn('desk-paper-row', className)} data-bar={bar || undefined} data-plain={plain || undefined} {...props} />
}

export interface PaperFiguresProps extends Omit<PaperRowProps, 'children'> {
  /** The row's label, printed in mono caps ("SENDS"). */
  label: ReactNode
  /** One node per column, each right-aligned (plain strings, or a figure with its double rule). */
  figures: ReactNode[]
}

/**
 * A statement row on paper: a label and a run of right-aligned figures in equal columns (the settlement
 * statement's SENDS / RECEIVES / NET). From 768px the label is a 72px column beside the figures; on phones it sits
 * on its own line above them, so three amounts like 1,000.00 have the full width and never touch.
 */
export function PaperFigures({ label, figures, className, style, ...props }: PaperFiguresProps) {
  return (
    <PaperRow
      className={cn('grid min-h-[60px] grid-cols-[repeat(var(--n),minmax(0,1fr))] items-center gap-x-4 gap-y-1.5 py-3 md:grid-cols-[72px_repeat(var(--n),minmax(0,1fr))]', className)}
      style={{ '--n': figures.length, ...style } as CSSProperties}
      {...props}
    >
      <MonoLabel className="col-span-full md:col-span-1">{label}</MonoLabel>
      {figures.map((figure, i) => (
        <div key={i} className="min-w-0 justify-self-end text-right">{figure}</div>
      ))}
    </PaperRow>
  )
}
