import type { CSSProperties } from 'react'
import { clock, MonoLabel, Reveal, Rule, Section, SectionHeader, TickRuler, typo, useEnter, useTerms } from '@/components/desk'
import { cn } from '@/lib/utils'

// § 3 Deadlines: the timetable. Three windows read from the live settings, each with who it is waiting for and what
// happens at zero. The times are settings, not running clocks, so they never count.

interface Row {
  minutes: number
  label: string
  waiting: string
  outcome: string
}

/** A time such as 20:00 in mono, with its colons in ink-3. It shrinks to fit its cell when the setting is long (1:00:00). */
function Time({ minutes }: { minutes: number }) {
  const text = clock(minutes)
  const parts = text.split(':')
  // A Plex Mono figure is 0.6em wide; the -0.04em tracking makes each cell 0.56em.
  const style = { fontSize: `min(var(--clock-size), calc(100cqi / ${(text.length * 0.56).toFixed(2)}))` } as CSSProperties
  return (
    <p
      className="font-mono font-normal leading-[0.9] tracking-[-0.04em] tabular-nums text-ink [--clock-size:56px] md:[--clock-size:72px] xl:[--clock-size:88px]"
      style={style}
    >
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <span className="text-ink-3">:</span>}
          {part}
        </span>
      ))}
    </p>
  )
}

/** One deadline: the time, the window drawn to scale with its waiting-for sentence, and what happens at zero. */
function TimetableRow({ row, index, longest }: { row: Row; index: number; longest: number }) {
  // Each row starts its entrance when it scrolls into view; rows that enter together follow each other 150ms apart.
  const { ref, entered } = useEnter<HTMLDivElement>({ amount: 0.35 })
  const delay = index * 150
  return (
    <div ref={ref}>
      <Rule draw duration={600} delay={delay} play={entered} />
      <div className="grid grid-cols-12 gap-x-6 py-8">
        {/* Phones read: label, time, bar, waiting for, at zero. From tablet the time takes the left column. */}
        <Reveal from="none" duration={320} delay={delay} play={entered} className="col-span-12 md:col-span-8 md:col-start-5 md:row-start-1 lg:col-span-5 lg:col-start-4">
          <MonoLabel as="h3" className="block">{row.label}</MonoLabel>
        </Reveal>
        <Reveal
          from="none"
          duration={320}
          delay={delay}
          play={entered}
          className="@container col-span-12 mt-3 min-w-0 md:col-span-4 md:col-start-1 md:row-span-2 md:row-start-1 md:mt-0 lg:col-span-3"
        >
          <Time minutes={row.minutes} />
        </Reveal>
        <div className="col-span-12 mt-5 md:col-span-8 md:col-start-5 md:row-start-2 md:mt-4 lg:col-span-5 lg:col-start-4">
          <TickRuler
            units={row.minutes / 5}
            fraction={row.minutes / longest}
            labels="beside"
            endLabel="0:00"
            draw
            delay={delay}
            play={entered}
          />
          <Reveal from="none" duration={320} delay={delay} play={entered}>
            <p className="mt-3 max-w-[34rem] font-sans text-[15px] leading-[1.55] text-ink-2">
              <span className="text-ink">Waiting for:</span> {row.waiting}
            </p>
          </Reveal>
        </div>
        <Reveal
          from="none"
          duration={320}
          delay={delay}
          play={entered}
          className="col-span-12 mt-6 md:col-span-8 md:col-start-5 md:row-start-3 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:mt-0"
        >
          <MonoLabel as="p" className="block">At zero</MonoLabel>
          <p className="mt-2 max-w-[30rem] font-sans text-[17px] leading-[1.5] text-ink">{row.outcome}</p>
        </Reveal>
      </div>
    </div>
  )
}

const NOTES = [
  ['a', 'You can cancel an order yourself at any point before you lock funds.'],
  ['b', 'Confirming receipt has no clock. If a delivery goes unconfirmed, the trader can open a dispute.'],
  ['c', 'These windows are platform settings. The figures shown are the ones in force now.'],
] as const

/** § 3 Deadlines (section id "clocks"). */
export default function Clocks() {
  const terms = useTerms()
  const rows: Row[] = [
    {
      minutes: terms.orderMinutes,
      label: 'Order open · default',
      waiting: 'you, to accept a bid. You choose the length when you post, from 5 minutes to 24 hours.',
      outcome: 'The order expires. Nothing was taken.',
    },
    {
      minutes: terms.lockMinutes,
      label: 'Lock window',
      waiting: 'you, to send your USDT to escrow.',
      outcome: 'The order is cancelled. Nothing was taken.',
    },
    {
      minutes: terms.deliveryMinutes,
      label: 'Delivery window',
      waiting: 'the trader, to deliver to your address.',
      outcome: 'The order is escalated to an admin automatically. The admin reviews it and refunds you if needed.',
    },
  ]
  // The longest window fills the bar's full width; the others are drawn to the same scale.
  const longest = Math.max(1, ...rows.map((row) => row.minutes))

  return (
    <Section id="clocks" n={3} label="DEADLINES" aria-labelledby="clocks-title">
      <div className="grid grid-cols-12 gap-x-6">
        <SectionHeader
          id="clocks-title"
          className="col-span-12 lg:col-span-7"
          title="Every wait has a deadline."
          lead="Three clocks run during a trade. Here is who each one is waiting for, and what happens when it reaches zero."
        />
      </div>
      <div className="mt-12 lg:mt-14">
        {rows.map((row, i) => (
          <TimetableRow key={row.label} row={row} index={i} longest={longest} />
        ))}
        <Rule draw duration={600} delay={450} />
      </div>
      <ul className="mt-8 grid grid-cols-1 gap-y-4 md:mt-10 md:grid-cols-3 md:gap-x-6">
        {NOTES.map(([index, text]) => (
          <li key={index} className={cn(typo.small, 'flex gap-x-3')}>
            <span className="font-mono text-[13px] leading-[21px] text-ink-3">{index}</span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </Section>
  )
}
