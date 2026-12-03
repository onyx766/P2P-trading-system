import { useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { clock, ExampleTag, Plate, plain, Rule, Section, SectionHeader, Tag, typo, usdt, useExampleOrder, useTerms } from '@/components/desk'
import { CHAINS } from '@/lib/chains'
import { cn } from '@/lib/utils'
import { SettlementStage, SettlementStill } from '@/three/stages'
import { FigureBox, STILL_PROGRESS, stepAt, tagsAt, useMediaQuery, type SettlementState } from './settlement-figure'

// § 2 Settlement: steps 04 to 06 as a scroll-driven figure. On wide, tall windows the figure plate is sticky
// while the three step blocks scroll past and the 3D scene follows the scroll position. On phones, tablets and
// short windows nothing is sticky: each step is followed by the still that shows its result.

/** Wide enough for two columns and tall enough for the 540px sticky plate under the desk bar. */
const WIDE = '(min-width: 1024px) and (min-height: 680px)'
const STATES: SettlementState[] = ['start', 'locked', 'delivered', 'paid']

interface Step {
  n: string
  title: string
  chip: string
  body: string
  note?: string
}

/** The three steps, with the clocks and the fee read from the live settings. */
function useSteps(): Step[] {
  const terms = useTerms()
  return [
    {
      n: '04',
      title: 'Lock',
      chip: `${clock(terms.lockMinutes)} to lock`,
      body: 'Send the full order amount to the platform’s escrow address on the chain you are sending from, then paste the transaction hash. The transfer is checked on-chain before the order is marked Locked. If you do not lock in time, the order is cancelled and nothing was taken.',
      note: 'If you are sending from Ethereum, you can pay the escrow transfer from a browser wallet on the order page.',
    },
    {
      n: '05',
      title: 'Deliver',
      chip: `${clock(terms.deliveryMinutes)} to deliver`,
      body: 'The winning trader sends the amount they bid to your address on the other chain and submits their transaction hash, which is checked the same way. If they miss the deadline, the order is escalated to an admin automatically.',
    },
    {
      n: '06',
      title: 'Confirm',
      chip: 'Waiting for you',
      body: `Check your wallet and confirm receipt. The escrowed funds are then paid out to the trader, less the ${plain(terms.feePercent)}% platform fee. You keep exactly the bid you accepted.`,
    },
  ]
}

/** The FIG. 1 caption strip, built from the example order. It breaks only between its parts. */
function FigureCaption() {
  const ex = useExampleOrder()
  const parts: ReactNode[] = [
    'FIG. 1',
    <ExampleTag key="example" className="align-[1px]" />,
    ex.ref,
    `${usdt(ex.amount)} USDT`,
    `${CHAINS[ex.from].label} → ${CHAINS[ex.to].label}`,
    `Accepted bid ${usdt(ex.accepted)}`,
  ]
  return (
    <span>
      {parts.map((part, i) => (
        <Fragment key={i}>
          <span className="whitespace-nowrap">{part}{i < parts.length - 1 && ' ·'}</span>
          {i < parts.length - 1 && ' '}
        </Fragment>
      ))}
    </span>
  )
}

/** The visually hidden text alternative for the figure. */
function FigureText() {
  const ex = useExampleOrder()
  return (
    <p className="sr-only">
      Diagram. Your {plain(ex.amount)} USDT on {CHAINS[ex.from].label} moves into the platform’s escrow wallet. The
      trader’s {plain(ex.accepted)} USDT on {CHAINS[ex.to].label} moves to you. After you confirm, {plain(ex.traderPaid)} USDT
      is paid from escrow to the trader and {plain(ex.fee)} USDT is kept as the fee.
    </p>
  )
}

/** A step's words: number and clock chip, title, body and note. */
function StepText({ step, active, className }: { step: Step; active?: boolean; className?: string }) {
  return (
    <div className={className}>
      <Rule draw duration={600} className="mb-5" />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={cn('font-mono text-[13px] font-medium leading-[1.3] tabular-nums transition-colors duration-200 motion-reduce:transition-none', active ? 'text-ledger' : 'text-ink-3')}>{step.n}</span>
        <Tag className="tabular-nums">{step.chip}</Tag>
      </div>
      <h3 className={cn(typo.h3, 'mt-3')}>{step.title}</h3>
      <p className={cn(typo.body, 'mt-3 max-w-[40rem]')}>{step.body}</p>
      {step.note && <p className="mt-4 max-w-[40rem] font-sans text-sm leading-[1.5] text-ink-3">{step.note}</p>}
    </div>
  )
}

/** The sentence under step 06 that points to § 5. */
function ClosingLine({ className }: { className?: string }) {
  return (
    <div className={className}>
      <Rule draw />
      <p className={cn(typo.body, 'pt-5')}>
        While funds are locked, either side can open a dispute.{' '}
        <a href="#escrow" className="whitespace-nowrap font-medium text-ink underline decoration-rule-strong underline-offset-4 transition-colors hover:text-ledger hover:decoration-ledger">
          What escrow means here →
        </a>
      </p>
    </div>
  )
}

/** Wide, tall windows: the sticky plate on the left, the step blocks scrolling past on the right. */
function WideSettlement({ steps, reduced }: { steps: Step[]; reduced: boolean }) {
  const column = useRef<HTMLDivElement>(null)
  const blocks = useRef<(HTMLDivElement | null)[]>([])
  const { scrollYProgress: progress } = useScroll({ target: column, offset: ['start start', 'end end'] })
  const { scrollY } = useScroll()

  // Live: the tags and the active step follow the scroll progress with the 3D scene's thresholds. Kept as one
  // small key so React re-renders only when a threshold is crossed, not on every scrolled pixel.
  const [p, setP] = useState(() => progress.get())
  const bucket = (v: number) => `${stepAt(v)}${Object.values(tagsAt(v)).map(Number).join('')}`
  useMotionValueEvent(progress, 'change', (v) => {
    if (!reduced && bucket(v) !== bucket(p)) setP(v)
  })

  // Reduced motion: the still swaps (instantly) as each step block's top crosses the middle of the viewport.
  const [crossed, setCrossed] = useState(0)
  const measure = useCallback(() => {
    const middle = window.innerHeight / 2
    setCrossed(blocks.current.filter((el) => el && el.getBoundingClientRect().top < middle).length)
  }, [])
  useMotionValueEvent(scrollY, 'change', () => { if (reduced) measure() })
  useEffect(() => {
    if (!reduced) return
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [reduced, measure])

  const state = STATES[crossed]
  const active = reduced ? Math.max(0, crossed - 1) : stepAt(p)

  return (
    <div className="mt-14 grid grid-cols-12 gap-x-6">
      <div className="sticky top-20 col-span-8 self-start">
        <Plate caption={<FigureCaption />}>
          <FigureBox tags={reduced ? tagsAt(STILL_PROGRESS[state]) : tagsAt(p)} animate={!reduced}>
            {reduced ? <SettlementStill state={state} className="absolute inset-0" /> : <SettlementStage progress={progress} className="absolute inset-0" />}
          </FigureBox>
          <FigureText />
        </Plate>
      </div>
      <div className="col-span-4">
        <div ref={column}>
          {steps.map((step, i) => (
            <div
              key={step.n}
              ref={(el) => { blocks.current[i] = el }}
              className={cn('flex flex-col justify-center', i < 2 ? 'h-[84svh]' : 'h-[70svh]')}
            >
              <StepText
                step={step}
                active={active === i}
                className={cn('transition-opacity duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none', active === i ? 'opacity-100' : 'opacity-45')}
              />
            </div>
          ))}
        </div>
        <ClosingLine className="mt-4" />
      </div>
    </div>
  )
}

/**
 * Phones, tablets and short windows: nothing sticky. Still A with its caption, then each step followed by the still
 * of its result. From 1024px (a short, wide window) the still sits on the left and the words on the right.
 */
function StackedSettlement({ steps }: { steps: Step[] }) {
  const row = 'mt-14 grid grid-cols-12 gap-x-6 gap-y-6 md:mt-16 lg:items-center'
  const figure = 'col-span-12 lg:col-span-8 lg:col-start-1 lg:row-start-1'
  const words = 'col-span-12 lg:col-span-4 lg:col-start-9 lg:row-start-1'
  return (
    <>
      <div className={cn(row, 'lg:items-end')}>
        <div className={figure}>
          <Plate caption={<FigureCaption />}>
            <FigureBox tags={tagsAt(STILL_PROGRESS.start)}>
              <SettlementStill state="start" className="absolute inset-0" />
            </FigureBox>
            <FigureText />
          </Plate>
          <p className={cn(typo.caption, 'mt-3 lg:hidden')}>Before: your USDT is in your wallet, and the trader’s is in theirs.</p>
        </div>
        <p className={cn(typo.caption, words, 'max-lg:hidden pb-12')}>Before: your USDT is in your wallet, and the trader’s is in theirs.</p>
      </div>
      {steps.map((step, i) => (
        <div key={step.n} className={row}>
          <StepText step={step} className={words} />
          <div className={figure}>
            <Plate ticks={false}>
              <FigureBox tags={tagsAt(STILL_PROGRESS[STATES[i + 1]])}>
                <SettlementStill state={STATES[i + 1]} className="absolute inset-0" />
              </FigureBox>
            </Plate>
          </div>
        </div>
      ))}
      <div className="mt-14 grid grid-cols-12 gap-x-6 md:mt-16">
        <ClosingLine className="col-span-12 lg:col-span-4 lg:col-start-9" />
      </div>
    </>
  )
}

/** § 2 Settlement (section id "settlement"). */
export default function Settlement() {
  const steps = useSteps()
  const wide = useMediaQuery(WIDE)
  const reduced = useReducedMotion() ?? false
  return (
    <Section id="settlement" n={2} label="SETTLEMENT" aria-labelledby="settlement-title">
      <div className="grid grid-cols-12 gap-x-6">
        <SectionHeader
          id="settlement-title"
          className="col-span-12 lg:col-span-7"
          kicker="STEPS 04–06"
          title="Then, the money."
          lead="Two transfers on two chains. Yours waits in the platform’s escrow wallet until theirs has arrived."
        />
      </div>
      {wide ? <WideSettlement steps={steps} reduced={reduced} /> : <StackedSettlement steps={steps} />}
    </Section>
  )
}
