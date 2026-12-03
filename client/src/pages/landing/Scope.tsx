import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { MonoLabel, Plate, Reveal, Rule, Section, SectionHeader, Tag, plain, typo, useEnter, useTerms } from '@/components/desk'
import { Button } from '@/components/ui/button'
import { fmt } from '@/lib/format'
import { cn } from '@/lib/utils'
import { SpecimenStage, useLive3D } from '@/three/stages'

// § 8 Scope: the specimen plate (FIG. 2) beside the spec sheet. The plate shows the two coins the desk handles,
// heads is the asset and tails is the chain, plus the Bitcoin coin it does not handle (amendment 2). The section
// owns which face each handled coin shows, so the Flip coin buttons work with or without live 3D.
//
// The labels sit on the canvas box at the shared screen positions of the spec (00-READ-FIRST.md, "FIG. 2
// specimen"): Ethereum coin centred at 27% from the left, Solana at 55%, Bitcoin at about 82%, all above the bottom
// 24% of the box, which is kept clear of models for the designations and buttons.

type Coin = 'ethereum' | 'solana'
type Flipped = Record<Coin, boolean>

/** Canvas aspect ratio of FIG. 2 (the 3D team composes the scene for it). */
const CANVAS = '570 / 404'
/** Horizontal centre of each coin in the canvas box, in percent. */
const AT = { ethereum: 27, solana: 55, bitcoin: 82 } as const

/** A label column centred on a point of the canvas box (its `left` comes from AT). */
const PIN = 'absolute top-0 flex -translate-x-1/2 flex-col items-center text-center'

const HANDLED: { coin: Coin; name: string; line1: string; line2: string }[] = [
  { coin: 'ethereum', name: 'Ethereum', line1: 'USDT · ETHEREUM', line2: 'ERC-20' },
  { coin: 'solana', name: 'Solana', line1: 'USDT · SOLANA', line2: 'SPL' },
]

/** A two-line mono caps designation. Read aloud it is one line, with the dot the visual line break replaces. */
function Designation({ line1, line2, className }: { line1: string; line2: ReactNode; className?: string }) {
  return (
    <p className={cn(typo.label, 'text-ink-2', className)}>
      <span className="block">{line1}<span className="sr-only"> ·</span></span>
      <span className="mt-0.5 block">{line2}</span>
    </p>
  )
}

/** The Flip coin button of one handled coin: pressed while the coin shows its tails (the chain). */
function FlipButton({ name, tails, onFlip }: { name: string; tails: boolean; onFlip: () => void }) {
  return (
    <Button
      variant="outline"
      size="xs"
      aria-pressed={tails}
      aria-label={`Flip coin. Showing ${tails ? 'tails' : 'heads'}: ${name}`}
      onClick={onFlip}
      className="mt-2 px-3.5"
    >
      Flip coin
    </Button>
  )
}

/** The Bitcoin designation: the coin the desk does not handle, so it gets a dashed tag and no button. */
function BitcoinDesignation({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={className} style={style}>
      <p className={cn(typo.label, 'text-ink-2')}>BITCOIN</p>
      <Tag variant="dashed" className="mt-2">NOT HANDLED HERE</Tag>
    </div>
  )
}

/** FIG. 2: the specimen plate with its designations, Flip coin buttons and drag hint. */
function SpecimenPlate() {
  const reduced = useReducedMotion()
  const live = useLive3D()
  // Under reduced motion nothing flips by itself, so the plate opens on tails (the chain marks).
  const [flipped, setFlipped] = useState<Flipped>(() => (reduced ? { ethereum: true, solana: true } : { ethereum: false, solana: false }))
  const touched = useRef(false) // once the visitor has flipped or dragged a coin, the entry sequence stays out of it
  const { ref, entered } = useEnter<HTMLDivElement>({ amount: 0.4 })

  // reduced can settle after the first render; the opening state follows it until the visitor takes over.
  useEffect(() => {
    if (reduced && !touched.current) setFlipped({ ethereum: true, solana: true })
  }, [reduced])

  // On first entry the two coins turn over one after the other to show their reverses.
  useEffect(() => {
    if (!entered || reduced || touched.current) return
    const turn = (coin: Coin) => () => { if (!touched.current) setFlipped((f) => ({ ...f, [coin]: true })) }
    const timers = [window.setTimeout(turn('ethereum'), 200), window.setTimeout(turn('solana'), 500)]
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [entered, reduced])

  const flip = (coin: Coin) => {
    touched.current = true
    setFlipped((f) => ({ ...f, [coin]: !f[coin] }))
  }
  const onFlippedChange = (next: Flipped) => {
    touched.current = true
    setFlipped(next)
  }

  return (
    <div ref={ref}>
      <Plate caption="FIG. 2 · THE TWO COINS THIS DESK HANDLES, AND ONE IT DOES NOT">
        {/* Phones see the canvas without its empty bottom band: their designations sit under it instead. */}
        <div className="relative aspect-[570/323] overflow-hidden md:aspect-[570/404]">
          <div className="absolute inset-x-0 top-0" style={{ aspectRatio: CANVAS }}>
            <SpecimenStage flipped={flipped} onFlippedChange={onFlippedChange} className="absolute inset-0" />

            {/* Dragging only works on the live canvas; over a still the hint would not be true. */}
            {live && <MonoLabel as="p" className="pointer-events-none absolute top-4 right-4 md:top-5 md:right-5">DRAG A COIN TO TURN IT</MonoLabel>}

            {/* From tablet the designations sit in the bottom 24% of the canvas box, centred under each coin. The band
                is as tall as a designation with its button and keeps 4% clear of the bottom edge at every width. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-[4%] hidden h-[72px] md:block">
              {HANDLED.map(({ coin, name, line1, line2 }) => (
                <div key={coin} className={cn(PIN, 'pointer-events-auto')} style={{ left: `${AT[coin]}%` }}>
                  <Designation line1={line1} line2={line2} className="whitespace-nowrap" />
                  <FlipButton name={name} tails={flipped[coin]} onFlip={() => flip(coin)} />
                </div>
              ))}
              <BitcoinDesignation className={PIN} style={{ left: `${AT.bitcoin}%` }} />
            </div>
          </div>
        </div>

        {/* Phones: the designations under the canvas, the two handled coins in two columns, Bitcoin beneath. */}
        <div className="px-4 pt-2 pb-5 md:hidden">
          <div className="grid grid-cols-2 gap-x-5">
            {HANDLED.map(({ coin, name, line1, line2 }) => (
              <div key={coin} className="flex flex-col items-start">
                <Designation line1={line1} line2={line2} />
                <FlipButton name={name} tails={flipped[coin]} onFlip={() => flip(coin)} />
              </div>
            ))}
          </div>
          <Rule className="mt-5" />
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className={cn(typo.label, 'text-ink-2')}>BITCOIN</p>
            <Tag variant="dashed">NOT HANDLED HERE</Tag>
          </div>
        </div>
      </Plate>
    </div>
  )
}

/** One row of the spec sheet. Its rule draws, then its words fade in. */
function SpecRow({ label, children, index, play, last }: { label: string; children: ReactNode; index: number; play: boolean; last?: boolean }) {
  const delay = index * 50
  return (
    <div className="relative py-[18px]">
      <Rule draw play={play} delay={delay} duration={600} className="absolute inset-x-0 top-0" />
      <Reveal
        play={play}
        from="none"
        duration={320}
        delay={delay + 240}
        className={cn(
          'md:grid md:grid-cols-[132px_minmax(0,1fr)] md:gap-x-6',
          // The 2px rule and its 16px gap come out of the label column, so the values stay in line.
          last && 'border-l-2 border-rule-strong pl-4 md:grid-cols-[114px_minmax(0,1fr)]',
        )}
      >
        <MonoLabel as="dt" className="block pt-[3px] md:text-[11.5px]">{label}</MonoLabel>
        <dd className={cn('mt-1.5 font-sans text-base leading-[1.55] md:mt-0', last ? 'text-ink-2' : 'text-ink')}>{children}</dd>
      </Reveal>
    </div>
  )
}

/** The spec sheet: a ruled definition list with no panel. */
function SpecSheet() {
  const terms = useTerms()
  const { ref, entered } = useEnter<HTMLDListElement>({ amount: 0.2 })
  const rows: [string, string][] = [
    ['Asset', 'USDT only'],
    ['Chains', 'Ethereum (ERC-20) and Solana (SPL)'],
    // No-break spaces keep each direction on one line.
    ['Directions', 'Ethereum\u00a0→\u00a0Solana, and Solana\u00a0→\u00a0Ethereum'],
    ['Order size', `${fmt(terms.minOrder)} to ${fmt(terms.maxOrder)} USDT per order`],
    // 5 minutes and 24 hours are the server's fixed bounds (src/routes/orders.js); the default is a live setting.
    ['Time open', `5 minutes to 24 hours; ${plain(terms.orderMinutes)} minutes by default`],
    ['Fee', `${plain(terms.feePercent)}% of the order amount, from the trader’s payout`],
    ['Wallets', 'Optional. A browser wallet can fill in your address (MetaMask and others on Ethereum, Phantom and others on Solana), and an Ethereum wallet can pay the escrow transfer. You can also paste everything by hand.'],
    ['Not supported', 'Any other token, including Bitcoin and the native ETH and SOL coins. Any other chain.'],
  ]
  return (
    <div>
      <MonoLabel as="h3" className="block pb-4">SCOPE</MonoLabel>
      <dl ref={ref}>
        {rows.map(([label, value], i) => (
          <SpecRow key={label} label={label} index={i} play={entered} last={i === rows.length - 1}>{value}</SpecRow>
        ))}
      </dl>
    </div>
  )
}

/** § 8: the section. */
export default function Scope() {
  return (
    <Section id="scope" n={8} label="Scope">
      <div className="grid grid-cols-12 gap-x-6">
        <SectionHeader
          className="col-span-12 lg:col-span-7"
          title="Heads, the asset. Tails, the chain."
          // A no-break space keeps the last words together, so the lead never ends on a lone "on."
          lead={'P2P Swap does one job: it moves USDT between Ethereum and Solana. Both coins here are USDT; turn one over and the reverse tells you which chain it is\u00a0on.'}
        />
        <div className="col-span-12 mt-12 md:mt-14 lg:col-span-6 lg:mt-16">
          <SpecimenPlate />
        </div>
        <div className="col-span-12 mt-14 lg:col-span-6 lg:mt-16">
          <SpecSheet />
        </div>
      </div>
    </Section>
  )
}
