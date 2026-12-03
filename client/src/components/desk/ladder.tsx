import { AnimatePresence, LayoutGroup, motion, useReducedMotion, type Transition } from 'motion/react'
import { useId, type CSSProperties, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Tag } from './labels'
import { pct, RollingNumber, usdt } from './numbers'
import { TickRuler } from './tick-ruler'
import { typo } from './typo'

/** One bid in the ladder. */
export interface LadderBid {
  /** Stable key. A row keeps its identity (and animates to its new place) when its amount changes. */
  id: string
  /** Who is bidding, for example "Trader A". */
  trader: string
  /** USDT the trader promises to deliver. */
  delivers: number
  /** A tag for this bid's own status (the app's ACTIVE / ACCEPTED / NOT SELECTED). When given, it replaces the automatic ACCEPTED / NOT SELECTED tag and opens the row's second line. */
  status?: ReactNode
  /** When the bid was placed ("54 min ago"), printed in mono on the row's second line. */
  time?: ReactNode
  /** The trader's note, printed in quotes on the row's second line: cut to one line in the table layout, in full below 570px. */
  note?: string
}

/** Column heads, tag words and scale labels of the ladder. */
export interface LadderWords {
  trader: string
  delivers: string
  cost: string
  bar: string
  action: string
  accept: string
  best: string
  improved: string
  accepted: string
  notSelected: string
  minimum: string
  amount: string
  /** Hidden head of the second line (status, time, note), for screen readers. */
  details: string
  /** Printed after the delivered amount in the two-line layout only, for example "USDT". Default: nothing. */
  unit: string
  /** Printed before the cost in the two-line layout only, where there is no column head, for example "costs you". Default: nothing. */
  costInline: string
}

const WORDS: LadderWords = {
  trader: 'Trader',
  delivers: 'Delivers',
  cost: 'Cost to you',
  bar: 'Above your minimum',
  action: 'Action',
  accept: 'Accept',
  best: 'Best',
  improved: 'Improved',
  accepted: 'Accepted',
  notSelected: 'Not selected',
  minimum: 'Your minimum',
  amount: 'Order amount',
  details: 'Status and note',
  unit: '',
  costInline: '',
}

export interface LadderProps {
  /** The bids, in any order: the ladder sorts them highest first (ties keep the order given). */
  bids: LadderBid[]
  /** The order amount: the right end of every bar's track. */
  amount: number
  /** The user's minimum: the left end of the track. */
  minimum: number
  /** Called when an Accept button is pressed. Leave out for a read-only ladder (no buttons). */
  onAccept?: (bid: LadderBid) => void
  /** The id of the accepted bid: its row is tagged ACCEPTED, the others drop to 55% and are tagged NOT SELECTED, and the buttons go. */
  acceptedId?: string | null
  /** The id of a bid that was just improved: its row carries an IMPROVED tag for as long as this is set. */
  improvedId?: string | null
  /** Which row leads (wash, 2px rule, filled Accept) while no bid is accepted. Default: the highest bid. Pass null for no leading row (an order that closed without a winner). */
  leadId?: string | null
  /** Print the BEST tag on the leading row. Default true. (The app turns it off for a lone bid.) */
  bestTag?: boolean
  /** Show the focus ring on this bid's Accept button without moving focus (the demo's "about to press"). */
  ringId?: string | null
  /** The scale under the rows: a dashed tick ruler with YOUR MINIMUM and ORDER AMOUNT at its ends. Default true. */
  scale?: boolean
  /** Shown instead of the rows when there are no bids. */
  empty?: ReactNode
  /** Replace any of the column heads, tag words or scale labels. */
  words?: Partial<LadderWords>
  /** How amounts are printed (delivers, cost, scale). Default `usdt` (1,000.00). */
  format?: (n: number) => string
  /** How the cost's share of the order amount is printed. Default `pct` (0.80%). */
  formatPercent?: (n: number) => string
  /** Accessible name of the table. Default "Bids, best offer first". */
  label?: string
  className?: string
}

/** Things with weight move on a spring: rows changing place, the BEST tag changing rows. No overshoot. */
const SPRING: Transition = { type: 'spring', stiffness: 420, damping: 38 }
const EASE = [0.2, 0, 0, 1] as const

/**
 * The bid ladder: bids as ruled rows, highest first, each with a 4px bar showing how far it sits above the user's
 * minimum on a track that runs from "your minimum" to "order amount". The leading row has a 2px ledger left rule,
 * the ledger-wash fill and a BEST tag. Rows change place on a layout spring; a changed amount rolls only the
 * digits that differ. Under reduced motion every change is instant.
 *
 * It lays itself out by its own width: a five-column table from 570px, two-line rows below that (see desk.css).
 * A bid with a `status`, `time` or `note` gets a second line under its figures. The app's bids table is this
 * component with those three filled in.
 */
export function Ladder({
  bids, amount, minimum, onAccept, acceptedId = null, improvedId = null, leadId, bestTag = true, ringId = null, scale = true, empty, words,
  format = usdt, formatPercent = pct, label = 'Bids, best offer first', className,
}: LadderProps) {
  const reduced = useReducedMotion()
  const group = useId()
  const w = { ...WORDS, ...words }
  const sorted = bids.map((bid, i) => ({ bid, i })).sort((x, y) => y.bid.delivers - x.bid.delivers || x.i - y.i).map((x) => x.bid)
  const span = Math.max(amount - minimum, 0.01)
  const decided = acceptedId != null && sorted.some((bid) => bid.id === acceptedId)
  const leading = decided ? acceptedId : leadId === undefined ? sorted[0]?.id : leadId
  const withAction = !!onAccept
  const hasDetails = sorted.some((bid) => bid.status != null || bid.time != null || !!bid.note)
  // One tick per USDT when the track is short enough to show it; otherwise 20 even divisions.
  const units = span <= 40 && Number.isInteger(span) ? Math.max(2, span) : 20

  return (
    <div className={cn('desk-ladder', className)} style={withAction || scale ? undefined : ({ '--ladder-action': '0px' } as CSSProperties)}>
      <div role="table" aria-label={label}>
        <div role="row" className="desk-ladder__grid desk-ladder__head">
          <span role="columnheader" className={cn(typo.label, 'desk-ladder__trader')}>{w.trader}</span>
          <span role="columnheader" className={cn(typo.label, 'desk-ladder__delivers !text-[11px] md:!text-[11.5px]')}>{w.delivers}</span>
          <span role="columnheader" className={cn(typo.label, 'desk-ladder__cost')}>{w.cost}</span>
          <span role="columnheader" className={cn(typo.label, 'desk-ladder__barcell whitespace-nowrap')}>{w.bar}</span>
          {withAction && <span role="columnheader" className="sr-only">{w.action}</span>}
          {hasDetails && <span role="columnheader" className="sr-only">{w.details}</span>}
        </div>

        <LayoutGroup id={group}>
          <AnimatePresence initial={false}>
            {sorted.map((bid) => {
              const lead = bid.id === leading
              const dim = decided && !lead
              // Rounded to the 6 decimals of USDT, so 1000 - 992.5 never prints as 7.499999.
              const cost = Number((amount - bid.delivers).toFixed(6))
              // An order whose minimum is its whole amount has no track to measure on: every bid fills it.
              const share = amount > minimum ? Math.min(1, Math.max(0, (bid.delivers - minimum) / span)) : 1
              const details = bid.status != null || bid.time != null || !!bid.note
              return (
                <motion.div
                  key={bid.id}
                  role="row"
                  layout={reduced ? false : 'position'}
                  initial={reduced ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: dim ? 0.55 : 1 }}
                  exit={reduced ? undefined : { height: 0, opacity: 0 }}
                  transition={reduced ? { duration: 0 } : { layout: SPRING, height: { duration: 0.24, ease: EASE }, opacity: { duration: 0.2, ease: EASE } }}
                  className="desk-ladder__row overflow-hidden"
                  data-lead={lead || undefined}
                >
                  {/* The one-time flash of a row that has just arrived. AnimatePresence initial={false} skips it for rows present at first. */}
                  {!reduced && (
                    <motion.span aria-hidden className="pointer-events-none absolute inset-0 bg-ledger-wash" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.2, ease: EASE }} />
                  )}
                  <div className="desk-ladder__grid desk-ladder__cells" data-details={details || undefined}>
                    <span role="cell" className="desk-ladder__trader flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-sans text-[15px] font-medium leading-[1.3] text-ink">{bid.trader}</span>
                      {decided && bid.status == null && <Tag variant={lead ? 'ledger' : 'solid'}>{lead ? w.accepted : w.notSelected}</Tag>}
                      {!decided && lead && bestTag && (
                        reduced
                          ? <Tag variant="ledger">{w.best}</Tag>
                          : <motion.span layoutId="best" transition={SPRING} className="inline-flex"><Tag variant="ledger">{w.best}</Tag></motion.span>
                      )}
                      {!decided && bid.id === improvedId && <Tag stamp>{w.improved}</Tag>}
                    </span>
                    <span role="cell" className="desk-ladder__delivers font-mono font-medium leading-[1.4] text-ink">
                      <RollingNumber value={bid.delivers} format={format} />
                      {w.unit && <span className={cn(typo.label, 'desk-ladder__inline ml-1.5')}>{w.unit}</span>}
                    </span>
                    <span role="cell" className="desk-ladder__cost whitespace-nowrap font-mono text-[13px] leading-[1.4] tabular-nums text-ink-2">
                      {w.costInline && <span className="desk-ladder__inline font-sans">{w.costInline} </span>}
                      {format(cost)} <span className="text-ink-3">({formatPercent(amount > 0 ? (cost / amount) * 100 : 0)})</span>
                    </span>
                    <span role="cell" className="desk-ladder__barcell">
                      <span className="sr-only">{format(Number((bid.delivers - minimum).toFixed(6)))} {w.bar.toLowerCase()}</span>
                      <span aria-hidden className="block h-1 overflow-hidden bg-surface-3">
                        <span className={cn('desk-ladder__bar block h-full', lead ? 'bg-ledger-dim' : 'bg-ink-3')} style={{ transform: `scaleX(${share})` }} />
                      </span>
                    </span>
                    {withAction && (
                      <span role="cell" className="desk-ladder__action">
                        {!decided && (
                          <Button
                            size="xs"
                            variant={lead ? 'default' : 'outline'}
                            // 44px high in the two-line (phone) layout, where it is the row's one control; 32px in the
                            // table, where the button's invisible ::after keeps the touch target at 44px.
                            className={cn('h-11 px-4 @min-[570px]/desk-ladder:h-8 @min-[570px]/desk-ladder:px-3', bid.id === ringId && 'outline-2 outline-offset-2 outline-ledger')}
                            // The visible word stays the whole label (so "Accept" can be found by its text); the name says whose bid.
                            aria-label={`${w.accept} the bid of ${bid.trader}`}
                            onClick={() => onAccept?.(bid)}
                          >
                            {w.accept}
                          </Button>
                        )}
                      </span>
                    )}
                    {details && (
                      <span role="cell" className="desk-ladder__details">
                        {bid.status}
                        {bid.time != null && <span className="shrink-0 whitespace-nowrap font-mono text-xs leading-[1.4] tabular-nums text-ink-3 [word-spacing:-0.2em]">{bid.time}</span>}
                        {bid.note && <span className="desk-ladder__note font-sans text-[13px] leading-[1.45] text-ink-2" title={bid.note}>“{bid.note}”</span>}
                      </span>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </LayoutGroup>
      </div>
      {sorted.length === 0 && empty != null && <p className="border-t border-rule py-6 font-sans text-sm text-ink-2">{empty}</p>}

      <div aria-hidden className="h-px bg-rule" />
      {scale && (
        <div className="desk-ladder__grid desk-ladder__scale">
          <ScaleLabel className="desk-ladder__min" word={w.minimum} value={format(minimum)} />
          <div className="desk-ladder__ruler"><TickRuler units={units} dashed /></div>
          <ScaleLabel className="desk-ladder__max" word={w.amount} value={format(amount)} />
        </div>
      )}
    </div>
  )
}

function ScaleLabel({ word, value, className }: { word: string; value: string; className?: string }) {
  return (
    <span className={cn(typo.label, 'whitespace-nowrap', className)}>
      <span className="block">{word}</span>
      <span className="mt-0.5 block text-[13px] font-normal tracking-normal tabular-nums text-ink-2 md:text-[13px]">{value}</span>
    </span>
  )
}
