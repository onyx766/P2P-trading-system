import { ArrowLeftRight, RotateCcw } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion, type Transition } from 'motion/react'
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  clock, ExampleTag, Ladder, Perforation, plain, Reveal, RollingNumber, Route, Rule, Section, SectionHeader, Tag, Ticket, TicketPane,
  TicketRow, TicketRows, TicketStub, typo, usdt, useEnter, useExampleOrder, useTerms, Wipe,
  type LadderBid,
} from '@/components/desk'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CHAINS, otherChain } from '@/lib/chains'
import { cn } from '@/lib/utils'
import { ETHEREUM_DESTINATION, POSTED_SECONDS_AGO, useMinWidth, usePriceDemo, type PriceStep } from './price-demo'

// § 1 Price: steps 01 to 03 on a working ticket and bid ladder. The demo (price-demo.ts) posts order #42, lets three
// traders bid and accepts the best bid, then stops; the visitor can pause it, replay it, jump to a step, accept any
// bid and flip the direction. Every figure comes from the live terms and the kit's example order.

/** The ladder's layout spring, also used by the bar that marks the active step. */
const SPRING: Transition = { type: 'spring', stiffness: 420, damping: 38 }
const EASE = [0.2, 0, 0, 1] as const

const NOTE = 'This is an example.'
const NOTE_LINK = 'Create an account to post a real order.'

/** 20 -> "20 minutes": the step text spells the unit out. */
const minutes = (n: number) => `${plain(n)} ${n === 1 ? 'minute' : 'minutes'}`

/** Grid placement of a step column (and of the bar on it): stacked rows on phones, three 4-column columns from 768px. */
const place = (i: number) => ({ '--row': i + 1, '--cols': `${i * 4 + 1} / span 4` }) as CSSProperties
const PLACE = '[grid-row:var(--row)] [grid-column:1] md:[grid-row:1] md:[grid-column:var(--cols)]'

/** From 1024 to 1279px the ticket pane is only four columns wide, so its rows put the value under the label. */
const ROW = 'lg:max-xl:flex-col lg:max-xl:items-start lg:max-xl:justify-center'

/** Fades the old content out and the new one in when `id` changes (200ms in all). Instant under reduced motion. */
function Swap({ id, children }: { id: string; children: ReactNode }) {
  const reduced = useReducedMotion()
  if (reduced) return children
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={id}
        className="inline-block"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.1, ease: EASE }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  )
}

/** § 1 of the landing page: the price is settled on an open order, and no money moves. */
export default function Price() {
  const terms = useTerms()
  const order = useExampleOrder()
  const reduced = useReducedMotion() ?? false
  const demo = usePriceDemo(order, reduced)
  const { frame } = demo
  const wide = useMinWidth(768)
  const header = useEnter<HTMLDivElement>()
  const uid = useId()
  const [flipped, setFlipped] = useState(false)
  const from = flipped ? order.to : order.from
  const to = otherChain(from)
  const active = frame.step - 1
  const accepted = frame.acceptedId != null
  const noteRef = useRef<HTMLParagraphElement | null>(null)
  const focusNote = useRef(false)

  const steps = [
    {
      title: 'Post',
      text: 'Say how much USDT you are sending, the least you will accept on the other chain, the address it should arrive at, and how long to keep the order open: 5 minutes to 24 hours. Posting is free.',
    },
    {
      title: 'Bid',
      text: 'Approved traders are notified. A bid is a promise to deliver a set amount of USDT, anywhere from your minimum up to the full order amount. Traders can improve their bid until you accept one.',
    },
    {
      title: 'Accept',
      text: `You see every bid, highest first, with what each one would cost you. Accept one and the others are turned down. From that moment you have ${minutes(terms.lockMinutes)} to lock your funds.`,
    },
  ]

  const closesIn = clock(Math.max(0, terms.orderMinutes * 60 - POSTED_SECONDS_AGO - demo.seconds) / 60)
  const lockWithin = clock(Math.max(0, terms.lockMinutes * 60 - demo.lockSeconds) / 60)

  // The pressed Accept button disappears with the accept: a keyboard user's place moves to the line that appears.
  const onAccept = (bid: LadderBid) => {
    focusNote.current = !!demo.panelRef.current?.contains(document.activeElement)
    demo.accept(bid.id)
  }
  useEffect(() => {
    if (!accepted || !focusNote.current) return
    focusNote.current = false
    noteRef.current?.focus({ preventScroll: true })
  }, [accepted])

  const rows: { label: ReactNode; value: ReactNode; swap?: string }[] = [
    { label: 'You send', value: `${usdt(order.amount)} USDT · ${CHAINS[from].standard}`, swap: from },
    { label: 'Least you will accept', value: `${usdt(order.minimum)} USDT · ${CHAINS[to].standard}`, swap: to },
    {
      label: <Swap id={to}>{`Destination address on ${CHAINS[to].label}`}</Swap>,
      value: to === 'solana' ? order.destination : ETHEREUM_DESTINATION,
      swap: to,
    },
    { label: 'Keep the order open for', value: `${plain(terms.orderMinutes)} min` },
  ]

  return (
    <Section id="price" n={1} label="Price" aria-labelledby="price-title" data-price-demo={demo.status} data-price-step={frame.step}>
      <div className="grid grid-cols-12 gap-x-6">
        <Reveal className="col-span-12 lg:col-span-7">
          <SectionHeader
            id="price-title"
            kicker="Steps 01–03"
            title="First, the price."
            lead="A trade starts as an open order. Three steps settle what it will cost you, and no money moves in any of them."
          />
        </Reveal>
      </div>

      <Tabs
        value={String(frame.step)}
        onValueChange={(value) => demo.jump(Number(value) as PriceStep)}
        orientation={wide ? 'horizontal' : 'vertical'}
        className="mt-12"
      >
        {/* The step header: one hairline across all three columns, with the ledger bar lying on the active one. */}
        <div ref={header.ref}>
          <Rule draw play={header.entered} />
          <TabsList aria-label="Steps 01 to 03" className="grid grid-cols-1 gap-0 overflow-visible pr-0 shadow-none sm:gap-0 md:grid-cols-12 md:gap-x-6">
            {steps.map((step, i) => (
              <Reveal key={step.title} play={header.entered} delay={80 + i * 120} className={cn(PLACE, i > 0 && 'border-t border-rule md:border-t-0')} style={place(i)}>
                <TabsTrigger
                  value={String(i + 1)}
                  aria-labelledby={`${uid}-n${i} ${uid}-t${i}`}
                  aria-describedby={`${uid}-d${i}`}
                  // Radix focuses the tab from script on mousedown, which Chrome then draws with the keyboard focus ring.
                  // A mouse click only has to switch the step, so the click does that (also for the step already active,
                  // which Radix would not report). Keyboard focus, arrows, Enter and Space work as before.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => demo.jump((i + 1) as PriceStep)}
                  className="group block h-auto w-full whitespace-normal border-0 py-4 text-left font-normal focus-visible:outline-offset-2 md:pt-5 md:pr-6 md:pb-7"
                >
                  <span className="flex items-baseline gap-x-3 md:block">
                    <span
                      id={`${uid}-n${i}`}
                      className={cn(
                        'font-mono text-[13px] font-medium leading-[1.3] tabular-nums transition-colors duration-200',
                        i === active ? 'text-ledger' : 'text-ink-3 group-hover:text-ink-2',
                      )}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span id={`${uid}-t${i}`} className={cn(typo.h3, 'md:mt-2 md:block')}>{step.title}</span>
                  </span>
                  {/* Phones show the text of the active step only; it opens and closes in 200ms. */}
                  <span
                    className={cn(
                      'grid transition-[grid-template-rows,opacity,visibility] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none md:visible md:grid-rows-[1fr] md:opacity-100',
                      i === active ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr] opacity-0',
                    )}
                  >
                    <span className="min-h-0 overflow-hidden">
                      <span id={`${uid}-d${i}`} className="block pt-2 text-[15px] leading-[1.55] text-ink-2 md:pt-2.5">{step.text}</span>
                    </span>
                  </span>
                </TabsTrigger>
              </Reveal>
            ))}
            <motion.span
              aria-hidden
              layout={!reduced}
              initial={false}
              animate={{ opacity: header.entered ? 1 : 0 }}
              transition={{ layout: SPRING, opacity: { duration: 0.2, ease: EASE } }}
              data-first={active === 0 || undefined}
              className={cn(PLACE, 'pointer-events-none relative z-10 -mt-px block h-0.5 self-start bg-ledger data-first:-mt-0.5 md:-mt-0.5')}
              style={place(active)}
            />
          </TabsList>
        </div>

        <Reveal from="none" duration={320} className="mt-6">
          <TabsContent
            value={String(frame.step)}
            ref={demo.panelRef}
            tabIndex={-1}
            aria-labelledby={`${uid}-n${active} ${uid}-t${active}`}
            {...demo.panelProps}
          >
            <Ticket
              id={order.ref}
              tags={<ExampleTag />}
              ticks
              right={
                <>
                  {accepted ? (
                    <Tag key="accepted" stamp>Accepted</Tag>
                  ) : (
                    <Tag key={frame.printed ? `open-${demo.run}` : 'open'} stamp={frame.printed}>Open</Tag>
                  )}
                  <span className="whitespace-nowrap">
                    {accepted ? 'lock within' : 'closes in'}{' '}
                    {/* A different clock when the status changes: a fresh figure, not digits rolling from one to the other. */}
                    <RollingNumber key={accepted ? 'lock' : 'close'} value={accepted ? lockWithin : closesIn} className="text-ink" />
                  </span>
                </>
              }
            >
              {/* Two panes from 1024px: 5 + 7 columns as specified from 1280px; 4 + 8 below that, where seven columns
                  would be too narrow for the ladder's table layout. */}
              <div className="grid lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <TicketPane className="flex flex-col lg:border-r lg:border-rule">
                  <TicketRows>
                    <TicketRow label="Route" className={ROW} valueClassName="gap-x-3">
                      <Wipe play={frame.printed} duration={240}>
                        <Swap id={from}><Route from={from} to={to} /></Swap>
                      </Wipe>
                      <Button variant="outline" size="icon-sm" aria-label="Flip direction" onClick={() => setFlipped(!flipped)}>
                        <ArrowLeftRight aria-hidden />
                      </Button>
                    </TicketRow>
                    {rows.map((row, i) => (
                      <TicketRow key={i} label={row.label} className={ROW}>
                        <Wipe play={frame.printed} delay={(i + 1) * 80} duration={240}>
                          {row.swap ? <Swap id={row.swap}>{row.value}</Swap> : row.value}
                        </Wipe>
                      </TicketRow>
                    ))}
                  </TicketRows>
                  {/* Beside the ladder pane, the stub drops to the bottom and its line sits level with the footnote line. */}
                  <div aria-hidden className="min-h-1 flex-1" />
                  <Perforation className="lg:[--notch-r:0]" />
                  <TicketStub items={[['Posting fee', usdt(0)], ['Locked', usdt(0)]]} className="lg:pb-2.5" />
                </TicketPane>

                <TicketPane className="flex flex-col border-t border-rule lg:border-t-0">
                  <div className="mb-4 flex items-baseline justify-between gap-x-4">
                    <h3 className="font-sans text-base font-semibold leading-[1.3] text-ink">
                      Bids <RollingNumber value={frame.bids.length} format={String} className="ml-1 font-mono text-[13px] font-normal text-ink-3" />
                    </h3>
                    <span className="font-sans text-[13px] leading-[1.45] text-ink-3">Best offer first</span>
                  </div>
                  <div className="grid">
                    <Ladder
                      // On phones the leading row's fill runs to the ticket's edges, as in the app's bids card.
                      className="col-start-1 row-start-1 self-start max-md:[--ladder-bleed:16px]"
                      bids={frame.bids}
                      amount={order.amount}
                      minimum={order.minimum}
                      onAccept={onAccept}
                      acceptedId={frame.acceptedId}
                      improvedId={frame.improvedId}
                      ringId={frame.ringId}
                      bestTag={frame.bids.length > 1}
                    />
                    {/* While the panes sit side by side, an invisible copy of the full ladder keeps the room of the bids
                        still to come, so the ticket never changes height as rows open. */}
                    <div aria-hidden inert className="invisible col-start-1 row-start-1 hidden lg:block">
                      <Ladder bids={order.bids} amount={order.amount} minimum={order.minimum} />
                    </div>
                  </div>
                  {/* The line that follows an accept. Beside the ticket pane its room is kept from the start (the invisible
                      copy), so the ticket never changes size; stacked, it opens under the ladder like a new row. */}
                  <div className="grid font-sans text-sm leading-[1.5]">
                    <p aria-hidden className="invisible col-start-1 row-start-1 hidden select-none pt-4 lg:block">{NOTE} {NOTE_LINK}</p>
                    <AnimatePresence initial={false}>
                      {accepted && (
                        <motion.div
                          key="note"
                          className="col-start-1 row-start-1"
                          initial={{ height: 0, opacity: 0, overflow: 'hidden' }}
                          animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }}
                          exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
                          transition={{ duration: reduced ? 0 : 0.2, ease: EASE }}
                        >
                          <p ref={noteRef} tabIndex={-1} className="pt-4 text-ink-2 outline-none">
                            {NOTE}{' '}
                            <Link
                              to="/register"
                              className="rounded-sm text-ink underline decoration-rule-strong underline-offset-4 transition-colors duration-[120ms] hover:text-ledger hover:decoration-ledger"
                            >
                              {NOTE_LINK}
                            </Link>
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-x-4 pt-4">
                    <p className={typo.caption}>Bids below your minimum are not allowed.</p>
                    <Button variant="ghost" size="sm" className="-mr-3 shrink-0" onClick={demo.replay}>
                      <RotateCcw aria-hidden />
                      Replay
                    </Button>
                  </div>
                </TicketPane>
              </div>
            </Ticket>
          </TabsContent>
          <p className={cn(typo.caption, 'mt-4')}>Example order with made-up bids. Real orders look the same.</p>
        </Reveal>
      </Tabs>
    </Section>
  )
}
