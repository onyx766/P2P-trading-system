import { Check } from 'lucide-react'
import { useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  ExampleTag, MonoLabel, Paper, PaperRow, Perforation, Rule, Section, SectionHeader, Tag, typo, useExampleOrder,
} from '@/components/desk'
import { cn } from '@/lib/utils'

// § 7 The record: order #42's timeline as a paper tape that feeds out as you scroll, line by line. Beside each
// entry that sends an email, a note in the left margin names the recipient and the subject; beside the two
// transfers, a note in the right margin lists the checks the platform runs on the transaction. The entries, the
// subjects and the checks are the product's own strings. On tablets and phones the notes move inside the tape.

/** One line of the timeline. */
interface Entry {
  time: string
  /** The event message, exactly as the product writes it. */
  text: ReactNode
  /** The transaction hash printed under a transfer line (and the green bar under it). */
  hash?: string
  /** The email this step sends: [recipient, subject]. */
  email?: [string, string]
  /** How many entries the email note stands beside (the bid email goes out for each of the four bids). */
  span?: number
  /** Whether the transfer's on-chain checks are listed beside it. */
  checks?: boolean
}

const CHECKS = ['transaction succeeded', 'it is USDT', 'sent to the expected address', 'at least the expected amount', 'hash not used on another order']

// Grid rows on the desktop layout: row 1 is the tape header, rows 2–11 the ten entries, row 12 the foot.
// Written out so Tailwind sees every class.
const ROW = ['', 'lg:row-start-1', 'lg:row-start-2', 'lg:row-start-3', 'lg:row-start-4', 'lg:row-start-5', 'lg:row-start-6', 'lg:row-start-7', 'lg:row-start-8', 'lg:row-start-9', 'lg:row-start-10', 'lg:row-start-11', 'lg:row-start-12']
const SPAN: Record<number, string> = { 1: '', 4: 'lg:row-span-4' }

/** How many entries have been printed when the cut is at `value` (entries end at the shares in `ends`). */
const countPrinted = (ends: number[], value: number) => ends.filter((end) => value >= end - 0.002).length

/** The ten entries of order #42, with the example order's own numbers. */
function useEntries(): Entry[] {
  const ex = useExampleOrder()
  const n = `#${ex.id}`
  // The product prints amounts as plain numbers (990.5, 1000), so these do too.
  const [b1, b2, b3, b4] = ex.history.map((bid) => String(bid.delivers))
  return [
    { time: '14:02:11', text: 'Order created.', email: ['to traders', `New order ${n}: ${ex.amount} USDT ${ex.from} →\u00a0${ex.to}`] },
    { time: '14:03:05', text: `New bid: ${b1} USDT delivered.`, email: ['to you, for each bid', `New bid on order ${n}`], span: 4 },
    { time: '14:03:52', text: `New bid: ${b2} USDT delivered.` },
    { time: '14:05:30', text: `New bid: ${b3} USDT delivered.` },
    { time: '14:06:02', text: `New bid: ${b4} USDT delivered.` },
    { time: '14:07:18', text: `Bid of ${ex.accepted} accepted. Waiting for the user to lock funds.`, email: ['to the trader', `Your bid won order ${n}`] },
    { time: '14:13:47', text: 'Funds locked in escrow. Trader must deliver now.', hash: 'tx 0x9f3c…e21a', email: ['to the trader', `Order ${n}: funds locked, deliver now`], checks: true },
    { time: '14:21:05', text: 'Trader delivered. Waiting for user confirmation.', hash: 'tx 5hQz…Wk3p', email: ['to you', `Order ${n}: funds delivered`], checks: true },
    { time: '14:23:30', text: 'User confirmed receipt. Payout pending from escrow.', email: ['to the trader', `Order ${n} completed`] },
    {
      time: '14:31:12',
      text: <>Payout sent to trader (tx <span className="whitespace-nowrap font-mono text-[13px]">0x41be…7c09</span>).</>,
      email: ['to the trader', `Order ${n} payout sent`],
    },
  ]
}

/**
 * A margin note beside an entry (desktop only), joined to the tape by a 24px hairline leader across the gutter.
 * It fades in, sliding 6px toward the tape, once its entry has been printed, and its leader draws (200ms).
 */
function MarginNote({ side, row, span = 1, on, children }: { side: 'left' | 'right'; row: number; span?: number; on: boolean; children: ReactNode }) {
  const left = side === 'left'
  return (
    <div
      className={cn(
        'relative hidden pt-[17px] lg:block',
        left ? 'pr-2 text-right lg:col-span-3 lg:col-start-1' : 'pl-2 lg:col-span-3 lg:col-start-10',
        ROW[row], SPAN[span],
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute top-[25px] h-px w-6 bg-rule-strong transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)]',
          left ? 'left-full origin-right' : 'right-full origin-left',
          on ? 'scale-x-100' : 'scale-x-0',
        )}
      />
      <div
        className={cn(
          'transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.2,0,0,1)]',
          on ? 'translate-x-0 opacity-100' : cn('opacity-0', left ? '-translate-x-1.5' : 'translate-x-1.5'),
        )}
      >
        {children}
      </div>
    </div>
  )
}

/** The email note's content: EMAIL and the recipient, then the subject. */
function EmailNote({ email: [to, subject] }: { email: [string, string] }) {
  return (
    <>
      <MonoLabel as="p">Email · {to}</MonoLabel>
      <p className="mt-1 text-sm leading-[1.45] text-pretty text-ink-2">{subject}</p>
    </>
  )
}

/** The on-chain checks beside a transfer: a compact ruled list. */
function ChecksNote() {
  return (
    <>
      <MonoLabel as="p">Checked on-chain</MonoLabel>
      <ul className="mt-1.5 border-b border-rule">
        {CHECKS.map((check) => (
          <li key={check} className="flex items-center gap-2 border-t border-rule py-0.5 text-[13px] leading-[1.3] text-ink-2">
            <Check className="size-3.5 shrink-0 text-ink-3" strokeWidth={1.5} aria-hidden />
            {check}
          </li>
        ))}
      </ul>
    </>
  )
}

/** § 7: the section. */
export default function Record() {
  const entries = useEntries()
  const ex = useExampleOrder()
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement | null>(null)

  // The tape feeds out with scroll: the share of it shown follows the scroll progress through it, never less
  // than its header. The tear travels with the cut (Paper draws it); the layout height never changes.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] })
  const floor = useMotionValue(0)
  const cut = useTransform(() => Math.max(scrollYProgress.get(), floor.get()))

  // Where each entry ends, as a share of the tape's height: an entry's notes appear once the cut passes it.
  const ends = useRef<number[]>([])
  const [printed, setPrinted] = useState(0)

  useLayoutEffect(() => {
    const root = ref.current
    const sheet = root?.querySelector<HTMLElement>('.desk-paper__sheet')
    if (!root || !sheet) return
    const measure = () => {
      const box = sheet.getBoundingClientRect()
      if (box.height === 0) return
      const share = (el: Element) => (el.getBoundingClientRect().bottom - box.top) / box.height
      ends.current = [...sheet.querySelectorAll('[data-entry]')].map(share)
      const header = sheet.querySelector('[data-tape-head]')
      floor.set(header ? share(header) : 0)
      setPrinted(countPrinted(ends.current, cut.get()))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [floor, cut])

  useMotionValueEvent(cut, 'change', (value) => {
    const next = countPrinted(ends.current, value)
    if (next !== printed) setPrinted(next)
  })

  // Under reduced motion the whole tape and every note are shown.
  const shown = (i: number) => !!reduced || i < printed

  return (
    <Section id="record" n={7} label="Record">
      <div className="grid grid-cols-12 gap-x-6">
        <SectionHeader
          className="col-span-12 lg:col-span-7"
          title="Every step leaves a line."
          lead="Each order keeps a timeline of what happened and when. Both transfers are recorded with their transaction hash, every step also sends an email, and the order page updates while you watch."
        />
      </div>

      <div ref={ref} className="mx-auto mt-14 max-w-[640px] md:mt-16 lg:grid lg:max-w-none lg:grid-cols-12 lg:gap-x-6">
        <Paper
          serrated
          pad="tape"
          cut={reduced ? undefined : cut}
          className="lg:col-span-6 lg:col-start-4 lg:row-span-12 lg:row-start-1 lg:grid lg:grid-rows-subgrid"
          sheetClassName="lg:row-span-12 lg:grid lg:grid-rows-subgrid"
        >
          <div data-tape-head>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <MonoLabel className="text-xs md:text-xs">{ex.ref} · Timeline</MonoLabel>
              <ExampleTag />
            </div>
            <Rule strong className="mt-4" />
          </div>

          {entries.map((entry, i) => (
            <PaperRow
              key={entry.time}
              data-entry={i}
              bar={!!entry.hash}
              plain={i === 0}
              className="grid min-h-[52px] grid-cols-[88px_minmax(0,1fr)] content-start items-baseline py-3.5"
            >
              <span className="font-mono text-[13px] leading-[1.45] tabular-nums text-paper-ink-2">{entry.time}</span>
              <div className="min-w-0">
                <p className="text-[15px] leading-[1.45] text-paper-ink">{entry.text}</p>
                {entry.hash && <p className="mt-0.5 font-mono text-[13px] leading-[1.45] text-paper-ink-2">{entry.hash}</p>}
                {/* Tablets and phones: the notes print inside the tape, under their entry. */}
                {entry.email && (
                  <p className="mt-2 font-mono text-xs leading-[1.45] text-paper-ink-2 lg:hidden">
                    <span aria-hidden>→ </span><span className="sr-only">Email </span>{entry.email[0]} · {entry.email[1]}
                  </p>
                )}
                {entry.checks && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 lg:hidden">
                    <MonoLabel className="mr-1">Checked on-chain</MonoLabel>
                    {/* The longest check is wider than a phone's message column: it may wrap inside its tag. */}
                    {CHECKS.map((check) => <Tag key={check} className="shrink whitespace-normal">{check}</Tag>)}
                  </div>
                )}
              </div>
            </PaperRow>
          ))}

          <div className="pt-2">
            <Perforation />
            <MonoLabel as="p" className="pt-3 text-center">End of record</MonoLabel>
          </div>
        </Paper>

        {entries.map((entry, i) => entry.email && (
          <MarginNote key={`email-${i}`} side="left" row={i + 2} span={entry.span} on={shown(i)}>
            <EmailNote email={entry.email} />
          </MarginNote>
        ))}
        {entries.map((entry, i) => entry.checks && (
          <MarginNote key={`checks-${i}`} side="right" row={i + 2} on={shown(i)}>
            <ChecksNote />
          </MarginNote>
        ))}
      </div>

      <div className="mx-auto max-w-[640px] lg:grid lg:max-w-none lg:grid-cols-12 lg:gap-x-6">
        <p className={cn(typo.caption, 'mt-5 lg:col-span-6 lg:col-start-4')}>
          Example timeline. Times and hashes are made up; the wording is the product’s own.
        </p>
      </div>
    </Section>
  )
}
