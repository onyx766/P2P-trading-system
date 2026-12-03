import { ArrowLeftRight } from 'lucide-react'
import { animate, useMotionValue, useReducedMotion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import {
  ChainMark, clock, Container, ExampleTag, Kicker, Ladder, MonoLabel, Paper, PaperFigures, PaperRow, PaperRows, pct, Perforation, plain, Plate, RailNote,
  Reveal, RollingNumber, Route, Rule, Section, SectionHeader, Tag, TermsStrip, Ticket, TicketPane, TicketRow, TicketStub, TickRuler, typo,
  usdt, UsdtMark, useExampleOrder, useTerms, Wipe,
  type LadderBid,
} from '@/components/desk'
import { Button } from '@/components/ui/button'
import { CHAINS } from '@/lib/chains'
import { cn } from '@/lib/utils'

// Development only: the specimen sheet of the desk kit. Every block of @/components/desk in every state, on the
// graphite page. Open it at /__preview?c=landing/_Kit . It is not part of the landing page.

/** A captioned specimen: a mono label with a rule, then the block. */
function Specimen({ name, note, children, className }: { name: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('mt-14 first:mt-0 [p+&]:mt-0', className)} data-specimen={name}>
      <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <MonoLabel className="text-ink-2">{name}</MonoLabel>
        {note && <span className={typo.caption}>{note}</span>}
      </div>
      {children}
    </div>
  )
}

/** The ladder with controls that add, improve, accept and reset bids, so the row motion can be seen. */
function LadderSpecimen() {
  const order = useExampleOrder()
  const [step, setStep] = useState(order.history.length)
  const [accepted, setAccepted] = useState<string | null>(null)
  const [ring, setRing] = useState(false)

  // Replay the example's history up to `step`: a later bid by the same trader replaces the earlier one.
  const bids: LadderBid[] = []
  let improved: string | null = null
  order.history.slice(0, step).forEach((bid) => {
    const at = bids.findIndex((b) => b.id === bid.id)
    improved = at >= 0 ? bid.id : null
    if (at >= 0) bids[at] = bid
    else bids.push(bid)
  })

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" data-kit="next" disabled={step >= order.history.length || accepted !== null} onClick={() => setStep(step + 1)}>
          Next bid ({step}/{order.history.length})
        </Button>
        <Button size="sm" variant="outline" data-kit="reset" onClick={() => { setStep(0); setAccepted(null); setRing(false) }}>Clear</Button>
        <Button size="sm" variant="outline" data-kit="ring" onClick={() => setRing(!ring)}>Ring on best</Button>
        <Button size="sm" variant="ghost" data-kit="unaccept" disabled={accepted === null} onClick={() => setAccepted(null)}>Undo accept</Button>
      </div>
      <Ticket id={order.ref} tags={<ExampleTag />} right={accepted ? <Tag variant="ledger">Accepted</Tag> : <Tag>Open</Tag>} ticks>
        <div className="grid lg:grid-cols-12">
          <TicketPane className="lg:col-span-5 lg:border-r lg:border-rule">
            <TicketRow label="Route">
              <Route from={order.from} to={order.to} />
              <Button variant="outline" size="icon-sm" aria-label="Flip direction"><ArrowLeftRight aria-hidden /></Button>
            </TicketRow>
            <TicketRow label="You send">{usdt(order.amount)} USDT · {CHAINS[order.from].standard}</TicketRow>
            <TicketRow label="Least you will accept">{usdt(order.minimum)} USDT · {CHAINS[order.to].standard}</TicketRow>
            <TicketRow label="Destination address on Solana">{order.destination}</TicketRow>
            <TicketRow label="Keep the order open for">60 min</TicketRow>
            <Perforation className="mt-1 lg:[--notch-r:0]" />
            <TicketStub items={[['Posting fee', '0.00'], ['Locked', '0.00']]} />
          </TicketPane>
          <TicketPane className="border-t border-rule lg:col-span-7 lg:border-t-0">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h3 className="font-sans text-base font-semibold text-ink">Bids <span className="ml-1 font-mono text-[13px] font-normal text-ink-3">{bids.length}</span></h3>
              <span className="text-[13px] text-ink-3">Best offer first</span>
            </div>
            <Ladder
              bids={bids}
              amount={order.amount}
              minimum={order.minimum}
              acceptedId={accepted}
              improvedId={improved}
              ringId={ring ? bids.toSorted((a, b) => b.delivers - a.delivers)[0]?.id : null}
              onAccept={(bid) => setAccepted(bid.id)}
              empty="No bids yet."
            />
          </TicketPane>
        </div>
      </Ticket>
      <p className={cn(typo.caption, 'mt-4')}>Example order with made-up bids. Real orders look the same.</p>
    </div>
  )
}

/** A figure that changes on demand, to show that only the digits that differ roll. */
function RollingSpecimen() {
  const values = [992, 990.5, 1000, 989, 1984, 1985]
  const [i, setI] = useState(0)
  const value = values[i % values.length]
  return (
    <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
      <div>
        <MonoLabel as="p">Ticket value, mono 17px</MonoLabel>
        <p className={cn(typo.value, 'mt-2')}><RollingNumber value={value} /> USDT</p>
      </div>
      <div>
        <MonoLabel as="p">Terms value, mono 28px</MonoLabel>
        <p className="mt-2 font-mono text-[28px] font-medium leading-none text-ink"><RollingNumber value={value} /></p>
      </div>
      <div>
        <MonoLabel as="p">Signed net</MonoLabel>
        <p className={cn(typo.value, 'mt-2', value - 995 < 0 ? 'text-negative' : 'text-ledger')}>
          <RollingNumber value={value - 995} format={(n) => usdt(n, { sign: true })} />
        </p>
      </div>
      <div>
        <MonoLabel as="p">Countdown</MonoLabel>
        <p className={cn(typo.value, 'mt-2')}><RollingNumber value={clock(59.68 - i * 0.35)} /></p>
      </div>
      <Button size="sm" variant="outline" data-kit="roll" onClick={() => setI(i + 1)}>Change the value</Button>
    </div>
  )
}

/** The settlement statement and the timeline tape in miniature: zebra rows, rules, perforation, serrated edge. */
function PaperSpecimen() {
  const order = useExampleOrder()
  const reduced = useReducedMotion()
  // The tape can be fed out: `cut` is the share of its height that is shown (the record section ties it to scroll).
  const cut = useMotionValue(1)
  const feed = (to: number) => { if (reduced) cut.set(to); else animate(cut, to, { duration: 0.9, ease: [0.16, 1, 0.3, 1] }) }
  return (
    <div className="grid grid-cols-12 items-start gap-x-6 gap-y-10">
      <Paper className="col-span-12 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="flex items-center gap-x-3">
            <MonoLabel className="text-xs">Settlement statement</MonoLabel>
            <ExampleTag />
          </span>
          <MonoLabel>{order.ref} · Ethereum → Solana</MonoLabel>
        </div>
        <Rule strong draw className="mt-4" />
        <PaperRows closed className="mt-2">
          {([
            ['Sends', usdt(order.amount), usdt(order.accepted), '—'],
            ['Receives', usdt(order.accepted), usdt(order.traderPaid), usdt(order.fee)],
          ] as const).map(([label, you, trader, platform], i) => (
            <PaperFigures
              key={label} bar={i === 1} plain={i === 0} label={label}
              figures={[you, trader, platform].map((amount, k) => <span key={k} className={typo.value}>{amount}</span>)}
            />
          ))}
          <PaperFigures
            label="Net"
            figures={[-order.userCost, order.traderKeeps, order.fee].map((net, k) => (
              <span key={k} className="inline-block">
                <span className={cn('block font-mono text-lg font-semibold leading-[1.4] tabular-nums md:text-xl', net < 0 ? 'text-negative' : 'text-ledger')}>{usdt(net, { sign: true })}</span>
                <Rule double className="mt-1" />
              </span>
            ))}
          />
        </PaperRows>
        <Perforation className="mt-6" />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className={cn(typo.data, 'text-paper-ink')}>{usdt(-order.userCost)} + {usdt(order.traderKeeps)} + {usdt(order.fee)} = 0.00</span>
          <Tag variant="ledger">Balanced</Tag>
        </div>
        <p className="mt-4 text-[12.5px] leading-[1.45] text-paper-ink-2">Illustrative figures. Tags, labels, rules and the perforation switch to the paper inks by themselves.</p>
      </Paper>

      <div className="col-span-12 lg:col-span-5">
      <Paper serrated pad="tape" cut={cut}>
        <div className="flex items-center gap-x-3">
          <MonoLabel className="text-xs">{order.ref} · Timeline</MonoLabel>
          <ExampleTag />
        </div>
        <Rule strong className="mt-4" />
        <PaperRows>
          {([
            ['14:02:11', 'Order created.', null],
            ['14:07:18', `Bid of ${plain(order.accepted)} accepted. Waiting for the user to lock funds.`, null],
            ['14:13:47', 'Funds locked in escrow. Trader must deliver now.', 'tx 0x9f3c…e21a'],
            ['14:21:05', 'Trader delivered. Waiting for user confirmation.', 'tx 5hQz…Wk3p'],
            ['14:23:30', 'User confirmed receipt. Payout pending from escrow.', null],
          ] as const).map(([time, message, hash], i) => (
            <PaperRow key={time} bar={hash !== null} plain={i === 0} className="grid min-h-[52px] grid-cols-[88px_minmax(0,1fr)] items-baseline py-3.5">
              <span className="font-mono text-[13px] tabular-nums text-paper-ink-2">{time}</span>
              <span className="text-[15px] leading-[1.45] text-paper-ink">
                {message}
                {hash && <span className="mt-0.5 block font-mono text-[13px] text-paper-ink-2">{hash}</span>}
              </span>
            </PaperRow>
          ))}
        </PaperRows>
        <Perforation />
        <MonoLabel as="p" className="pt-3 text-center">End of record</MonoLabel>
      </Paper>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" data-kit="cut" onClick={() => feed(0.45)}>Tear at 45%</Button>
          <Button size="sm" variant="outline" data-kit="uncut" onClick={() => feed(1)}>Feed out</Button>
        </div>
      </div>
    </div>
  )
}

export default function Kit() {
  const terms = useTerms()
  const order = useExampleOrder()
  const longest = Math.max(terms.orderMinutes, terms.lockMinutes, terms.deliveryMinutes)
  const [drawKey, setDrawKey] = useState(0)

  return (
    <main className="min-h-screen bg-background pb-24 text-ink">
      <Container className="py-10">
        <Kicker rule>Dev only · @/components/desk</Kicker>
        <h1 className={cn(typo.h2, 'mt-5')}>The Desk: kit specimen</h1>
        <p className={cn(typo.lead, 'mt-4 max-w-[42rem]')}>
          Every building block of the landing page, in every state. Figures come from the live settings ({plain(terms.feePercent)}% fee)
          and from the one example order, {order.ref.toLowerCase()}.
        </p>
      </Container>

      <Section id="kit-structure" n={1} label="Structure">
        <div className="grid grid-cols-12 gap-x-6">
          <SectionHeader
            className="col-span-12 lg:col-span-7"
            kicker="Steps 01–03"
            title="First, the price."
            lead="A trade starts as an open order. Three steps settle what it will cost you, and no money moves in any of them."
          />
        </div>

        <Specimen name="12-column grid" note="grid grid-cols-12 gap-x-6 inside a Section" className="mt-14">
          <div className="grid grid-cols-12 gap-x-6">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="border-x border-rule bg-surface-1 py-3 text-center font-mono text-[11px] text-ink-3">{i + 1}</div>
            ))}
          </div>
        </Specimen>

        <Specimen name="Rule" note="hairline · strong · dashed · double · vertical · draw (once, from the left)">
          <div key={drawKey} className="grid gap-y-6">
            <div className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-4">
              <MonoLabel>Hairline</MonoLabel><Rule />
              <MonoLabel className="mt-5">Strong</MonoLabel><Rule strong className="mt-5" />
              <MonoLabel className="mt-5">Dashed</MonoLabel><Rule dashed className="mt-5" />
              <MonoLabel className="mt-5">Double</MonoLabel><Rule double className="mt-5" />
              <MonoLabel className="mt-5">Draw</MonoLabel><Rule draw className="mt-5" />
              <MonoLabel className="mt-5">Draw +300</MonoLabel><Rule draw strong delay={300} className="mt-5" />
            </div>
            <div className="flex h-16 items-stretch gap-x-6">
              <MonoLabel className="w-[88px] self-center">Vertical</MonoLabel>
              <Rule vertical /><Rule vertical strong /><Rule vertical dashed /><Rule vertical double /><Rule vertical draw delay={300} />
              <Reveal delay={600} className="self-center"><p className={typo.small}>Reveal: this line rose 12px and faded in, 600ms after the rules began.</p></Reveal>
            </div>
          </div>
          <Button size="sm" variant="outline" className="mt-5" data-kit="redraw" onClick={() => setDrawKey(drawKey + 1)}>Draw again</Button>
        </Specimen>

        <Specimen name="Reveal and Wipe" note="content is in the page from the start; only its entrance is animated">
          <div key={drawKey} className="grid gap-6 md:grid-cols-3">
            {(['below', 'left', 'right'] as const).map((from, i) => (
              <Reveal key={from} from={from} delay={i * 60}>
                <Rule draw delay={i * 60} />
                <p className={cn(typo.body, 'pt-4')}><span className="font-mono text-[13px] text-ink-3">{String.fromCharCode(97 + i)}.</span> Rises from {from}, {i * 60}ms after its neighbour.</p>
              </Reveal>
            ))}
            <p className={cn(typo.value)}><Wipe delay={300}>{usdt(order.amount)} USDT · ERC-20</Wipe></p>
          </div>
        </Specimen>

        <Specimen name="Type scale" note="typo.h1 … typo.label">
          <div className="grid gap-y-5">
            <p className={typo.h1}>Set your minimum.</p>
            <p className={typo.statement}>Escrow here means a wallet the platform holds.</p>
            <p className={typo.h2}>Every wait has a deadline.</p>
            <p className={typo.h3}>You have USDT on one chain and want it on the other.</p>
            <p className={cn(typo.lead, 'max-w-[42rem]')}>Lead. Three clocks run during a trade. Here is who each one is waiting for, and what happens when it reaches zero.</p>
            <p className={cn(typo.body, 'max-w-[42rem]')}>Body. Approved traders are notified. A bid is a promise to deliver a set amount of USDT, anywhere from your minimum up to the full order amount.</p>
            <p className={typo.small}>Small. Traders know the fee when they bid, so their bids already allow for it.</p>
            <p className={typo.caption}>Caption. Example order with made-up bids. Real orders look the same.</p>
            <p className={typo.label}>Mono label · table head · FIG. 1</p>
            <p className={typo.data}>Mono data 15px · {usdt(990.5)} · 0x9f3c…e21a</p>
            <p className={typo.value}>Ticket value 17px · {usdt(order.amount)} USDT</p>
          </div>
        </Specimen>
      </Section>

      <Section id="kit-tags" n={2} label="Tags and marks">
        <Specimen name="Tag" note="solid border = a real state · dashed border = made-up data">
          <div className="flex flex-wrap items-center gap-3">
            <Tag>Open</Tag><Tag>Accepted</Tag><Tag>Locked</Tag><Tag>Not selected</Tag>
            <Tag variant="ledger">Best</Tag>
            <Tag variant="caution">Outbid</Tag>
            <Tag variant="negative">Disputed</Tag>
            <ExampleTag />
            <Tag variant="dashed">Demo</Tag>
            <Tag variant="dashed">Not handled here</Tag>
            <Tag filled>Locked in escrow · {usdt(order.amount)}</Tag>
            <Tag filled variant="ledger">Delivered to you · {usdt(order.accepted)}</Tag>
          </div>
        </Specimen>

        <Specimen name="Chain marks" note="flat, 10 to 20px, beside text only">
          <div className="flex flex-wrap items-center gap-x-10 gap-y-4 font-sans text-[15px] text-ink">
            {[10, 12, 16, 20].map((size) => (
              <span key={size} className="flex items-center gap-x-2">
                <ChainMark chain="ethereum" size={size} /><ChainMark chain="solana" size={size} /><UsdtMark size={size} />
                <span className="font-mono text-[11px] text-ink-3">{size}px</span>
              </span>
            ))}
            <span className={cn(typo.value, 'flex')}><Route from="ethereum" /></span>
            <span className={cn(typo.small, 'flex')}><Route from="solana" size={12} /></span>
            <span className="flex items-center gap-x-1.5"><MonoLabel className="flex items-center gap-x-1.5"><ChainMark chain="ethereum" size={10} />Ethereum · ERC-20</MonoLabel></span>
            <span className="flex items-center gap-x-1.5"><MonoLabel className="flex items-center gap-x-1.5"><ChainMark chain="solana" size={10} />Solana · SPL</MonoLabel></span>
          </div>
        </Specimen>
      </Section>

      <Section id="kit-ticket" n={3} label="Ticket">
        <Specimen name="Ticket + Ladder" note="header strip · ruled rows · perforation · stub · registration ticks · the bid ladder">
          <LadderSpecimen />
        </Specimen>

        <Specimen name="Small ticket and plate" note="a product fragment with a title · a figure plate with its caption strip">
          <div className="grid grid-cols-12 items-start gap-x-6 gap-y-10">
            <Ticket title="Your orders" tags={<ExampleTag />} className="col-span-12 lg:col-span-6">
              <TicketPane className="py-1 md:py-1">
                <TicketRow dense label="#42 · Ethereum → Solana">{usdt(order.amount)} <Tag>Open</Tag></TicketRow>
                <TicketRow dense label="#41 · Solana → Ethereum">400.00 <Tag variant="ledger">Lock funds 19:25</Tag></TicketRow>
                <TicketRow dense label="A long label that has to share its row with a long value" valueClassName="break-all">GkR9xW4mTq7xKXhZp3vNfB2sYdLc8eJuAaVoQ1gAsU</TicketRow>
              </TicketPane>
            </Ticket>
            <Plate caption={<>FIG. 2 · The two coins this desk handles, and one it does not</>} className="col-span-12 lg:col-span-6" bodyClassName="aspect-[3/2]">
              <div className="grid size-full place-items-center">
                <MonoLabel>Stage goes here</MonoLabel>
              </div>
              <Tag filled className="absolute left-[15%] top-4">Yours · {usdt(order.amount)}</Tag>
            </Plate>
          </div>
        </Specimen>
      </Section>

      <Section id="kit-paper" n={4} label="Paper">
        <Specimen name="Paper" note="sheet with green-bar rows, deep-green rules, the accounting double rule · serrated tape">
          <PaperSpecimen />
        </Specimen>
      </Section>

      <Section id="kit-ruler" n={5} label="Ruler and numbers">
        <Specimen name="TickRuler" note="one tick per five minutes; the length is the window's share of the longest window">
          <div className="grid gap-y-8">
            {([
              ['Order open · default', terms.orderMinutes],
              ['Lock window', terms.lockMinutes],
              ['Delivery window', terms.deliveryMinutes],
            ] as const).map(([label, minutes], i) => (
              <div key={label} className="grid grid-cols-12 items-end gap-x-6 gap-y-3">
                <p className="col-span-12 font-mono text-[56px] leading-[0.9] tracking-[-0.04em] text-ink md:col-span-3 md:text-[72px] xl:text-[88px]">
                  {clock(minutes).split(':').map((part, k) => <span key={k}>{k > 0 && <span className="text-ink-3">:</span>}{part}</span>)}
                </p>
                <div className="col-span-12 md:col-span-9">
                  <MonoLabel as="p" className="mb-3">{label}</MonoLabel>
                  <TickRuler units={minutes / 5} fraction={minutes / longest} labels="beside" endLabel="0:00" draw delay={i * 150} />
                </div>
              </div>
            ))}
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <MonoLabel as="p" className="mb-3">Scale: dashed baseline, labels below</MonoLabel>
                <TickRuler units={15} dashed startLabel={`Your minimum ${usdt(order.minimum)}`} endLabel={`Order amount ${usdt(order.amount)}`} />
              </div>
              <div>
                <MonoLabel as="p" className="mb-3">Ticks standing up</MonoLabel>
                <TickRuler units={24} ticks="up" major={4} />
              </div>
            </div>
          </div>
        </Specimen>

        <Specimen name="RollingNumber" note="only the digits that differ roll, 240ms; nothing counts up">
          <RollingSpecimen />
        </Specimen>

        <Specimen name="Formatting" note="usdt · pct · plain · clock">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 font-mono text-[13px] text-ink-2 md:grid-cols-4">
            {[
              ['usdt(1000)', usdt(1000)], ['usdt(-8)', usdt(-8)], ['usdt(3, {sign})', usdt(3, { sign: true })], ['pct(0.8)', pct(0.8)],
              ['plain(0.5)', plain(0.5)], ['clock(20)', clock(20)], ['clock(99)', clock(99)], ['clock(120)', clock(120)],
            ].map(([call, out]) => (
              <div key={call} className="border-t border-rule pt-2.5">
                <dt className="text-ink-3">{call}</dt>
                <dd className="mt-1 text-[15px] text-ink">{out}</dd>
              </div>
            ))}
          </dl>
        </Specimen>
      </Section>

      <Section id="kit-terms" n={6} label="Terms">
        <Specimen name="TermsStrip" note="live settings · four ruled cells (2 by 2 on phones) · values wiped in">
          <TermsStrip wipe key={drawKey} />
        </Specimen>
        <Specimen name="TermsStrip with railLabel" note="the label sits in the margin rail from 1280px" className="!mt-14">
          {null}
        </Specimen>
        <TermsStrip railLabel="Current terms" />
        <Specimen name="TermsStrip variant=line" note="the footer's one-line strip">
          <TermsStrip variant="line" />
        </Specimen>
        <Specimen name="RailNote" note="any row with a label in the rail">
          {null}
        </Specimen>
        <RailNote label="Fig. note">
          <p className={typo.small}>The label to the left sits in the rail at 1280px and above this line below that.</p>
        </RailNote>
      </Section>

      <Section id="kit-sunken" label="No number" sunken>
        <Specimen name="Section sunken, label only" note="a Ticket on bg-sunken cuts its notches in the sunken colour">
          <Ticket id="Order #41" right={<Tag variant="caution">Lock within 19:25</Tag>} className="max-w-md">
            <TicketPane>
              <TicketRow label="You send">400.00 USDT · SPL</TicketRow>
              <TicketRow label="Accepted bid">396.40 USDT · ERC-20</TicketRow>
              <Perforation />
              <TicketStub>Escrow address shown after you accept</TicketStub>
            </TicketPane>
          </Ticket>
        </Specimen>
      </Section>
    </main>
  )
}
