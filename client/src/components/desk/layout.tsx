import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Kicker, MonoLabel } from './labels'
import { Rule } from './reveal'
import { typo } from './typo'

// Page structure of the landing page.
//
// The container is 1360px wide with 24px side padding (20px on phones). From 1280px its first 148px are the
// margin rail: a 124px column that ends in a 1px rule (the ledger's margin line) and a 24px gutter. The content
// column to its right is therefore 1164px wide at full size, which is what the 12-column grid
// (`grid grid-cols-12 gap-x-6`) divides. Below 1280px there is no rail.

/** The rail takes this much of the container from 1280px (124px column + 24px gutter). */
export const RAIL_WIDTH = 148

export interface ContainerProps extends Omit<ComponentProps<'div'>, 'ref'> {
  children?: ReactNode
}

/** The page container: max-width 1360px, 24px side padding (20px on phones). */
export function Container({ className, ...props }: ContainerProps) {
  return <div className={cn('mx-auto w-full max-w-[1360px] px-5 md:px-6', className)} {...props} />
}

export interface SectionProps extends Omit<ComponentProps<'section'>, 'ref' | 'children'> {
  /** The anchor id, for example "price". */
  id?: string
  /** The § number. Leave out for unnumbered parts (hero, closing band, footer). */
  n?: number | string
  /** The rail label in caps, for example "DEADLINES". */
  label?: string
  children: ReactNode
  /** line (default): the rail with its 1px rule. space: the same 148px left blank. none: content uses the full container. */
  rail?: 'line' | 'space' | 'none'
  /** Full-width hairline along the top edge, drawn from the left once. Default true. */
  rule?: boolean
  /** Standard vertical padding (120/96px desktop, 96/72px tablet, 72/56px phones). Default true. */
  pad?: boolean
  /** Paint the section in bg-sunken (closing band, footer). */
  sunken?: boolean
  /** Extra content for the rail under the marker (desktop only; it is not shown below 1280px). */
  railExtra?: ReactNode
  /** Classes for the content column (to the right of the rail). */
  contentClassName?: string
  /** The element to render. Default section. */
  as?: 'section' | 'header' | 'footer' | 'div'
}

const PAD = 'pt-[72px] pb-14 md:pt-24 md:pb-[72px] lg:pt-[120px] lg:pb-24'

/**
 * One section of the page. From 1280px it prints "§ n" over the label in the margin rail, with a ledger tick
 * that rides down the rail line while the section is read (CSS position: sticky, no script). Below 1280px the
 * marker becomes one inline line above the content: "§ n · LABEL".
 */
export function Section({
  id, n, label, children, rail = 'line', rule = true, pad = true, sunken, railExtra, className, contentClassName, as: Tag = 'section', ...props
}: SectionProps) {
  const marked = n != null || !!label
  const number = n != null ? `§ ${n}` : null
  return (
    <Tag id={id} className={cn('relative scroll-mt-14', sunken && 'bg-sunken [--desk-ground:var(--bg-sunken)]', className)} {...props}>
      {rule && <Rule draw className="absolute inset-x-0 top-0" />}
      <Container>
        <div className={cn(rail !== 'none' && 'xl:grid xl:grid-cols-[124px_minmax(0,1fr)] xl:gap-x-6')}>
          {rail !== 'none' && (
            // One grid cell holds both the marker and the tick, so the tick can travel the full height of the rail.
            <div className={cn('hidden grid-cols-1 grid-rows-1 xl:grid', rail === 'line' && 'border-r border-rule', pad && 'pt-[120px] pb-24')}>
              {(marked || railExtra) && (
                <div className="col-start-1 row-start-1 self-start pr-4">
                  {marked && (
                    <p className="font-mono font-medium uppercase tracking-[0.07em] text-ink-3">
                      {number && <span className="block text-[13px] leading-[1.3] tracking-normal">{number}</span>}
                      {label && <span className={cn('block text-[11.5px] leading-[1.3]', number && 'mt-1')}>{label}</span>}
                    </p>
                  )}
                  {railExtra}
                </div>
              )}
              {marked && rail === 'line' && <span aria-hidden className="desk-tick col-start-1 row-start-1 self-start justify-self-end" />}
            </div>
          )}
          <div className={cn('min-w-0', pad && PAD, contentClassName)}>
            {marked && (
              <MonoLabel as="p" className="mb-5 xl:hidden">
                {number}{number && label ? ' · ' : ''}{label}
              </MonoLabel>
            )}
            {children}
          </div>
        </div>
      </Container>
    </Tag>
  )
}

export interface RailNoteProps {
  /** What to print in the rail (usually a short mono caps label). */
  label: ReactNode
  children: ReactNode
  /** Draw a hairline above and below that crosses the rail and the content. */
  ruled?: boolean
  className?: string
}

/**
 * A row inside a Section whose label is printed in the margin rail beside it (the hero's CURRENT TERMS strip).
 * It must be a direct child of the Section's content column. Below 1280px the label is one line above the row.
 *
 * Plain, the label sits on the baseline of the content's first line, whatever its size. Ruled, the label gets 20px
 * of padding inside the rules and the content is expected to bring the same (as TermsStrip's cells do), so the
 * content's own dividers can run from rule to rule.
 */
export function RailNote({ label, children, ruled, className }: RailNoteProps) {
  return (
    <div className={cn('xl:-ml-[148px] xl:grid xl:grid-cols-[124px_minmax(0,1fr)] xl:gap-x-6', ruled ? 'xl:border-y xl:border-rule' : 'xl:items-baseline', className)}>
      <MonoLabel as="p" className={cn('mb-3 xl:mb-0 xl:pr-4', ruled && 'xl:border-r xl:border-rule xl:py-5')}>{label}</MonoLabel>
      <div className={cn('min-w-0', ruled && 'border-y border-rule xl:border-y-0')}>{children}</div>
    </div>
  )
}

export interface SectionHeaderProps {
  /** Mono caps line above the title, for example "STEPS 01–03". */
  kicker?: ReactNode
  /** The headline. */
  title: ReactNode
  /** The lead paragraph under the headline. */
  lead?: ReactNode
  /** section = 44px H2 (default). statement = the larger 56px H2 of the escrow section and the closing band. */
  size?: 'section' | 'statement'
  /** Heading level. Default h2. */
  as?: 'h1' | 'h2' | 'h3'
  /** id for the heading, so the section can point at it with aria-labelledby. */
  id?: string
  /** Anything that belongs under the lead (a side note, buttons). */
  children?: ReactNode
  className?: string
}

/**
 * Kicker, headline and lead of a section. It fills its parent, so place it on the grid
 * (`col-span-12 lg:col-span-7` for most sections); the lead never grows wider than seven columns.
 * Nothing here animates: headlines are in the first paint.
 */
export function SectionHeader({ kicker, title, lead, size = 'section', as: Heading = 'h2', id, children, className }: SectionHeaderProps) {
  return (
    <div className={className}>
      {kicker && <Kicker className="mb-4 md:mb-5">{kicker}</Kicker>}
      <Heading id={id} className={size === 'statement' ? typo.statement : typo.h2}>{title}</Heading>
      {lead && <p className={cn(typo.lead, 'max-w-[42rem]', size === 'statement' ? 'mt-6 md:mt-7' : 'mt-5 md:mt-6')}>{lead}</p>}
      {children}
    </div>
  )
}
