import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ExampleTag, MonoLabel, Reveal, RollingNumber, Route, Rule, Section, SectionHeader, Tag, Ticket, plain, typo, usdt,
  useEnter, useExampleOrder, useTerms,
} from '@/components/desk'
import { OrderStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { figureClass, Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CHAINS } from '@/lib/chains'
import { fmt } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSidesRows, type TraderRow } from './sides-demo'

// § 6 Two sides of the desk: the user's seat and the trader's seat as two facing ledger pages, each with four
// ruled statements and a fragment of its own screen in the app (real tables, the app's own status badges).
// From 1024px the pages face each other across a gutter rule; on tablets they stack; on phones a two-option
// segmented control shows one page at a time and the tables become the app's stacked phone rows.

type Layout = 'ledger' | 'stack' | 'phone'

/** Whether a media query matches, kept up to date. Phones get the segmented control instead of two pages. */
function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** The subgrid row of each part of a page on the facing layout (written out so Tailwind sees every class). */
const ROW = ['', 'lg:row-start-1', 'lg:row-start-2', 'lg:row-start-3']

// Cells of the fragment tables: tighter than the app's (a page is half the width of a dashboard), same type.
// Column heads may break onto two lines ("MIN / ACCEPTED") when the page is narrow.
const th = 'h-11 whitespace-normal px-1.5 leading-[1.25] first:pl-4 last:pr-4 xl:px-2 xl:first:pl-4 xl:last:pr-4'
const td = 'px-1.5 first:pl-4 last:pr-4 xl:px-2 xl:first:pl-4 xl:last:pr-4'
const figure = cn(figureClass, td)

/** The ruled list of four statements, indexed a to d. */
function Statements({ items }: { items: string[] }) {
  return (
    <ol className="mt-8 border-b border-rule lg:mt-9">
      {items.map((item, i) => (
        <li key={i} className="grid grid-cols-[28px_minmax(0,1fr)] items-baseline border-t border-rule py-5">
          <span aria-hidden className="font-mono text-[13px] leading-[1.3] text-ink-3">{'abcd'[i]}</span>
          <p className="font-sans text-base leading-[1.55] text-ink-2">{item}</p>
        </li>
      ))}
    </ol>
  )
}

/** The fragment of the user's dashboard: "Your orders". */
function UserFragment({ layout }: { layout: Layout }) {
  const { user } = useSidesRows()
  const step = (r: (typeof user)[number]) => (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 text-sm font-medium text-ink">
      <span className="max-lg:whitespace-nowrap xl:whitespace-nowrap">{r.step}</span>
      {r.clock && <span className="num text-[13.5px] font-normal text-ink-2">{r.clock}</span>}
    </span>
  )
  return (
    <Ticket title="Your orders" tags={<ExampleTag />} headerClassName="md:px-4">
      {layout === 'phone' ? (
        <ul>
          {user.map((r) => (
            <li key={r.id} className="border-t border-rule px-4 py-4 first:border-t-0">
              <div className="flex items-center justify-between gap-3">
                <span className="num text-[15px] font-medium text-ink">#{r.id}</span>
                <OrderStatusBadge status={r.status} />
              </div>
              <Route from={r.from} to={r.to} size={14} className="mt-2 text-sm text-ink-2" />
              <Cells
                cells={[
                  ['Amount', <span key="a" className="num text-sm text-ink">{fmt(r.amount)}</span>],
                  ['Best bid', <span key="b" className="num text-sm text-ink-2">{fmt(r.best)}</span>],
                  ['Next step', step(r)],
                ]}
              />
            </li>
          ))}
        </ul>
      ) : (
        <Table aria-label="Your orders, example">
          <THead>
            <Tr>
              <Th className={th}>Order</Th><Th className={th}>Route</Th><Th className={cn(th, 'text-right')}>Amount</Th>
              <Th className={cn(th, 'text-right')}>Best bid</Th><Th className={th}>Status</Th><Th className={th}>Next step</Th>
            </Tr>
          </THead>
          <TBody>
            {user.map((r) => (
              <Tr key={r.id}>
                <Td className={cn(td, 'num font-medium text-ink')}>#{r.id}</Td>
                <Td className={td}><Route from={r.from} to={r.to} size={14} names={layout === 'stack'} className="gap-x-1.5 text-ink-2" /></Td>
                <Td className={cn(figure, 'text-ink')}>{fmt(r.amount)}</Td>
                <Td className={cn(figure, 'text-ink-2')}>{fmt(r.best)}</Td>
                <Td className={td}><OrderStatusBadge status={r.status} /></Td>
                <Td className={td}>{step(r)}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      )}
    </Ticket>
  )
}

/** Three label/value cells on one ruled row: the amounts of a stacked phone row. */
function Cells({ cells }: { cells: [string, ReactNode][] }) {
  return (
    <dl className="mt-3 grid grid-cols-3 border-t border-rule">
      {cells.map(([label, value], i) => (
        <div key={label} className={cn('min-w-0 pt-3', i > 0 && 'border-l border-rule pl-3', i < 2 && 'pr-3')}>
          <MonoLabel as="dt">{label}</MonoLabel>
          <dd className="mt-1">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** "Your bid" on a trader row: green while it leads, amber with OUTBID once someone has offered more. */
function YourBid({ row, outbid, mode }: { row: TraderRow; outbid: boolean; mode: 'cell' | 'wide-cell' | 'stacked' }) {
  const behind = row.demo ? outbid : row.yours < row.best
  const fade = cn('transition-opacity duration-200 ease-[cubic-bezier(0.2,0,0,1)]', behind ? 'opacity-100' : 'opacity-0')
  const figure = (
    <span className={cn('num font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)]', mode === 'stacked' ? 'text-sm' : 'text-[13.5px]', 'leading-4', behind ? 'text-caution' : 'text-ledger')}>
      {fmt(row.yours)}
    </span>
  )
  const tag = (className?: string) => (
    <Tag variant="caution" aria-hidden={!behind} className={cn(fade, className)}>Outbid</Tag>
  )
  if (mode === 'cell') {
    // A narrow page: the tag sits under the figure (only while it is shown, so the figure stays centred in its
    // row until then), from 1400px beside it. Its width is kept from the start, so the columns never shift.
    return (
      <span className="flex flex-col items-end min-[1400px]:flex-row min-[1400px]:items-center min-[1400px]:gap-2">
        {figure}
        {row.demo && (
          <span className={cn('flex overflow-hidden min-[1400px]:h-auto', behind ? 'mt-[3px] h-4 min-[1400px]:mt-0' : 'h-0')}>
            {tag('py-0 leading-[13px]')}
          </span>
        )}
      </span>
    )
  }
  // Beside the figure, its room kept from the start so nothing shifts when it appears.
  return (
    <span className={cn('inline-flex items-center gap-2', mode === 'stacked' ? 'flex-wrap' : 'justify-end')}>
      {figure}
      {row.demo && tag()}
    </span>
  )
}

/** The fragment of the trader desk: open orders with the best bid and yours. Plays the outbid demo once. */
function TraderFragment({ layout }: { layout: Layout }) {
  const { trader } = useSidesRows()
  const reduced = useReducedMotion()
  const { ref, entered } = useEnter<HTMLDivElement>({ amount: 0.6 })
  const [played, setPlayed] = useState(false)

  // Once, 1.2s after the fragment is 60% visible: someone offers more than you on the first row.
  useEffect(() => {
    if (!entered || played || reduced) return
    const timer = window.setTimeout(() => setPlayed(true), 1200)
    return () => window.clearTimeout(timer)
  }, [entered, played, reduced])

  // Under reduced motion the fragment is shown in its final state.
  const outbid = played || !!reduced
  const best = (r: TraderRow) => (r.demo && !outbid ? r.bestBefore : r.best)

  return (
    <div ref={ref}>
      <Ticket title="Trader desk" tags={<ExampleTag />} headerClassName="md:px-4">
        {layout === 'phone' ? (
          <ul>
            {trader.map((r) => (
              <li key={r.id} className="border-t border-rule px-4 py-4 first:border-t-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="num text-[15px] font-medium text-ink">#{r.id}</span>
                  <span className="inline-flex items-baseline gap-2">
                    <MonoLabel>Closes in</MonoLabel>
                    <span className="num text-[13.5px] text-ink">{r.closes}</span>
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-3">
                  <Route from={r.from} to={r.to} size={14} className="text-sm text-ink-2" />
                  <span className="num text-[15px] font-medium text-ink">{fmt(r.amount)} <span className="mono-caps text-ink-3">USDT</span></span>
                </div>
                <Cells
                  cells={[
                    ['Min accepted', <span key="m" className="num text-sm text-ink-2">{fmt(r.minimum)}</span>],
                    ['Best bid', <RollingNumber key="b" value={best(r)} format={fmt} className="num text-sm text-ink-2" />],
                    ['Your bid', <YourBid key="y" row={r} outbid={outbid} mode="stacked" />],
                  ]}
                />
              </li>
            ))}
          </ul>
        ) : (
          <Table aria-label="Trader desk, example">
            <THead>
              <Tr>
                <Th className={th}>Order</Th><Th className={th}>Route</Th><Th className={cn(th, 'text-right')}>Amount</Th>
                <Th className={cn(th, 'text-right')}>Min accepted</Th><Th className={cn(th, 'text-right')}>Best bid</Th>
                <Th className={cn(th, 'text-right')}>Your bid</Th><Th className={cn(th, 'xl:whitespace-nowrap')}>Closes in</Th>
              </Tr>
            </THead>
            <TBody>
              {trader.map((r) => (
                <Tr key={r.id}>
                  <Td className={cn(td, 'num font-medium text-ink')}>#{r.id}</Td>
                  <Td className={td}><Route from={r.from} to={r.to} size={14} names={layout === 'stack'} className="gap-x-1.5 text-ink-2" /></Td>
                  <Td className={cn(figure, 'text-ink')}>{fmt(r.amount)}</Td>
                  <Td className={cn(figure, 'text-ink-2')}>{fmt(r.minimum)}</Td>
                  <Td className={cn(figure, 'text-ink-2')}><RollingNumber value={best(r)} format={fmt} /></Td>
                  <Td className={cn(td, 'py-1 text-right')}><YourBid row={r} outbid={outbid} mode={layout === 'ledger' ? 'cell' : 'wide-cell'} /></Td>
                  <Td className={cn(td, 'num text-[13.5px] text-ink')}>{r.closes}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Ticket>
    </div>
  )
}

/**
 * One page of the open ledger. On the facing-pages layout its parts are rows of a shared subgrid, so the
 * two pages are equal in height and their fragments (and buttons) start on the same line.
 */
function Page({ side, layout }: { side: 'user' | 'trader'; layout: Layout }) {
  const { feePercent, deliveryMinutes } = useTerms()
  const ex = useExampleOrder()
  const user = side === 'user'
  const row = (n: number) => cn('min-w-0', layout === 'ledger' && ROW[n])

  return (
    <>
      <div className={row(1)}>
        <MonoLabel as="p">{user ? 'Posting orders' : 'Filling orders'}</MonoLabel>
        <h3 className={cn(typo.h3, 'mt-4 lg:text-[24px] lg:leading-[1.22] xl:text-[28px] xl:leading-[1.2]')}>
          {user ? 'You have USDT on one chain and want it on the other.' : 'You hold USDT on both chains and want to earn the spread.'}
        </h3>
      </div>
      <div className={row(2)}>
        <Statements
          items={user ? [
            'An order is five fields: route, amount, minimum, destination address, time open.',
            'Bids are listed highest first, each with its cost to you in USDT and in percent.',
            'The order page updates while you watch, and every step also sends an email.',
            'User accounts work straight away. There is no approval step.',
          ] : [
            'New orders reach you by email and show up on your desk as they are posted, without a refresh.',
            'You see the best bid on every open order and whether yours is ahead. Improve it any time before one is accepted.',
            `Once the user’s funds are locked you have ${plain(deliveryMinutes)} minutes to deliver. You are paid the order amount less the ${plain(feePercent)}% fee, on the chain the user sent from.`,
            'Trader accounts are approved by an admin before the first sign-in.',
          ]}
        />
      </div>
      {/* Row 3 starts both fragments on one line; what follows a fragment (legend, button) stays attached to it. */}
      <div className={cn('mt-10', row(3))}>
        {user ? <UserFragment layout={layout} /> : <TraderFragment layout={layout} />}
        {user ? (
          <div className="mt-8">
            <Button asChild size="lg"><Link to="/register">Create an account</Link></Button>
          </div>
        ) : (
          <>
            <p className={cn(typo.caption, 'mt-4')}>Your bid is green when it leads and amber when someone has offered more.</p>
            {/* A narrow page breaks the line only between its parts. */}
            <p className={cn(typo.label, 'mt-3 text-ink-2')}>
              {['Example', `Deliver ${usdt(ex.accepted)} on ${CHAINS[ex.to].label}`, `Paid ${usdt(ex.traderPaid)} on ${CHAINS[ex.from].label}`, `Keep ${usdt(ex.traderKeeps)}`].map((part, i) => (
                <span key={part}>{i > 0 && ' · '}<span className="whitespace-nowrap">{part}</span></span>
              ))}
            </p>
            <div className="mt-8">
              <Button asChild size="lg" variant="outline"><Link to="/register?role=trader">Apply as a trader</Link></Button>
              <p className={cn(typo.caption, 'mt-3')}>You can sign in once an admin has approved the account.</p>
            </div>
          </>
        )}
      </div>
    </>
  )
}

/** Tablet and desktop: both pages. From 1024px they face each other across a gutter rule that draws top to bottom. */
function FacingPages() {
  return (
    <div className="mt-14 md:mt-16 lg:grid lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr]">
      <Reveal from="left" className="lg:row-span-3 lg:grid lg:grid-rows-subgrid lg:pr-8 xl:pr-10">
        <LedgerPage side="user" />
      </Reveal>
      <Rule vertical draw className="hidden lg:row-span-3 lg:col-start-2 lg:row-start-1 lg:block" />
      <Rule draw className="my-14 lg:hidden" />
      <Reveal from="right" className="lg:col-start-3 lg:row-span-3 lg:row-start-1 lg:grid lg:grid-rows-subgrid lg:pl-8 xl:pl-10">
        <LedgerPage side="trader" />
      </Reveal>
    </div>
  )
}

/** A page in the facing layout: table fragments with chain names on tablets, marks only beside each other. */
function LedgerPage({ side }: { side: 'user' | 'trader' }) {
  const wide = useMedia('(min-width: 1024px)')
  return <Page side={side} layout={wide ? 'ledger' : 'stack'} />
}

/** Phones: a two-option segmented control shows one page at a time and cross-fades between them in 200ms. */
function PhonePages() {
  const [tab, setTab] = useState('posting')
  const [switched, setSwitched] = useState(false)
  const reduced = useReducedMotion()
  const fade = (value: string, side: 'user' | 'trader') => (
    <TabsContent value={value}>
      <motion.div
        initial={switched ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: reduced ? 0 : 0.2, ease: [0.2, 0, 0, 1] }}
      >
        <Page side={side} layout="phone" />
      </motion.div>
    </TabsContent>
  )
  return (
    <Tabs value={tab} onValueChange={(next) => { setSwitched(true); setTab(next) }} className="mt-8">
      <TabsList className="mb-10 grid grid-cols-2 gap-0 rounded-md border border-rule-strong p-[3px] pr-[3px] shadow-none">
        {[['posting', 'Posting orders'], ['filling', 'Filling orders']].map(([value, label]) => (
          <TabsTrigger
            key={value}
            value={value}
            className="h-10 justify-center rounded-[3px] border-0 text-ink-2 data-[state=active]:bg-surface-3 data-[state=active]:text-ink"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {fade('posting', 'user')}
      {fade('filling', 'trader')}
    </Tabs>
  )
}

/** § 6: the section. */
export default function Sides() {
  const phone = useMedia('(max-width: 767.98px)')
  return (
    <Section id="sides" n={6} label="Two sides">
      <div className="grid grid-cols-12 gap-x-6">
        <SectionHeader
          className="col-span-12 lg:col-span-7"
          title="Two sides of the desk."
          lead="The same order looks different depending on where you sit."
        />
      </div>
      {phone ? <PhonePages /> : <FacingPages />}
    </Section>
  )
}
