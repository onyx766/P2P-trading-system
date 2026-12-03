import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Slider } from 'radix-ui'
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ExampleTag, MonoLabel, Paper, PaperRow, PaperRows, Perforation, Reveal, RollingNumber, Rule, Section, SectionHeader, Tag,
  pct, plain, typo, usdt, useExampleOrder, useTerms,
} from '@/components/desk'
import { InputWithSuffix } from '@/components/ui/input'
import { CHAINS } from '@/lib/chains'
import { cn } from '@/lib/utils'
import { cents, clamp, cleanAmount, parseAmount, sliderRange, statement, type Statement } from './fees-math'

// § 4 Fees: the balanced statement. A paper settlement statement whose amount and bid the visitor can change; the
// ledger shows what each of the three parties sends, receives and nets, and the check line proves the nets sum to
// zero. Desktop: the heading block is sticky on the left while the sheet scrolls past. Phones: the ledger becomes
// three account blocks.

/** Inputs on paper: the graphite input colours do not work on the light sheet. */
const PAPER_INPUT =
  'h-11 border-paper-ink-2 bg-transparent font-mono text-[17px] font-medium tabular-nums text-paper-ink hover:border-paper-ink focus-visible:border-paper-ink'

/** Half the slider thumb's width: Radix keeps the thumb inside the track, so its centre drifts by up to this much. */
const THUMB_HALF = 5

/** Rules on the sheet draw one after another: 600ms each, 60ms apart. */
const RULE_MS = 600
const RULE_STEP = 60

/** One figure of the ledger: the amount and the short descriptor beneath it. */
interface Figure {
  value: string
  note?: string
}

/** One party's column: what it sends, receives and nets. */
interface Account {
  key: 'you' | 'trader' | 'platform'
  head: string
  sends: Figure
  receives: Figure
  net: number
  netNote?: string
  /** Shown under the net only when the trader would lose money. */
  loss?: boolean
}

function accounts(s: Statement, from: string, to: string): Account[] {
  return [
    {
      key: 'you',
      head: 'You',
      sends: { value: usdt(s.amount), note: `on ${from}, to escrow` },
      receives: { value: usdt(s.bid), note: `on ${to}` },
      net: s.userNet,
      netNote: `(${pct(s.userCostPercent)})`,
    },
    {
      key: 'trader',
      head: 'Trader',
      sends: { value: usdt(s.bid), note: `on ${to}, to you` },
      receives: { value: usdt(s.traderPaid), note: `on ${from}, from escrow` },
      net: s.traderNet,
      loss: s.traderNet < 0,
    },
    {
      key: 'platform',
      head: 'Platform',
      sends: { value: '—' },
      receives: { value: usdt(s.fee), note: 'the fee' },
      net: s.platformNet,
    },
  ]
}

/** Negative nets in paper red with a true minus, positive in paper green with a plus. No transition. */
const netTone = (n: number) => (n < 0 ? 'text-negative' : n > 0 ? 'text-ledger' : 'text-ink')

/** A row on the sheet whose hairline draws in from the left (the kit's row hairline cannot animate). */
function RuledRow({ step, bar, className, children, ...props }: { step: number; bar?: boolean; className?: string; children: ReactNode; role?: string }) {
  return (
    <PaperRow plain bar={bar} className={className} {...props}>
      <Rule draw duration={RULE_MS} delay={step * RULE_STEP} className="absolute inset-x-[var(--paper-px)] top-0" />
      {children}
    </PaperRow>
  )
}

/** An amount (17px mono, rolling) with its 13px descriptor. */
function FigureCell({ figure, className }: { figure: Figure; className?: string }) {
  return (
    <span className={cn('block', className)}>
      <RollingNumber value={figure.value} className={typo.value} />
      {figure.note && <span className="mt-0.5 block font-sans text-[13px] leading-[1.4] text-ink-2">{figure.note}</span>}
    </span>
  )
}

/** A net: 20px/600 mono over the accounting double rule, recoloured by sign, with its note or the trader-loss line. */
function NetCell({ account, step, className }: { account: Account; step: number; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <span className={cn('flex flex-col items-end', className)}>
      <span className="inline-grid">
        <RollingNumber value={usdt(account.net, { sign: true })} className={cn('font-mono text-xl font-semibold leading-[1.3]', netTone(account.net))} />
        <Rule double draw duration={RULE_MS} delay={step * RULE_STEP} className="mt-1" />
      </span>
      {account.netNote && <span className="mt-1.5 block font-sans text-[13px] leading-[1.4] text-ink-2">{account.netNote}</span>}
      <AnimatePresence initial={false}>
        {account.loss && (
          <motion.span
            key="loss"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0 } }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="mt-1.5 block max-w-[15rem] text-balance text-right font-sans text-[13px] leading-[1.4] text-negative"
          >
            At this bid the trader would pay to fill the order.
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

/** Tablet and desktop: four columns (row label, You, Trader, Platform) and three rows. */
function LedgerTable({ list }: { list: Account[] }) {
  const grid = 'grid grid-cols-[96px_repeat(3,minmax(0,1fr))] items-baseline gap-x-4 md:max-lg:grid-cols-[120px_repeat(3,minmax(0,1fr))] xl:grid-cols-[120px_repeat(3,minmax(0,1fr))]'
  const rows: { label: string; pick: (a: Account) => Figure; bar?: boolean }[] = [
    { label: 'Sends', pick: (a) => a.sends },
    { label: 'Receives', pick: (a) => a.receives, bar: true },
  ]
  return (
    <div role="table" aria-label="Settlement statement" className="mt-8 hidden md:block">
      <PaperRows>
        <PaperRow plain role="row" className={cn(grid, 'pb-2.5')}>
          <span role="columnheader"><span className="sr-only">Line</span></span>
          {list.map((a) => (
            <MonoLabel key={a.key} role="columnheader" className="text-right">{a.head}</MonoLabel>
          ))}
        </PaperRow>
        {rows.map((row, i) => (
          <RuledRow key={row.label} step={i + 1} bar={row.bar} role="row" className={cn(grid, 'min-h-[60px] py-3')}>
            <MonoLabel role="rowheader">{row.label}</MonoLabel>
            {list.map((a) => (
              <span key={a.key} role="cell" className="min-w-0 text-right">
                <FigureCell figure={row.pick(a)} />
              </span>
            ))}
          </RuledRow>
        ))}
        <RuledRow step={3} role="row" className={cn(grid, 'min-h-[60px] pt-3.5 pb-4')}>
          <MonoLabel role="rowheader">Net</MonoLabel>
          {list.map((a) => (
            <span key={a.key} role="cell" className="min-w-0">
              <NetCell account={a} step={5} />
            </span>
          ))}
        </RuledRow>
      </PaperRows>
      <Rule draw duration={RULE_MS} delay={4 * RULE_STEP} />
    </div>
  )
}

/** Phones: three account blocks, each a short ruled list of Sends, Receives and Net. */
function LedgerBlocks({ list }: { list: Account[] }) {
  return (
    <div className="mt-8 grid gap-y-7 md:hidden">
      {list.map((a, k) => (
        <section key={a.key} aria-label={a.head}>
          <MonoLabel as="h4" className="text-ink">{a.head}</MonoLabel>
          <PaperRows className="mt-2.5">
            <RuledRow step={k * 3 + 1} className="flex items-baseline justify-between gap-x-4 py-3">
              <MonoLabel>Sends</MonoLabel>
              <FigureCell figure={a.sends} className="text-right" />
            </RuledRow>
            <RuledRow step={k * 3 + 2} bar className="flex items-baseline justify-between gap-x-4 py-3">
              <MonoLabel>Receives</MonoLabel>
              <FigureCell figure={a.receives} className="text-right" />
            </RuledRow>
            <RuledRow step={k * 3 + 3} className="flex items-baseline justify-between gap-x-4 pt-3 pb-1">
              <MonoLabel>Net</MonoLabel>
              <NetCell account={a} step={k * 3 + 4} />
            </RuledRow>
          </PaperRows>
        </section>
      ))}
    </div>
  )
}

/** The bid slider: a Radix slider styled for paper, with one labelled tick at the trader's break-even point. */
function BidSlider({ amount, breakEven, bid, onChange }: { amount: number; breakEven: number; bid: number; onChange: (value: number) => void }) {
  const labelId = useId()
  const { min, max, step } = sliderRange(amount, breakEven)
  const p = clamp((breakEven - min) / Math.max(0.01, max - min), 0, 1) * 100
  // Where the thumb's centre sits when the bid equals break-even (Radix shifts it inward near the ends).
  const at = `calc(${p}% + ${THUMB_HALF * (1 - p / 50)}px)`
  // The label hangs on whichever side of the tick has more room, and wraps rather than leaving the field.
  const labelStyle: CSSProperties = p > 50 ? { marginRight: `calc(100% - ${at} + 8px)`, textAlign: 'right' } : { marginLeft: `calc(${at} + 8px)` }
  return (
    <div className="relative mt-3">
      <span aria-hidden className="pointer-events-none absolute top-1 bottom-0 w-px bg-paper-ink-2" style={{ left: at }} />
      <Slider.Root
        min={min}
        max={max}
        step={step}
        value={[clamp(bid, min, max)]}
        onValueChange={([v]) => onChange(v)}
        className="relative flex h-5 cursor-pointer touch-none select-none items-center"
      >
        <Slider.Track className="relative h-0.5 grow bg-paper-rule">
          <Slider.Range className="absolute h-full bg-paper-ink" />
        </Slider.Track>
        <Slider.Thumb
          aria-label="Accepted bid"
          aria-describedby={labelId}
          className="block h-5 w-2.5 rounded-[2px] bg-paper-ink shadow-[0_0_0_2px_var(--paper)] transition-colors duration-[120ms] hover:bg-black active:cursor-grabbing"
        />
      </Slider.Root>
      <MonoLabel as="p" id={labelId} className="mt-1.5 text-pretty text-[11px] md:text-[11px]" style={labelStyle}>
        Trader breaks even at {usdt(breakEven)}
      </MonoLabel>
    </div>
  )
}

/** The BALANCED tag. Its outline pulses once from 40% to 100% opacity (200ms) each time `beat` changes. */
function BalancedTag({ beat }: { beat: string }) {
  const outline = useRef<HTMLSpanElement | null>(null)
  const reduced = useReducedMotion()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (reduced) return
    outline.current?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' })
  }, [beat, reduced])
  return (
    <Tag variant="ledger" className="relative border-transparent">
      Balanced
      <span ref={outline} aria-hidden className="pointer-events-none absolute -inset-px rounded-[inherit] border border-ledger-dim" />
    </Tag>
  )
}

/** The check line: the three nets and their sum, which is always zero. */
function CheckLine({ s }: { s: Statement }) {
  const sum = cents(s.userNet + s.traderNet + s.platformNet)
  return (
    // Phones: the three nets on the first line, "= 0.00" and the tag on the second. From 768px: one line, the tag
    // at its right end. (On phones the paragraph's two parts take part in the grid directly.)
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 font-mono text-[15px] leading-[1.5] tabular-nums text-ink">
      <p className="contents md:block">
        <span className="col-span-2">
          <RollingNumber value={usdt(s.userNet)} />
          {' '}{s.traderNet < 0 ? '−' : '+'}{' '}
          <RollingNumber value={usdt(Math.abs(s.traderNet))} />
          {' + '}
          <RollingNumber value={usdt(s.platformNet)} />
        </span>
        {' '}
        <span className="whitespace-nowrap">= {usdt(sum)}</span>
      </p>
      <BalancedTag beat={`${s.amount}|${s.bid}`} />
    </div>
  )
}

/** § 4: the section. */
export default function Fees() {
  const ex = useExampleOrder()
  const terms = useTerms()
  const fee = plain(terms.feePercent)
  const from = CHAINS[ex.from].label
  const to = CHAINS[ex.to].label
  const amountId = useId()
  const bidId = useId()

  const [amountText, setAmountText] = useState(() => usdt(ex.amount))
  const [bidText, setBidText] = useState(() => usdt(ex.accepted))
  // The bid as a share of the amount, so changing the amount keeps the same rate (992 on 1,000 becomes 4,960 on 5,000).
  const [ratio, setRatio] = useState(() => ex.accepted / ex.amount)

  const clampAmount = (text: string) => cents(clamp(parseAmount(text) ?? terms.minOrder, terms.minOrder, terms.maxOrder))
  const amount = clampAmount(amountText)
  const bid = cents(clamp(parseAmount(bidText) ?? 0, 0, amount))
  const s = statement(amount, bid, terms.feePercent)
  const list = accounts(s, from, to)

  const editAmount = (raw: string) => {
    const text = cleanAmount(raw)
    setAmountText(text)
    setBidText(usdt(cents(clampAmount(text) * ratio)))
  }
  const editBid = (raw: string) => {
    const text = cleanAmount(raw)
    setBidText(text)
    setRatio(amount > 0 ? clamp(parseAmount(text) ?? 0, 0, amount) / amount : 1)
  }
  const slide = (value: number) => {
    const v = cents(Math.min(value, amount))
    setBidText(usdt(v))
    setRatio(amount > 0 ? v / amount : 1)
  }

  return (
    <Section id="fees" n={4} label="Fees">
      <div className="grid grid-cols-12 gap-x-6 gap-y-12 md:gap-y-14">
        <div className="col-span-12 max-w-[42rem] lg:sticky lg:top-24 lg:col-span-4 lg:max-w-none lg:self-start">
          <SectionHeader
            title="One fee, taken from the trader’s payout."
            lead={`When a trade completes, the platform keeps ${fee}% of the order amount. It comes out of what the trader is paid, never out of what you receive. Posting an order and placing a bid cost nothing.`}
          >
            <Rule draw className="mt-8" />
            <p className={cn(typo.small, 'mt-4')}>Traders know the fee when they bid, so their bids already allow for it.</p>
          </SectionHeader>
        </div>

        <div className="col-span-12 lg:col-span-8">
          <MonoLabel as="p" className="mb-4">Change the numbers</MonoLabel>
          <Reveal distance={16} duration={480} amount={0.15}>
            <Paper className="[--ring:var(--paper-accent)]">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span className="flex items-center gap-x-3">
                  <MonoLabel as="h3" className="text-xs text-ink md:text-xs">Settlement statement</MonoLabel>
                  <ExampleTag />
                </span>
                <MonoLabel as="p">{ex.ref} · {from} → {to}</MonoLabel>
              </div>
              <Rule strong draw duration={RULE_MS} className="mt-4" />

              <div className="mt-6 grid gap-x-6 gap-y-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <label htmlFor={amountId} className={cn(typo.label, 'mb-1.5 block')}>Order amount</label>
                  <InputWithSuffix
                    id={amountId}
                    suffix="USDT"
                    inputMode="decimal"
                    autoComplete="off"
                    spellCheck={false}
                    value={amountText}
                    onChange={(e) => editAmount(e.target.value)}
                    onBlur={() => setAmountText(usdt(amount))}
                    className={PAPER_INPUT}
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor={bidId} className={cn(typo.label, 'mb-1.5 block')}>Accepted bid</label>
                  <InputWithSuffix
                    id={bidId}
                    suffix="USDT"
                    inputMode="decimal"
                    autoComplete="off"
                    spellCheck={false}
                    value={bidText}
                    onChange={(e) => editBid(e.target.value)}
                    onBlur={() => setBidText(usdt(bid))}
                    className={PAPER_INPUT}
                  />
                  <BidSlider amount={amount} breakEven={s.traderPaid} bid={bid} onChange={slide} />
                </div>
                <div className="flex items-baseline justify-between gap-x-4 md:block md:text-right">
                  <MonoLabel as="p" className="md:mb-1.5">Platform fee</MonoLabel>
                  <p className="font-mono text-[17px] font-medium tabular-nums text-ink md:flex md:h-11 md:items-center md:justify-end">{fee}%</p>
                </div>
              </div>

              <LedgerTable list={list} />
              <LedgerBlocks list={list} />

              <Perforation className="mt-6" />
              <CheckLine s={s} />
              <p className="mt-5 text-[12.5px] leading-[1.45] text-ink-2">
                Illustrative figures. Not shown: the network fee each sender pays to their own chain for their transfer.
              </p>
            </Paper>
          </Reveal>
        </div>
      </div>
    </Section>
  )
}
