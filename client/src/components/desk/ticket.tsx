import { Fragment, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { typo } from './typo'

// The ticket: the container for anything that is a product screen. surface-1 fill, 1px rule border, 6px radius,
// no shadow. A 40px header strip, ruled label/value rows, a perforation with two notches, then the stub.

/** Four 8px L-shaped corner marks, 6px outside the corners of the nearest positioned, 1px-bordered box. */
export function RegistrationTicks({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('desk-reg', className)}>
      <i /><i /><i /><i />
    </span>
  )
}

export interface TicketProps extends Omit<ComponentProps<'div'>, 'ref' | 'id' | 'title'> {
  /** The mono id on the left of the header strip, for example "ORDER #42". (Not the HTML id: use `htmlId`.) */
  id?: ReactNode
  /** A title in the header strip, for example "Your orders". */
  title?: ReactNode
  /** Tags that follow the id or title on the left, usually `<ExampleTag />`. */
  tags?: ReactNode
  /** Right side of the header strip: the status tag, a countdown. */
  right?: ReactNode
  /** Registration ticks outside the four corners (hero-level tickets only). */
  ticks?: boolean
  /** The HTML id attribute of the ticket. */
  htmlId?: string
  /** Classes for the header strip. */
  headerClassName?: string
}

/** A product screen on the desk. Children are the body: TicketPane, TicketRow, Perforation, TicketStub, a Ladder, a table. */
export function Ticket({ id, title, tags, right, ticks, htmlId, className, headerClassName, children, ...props }: TicketProps) {
  const hasHeader = id != null || title != null || tags != null || right != null
  return (
    <div id={htmlId} className={cn('desk-ticket relative rounded-lg border border-rule bg-surface-1 text-ink', className)} {...props}>
      {ticks && <RegistrationTicks />}
      {hasHeader && (
        <div className={cn('flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-rule px-4 py-[7px] md:px-6', headerClassName)}>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
            {id != null && <span className="font-mono text-xs font-medium uppercase leading-[1.3] tracking-[0.07em] text-ink">{id}</span>}
            {title != null && <span className="font-sans text-sm font-semibold leading-[1.3] text-ink">{title}</span>}
            {tags}
          </div>
          {right != null && <div className="flex items-center gap-x-3 font-mono text-xs leading-[1.3] text-ink-2">{right}</div>}
        </div>
      )}
      {children}
    </div>
  )
}

export interface TicketPaneProps extends Omit<ComponentProps<'div'>, 'ref'> {
  children?: ReactNode
}

/**
 * A padded region of a ticket body (24px, 16px on phones). A Perforation inside it bleeds through the padding to
 * the edges of the pane. For two panes side by side, put both in a grid and give the first `lg:border-r border-rule`.
 */
export function TicketPane({ className, ...props }: TicketPaneProps) {
  return <div className={cn('desk-pane min-w-0', className)} {...props} />
}

export interface TicketRowProps {
  /** The field label, printed in mono caps on the left. */
  label: ReactNode
  /** The value, printed in mono on the right. A value too long for the row wraps under its label, in even lines.
      For one unbroken token (an address) pass valueClassName="break-all", so it splits into even halves too. */
  children: ReactNode
  /** 52px rows (default) or 44px rows. */
  dense?: boolean
  className?: string
  /** Classes for the value. */
  valueClassName?: string
}

/** One ruled field row of a ticket: label on the left in mono caps, value on the right in mono 17px. */
export function TicketRow({ label, children, dense, className, valueClassName }: TicketRowProps) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-rule first:border-t-0', dense ? 'min-h-11 py-2' : 'min-h-[52px] py-2.5', className)}>
      <span className={typo.label}>{label}</span>
      {/* A long unbroken value (an address) that has to wrap is split into even lines, never a lone last letter. */}
      <span className={cn(typo.value, 'flex min-w-0 items-center gap-x-2 text-balance [overflow-wrap:anywhere]', valueClassName)}>{children}</span>
    </div>
  )
}

/** The rows of a ticket as a definition list would read them: wrap TicketRows in this when they are the whole body. */
export function TicketRows({ className, ...props }: Omit<ComponentProps<'div'>, 'ref'>) {
  return <div className={cn('flex flex-col', className)} {...props} />
}

export interface PerforationProps {
  /** Which edges get a half-circle notch. Default both. (Per breakpoint: className="lg:[--notch-r:0]".) */
  notch?: 'both' | 'left' | 'right' | 'none'
  className?: string
}

/**
 * The tear line before a stub: 1px dashed, with two 8px half-circle notches cut into the left and right edges.
 * It reaches the edges of the Ticket, TicketPane or Paper it is in by itself.
 */
export function Perforation({ notch = 'both', className }: PerforationProps) {
  return (
    <div
      aria-hidden
      className={cn('desk-perf', (notch === 'right' || notch === 'none') && '[--notch-l:0]', (notch === 'left' || notch === 'none') && '[--notch-r:0]', className)}
    >
      <i /><i />
    </div>
  )
}

export interface TicketStubProps {
  /** Label/value pairs printed on one line, for example [['Posting fee', '0.00'], ['Locked', '0.00']]. */
  items?: [label: ReactNode, value: ReactNode][]
  /** Free content instead of (or after) the pairs. */
  children?: ReactNode
  className?: string
}

/** The stub under a perforation: one mono 12px line of totals. */
export function TicketStub({ items, children, className }: TicketStubProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-3 font-mono text-xs uppercase leading-[1.4] tracking-[0.07em] text-ink-3', className)}>
      {items?.map(([label, value], i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden>·</span>}
          <span>{label} <span className="tabular-nums text-ink-2">{value}</span></span>
        </Fragment>
      ))}
      {children}
    </div>
  )
}

export interface PlateProps extends Omit<ComponentProps<'figure'>, 'ref'> {
  /** The caption strip along the bottom edge (36px, mono caps), for example "FIG. 1 · …". */
  caption?: ReactNode
  /** Registration ticks outside the corners. Default true. */
  ticks?: boolean
  /** Classes for the area above the caption (give it the aspect ratio or height; it is position: relative). */
  bodyClassName?: string
  children?: ReactNode
}

/** A figure plate for a 3D stage or a still: bg-sunken, 1px rule, 6px radius, registration ticks and a caption strip. */
export function Plate({ caption, ticks = true, className, bodyClassName, children, ...props }: PlateProps) {
  return (
    <figure className={cn('relative flex flex-col rounded-lg border border-rule bg-sunken', className)} {...props}>
      {ticks && <RegistrationTicks />}
      <div className={cn('relative min-h-0 flex-1 overflow-hidden rounded-t-[5px]', !caption && 'rounded-b-[5px]', bodyClassName)}>{children}</div>
      {caption && (
        <figcaption className={cn(typo.label, 'flex min-h-9 items-center text-balance border-t border-rule px-4 py-2 md:px-5')}>{caption}</figcaption>
      )}
    </figure>
  )
}
