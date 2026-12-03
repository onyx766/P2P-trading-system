import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LogoMark } from '@/components/brand/Logo'
import { MonoLabel, Perforation, Ticket, TicketPane, TicketStub, plain, termCells, useTerms, type Terms } from '@/components/desk'
import { Title } from '@/components/PageHeader'

interface AuthLayoutProps {
  /** The page heading, also used for the browser tab ("Sign in", "Create account"). */
  title: string
  /** The one line under the form that links to the other auth page. */
  switchTo: { prompt: string; label: string; to: string }
  children: ReactNode
}

/**
 * The sign-in and sign-up frame: one 400px column on plain graphite (mark, heading, form, link to the other page)
 * and, from 1024px, a static "How a trade goes" ticket on the right.
 */
export function AuthLayout({ title, switchTo, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh bg-background text-ink">
      <div className="mx-auto grid w-full max-w-[1080px] content-start gap-16 px-5 py-10 md:content-center md:px-6 md:py-16 lg:grid-cols-[400px_minmax(0,520px)] lg:items-start lg:justify-between lg:gap-14">
        <main className="mx-auto w-full max-w-[400px] lg:mx-0">
          <Title>{title}</Title>
          <Link to="/" aria-label="P2P Swap home" className="inline-block rounded-sm">
            <LogoMark className="size-10" />
          </Link>
          <h1 className="page-title mt-8 text-[28px] text-ink">{title}</h1>

          <div className="mt-8">{children}</div>

          <p className="mt-8 border-t border-rule pt-6 text-sm leading-[1.5] text-ink-2">
            {switchTo.prompt}{' '}
            <Link
              to={switchTo.to}
              className="rounded-sm font-medium text-ink underline decoration-rule-strong underline-offset-4 transition-colors duration-[120ms] hover:text-ledger hover:decoration-ledger"
            >
              {switchTo.label}
            </Link>
          </p>
        </main>

        {/* Phones and tablets do without it: the page's one job there is the form, and the landing page explains
            the six steps in full. Hidden with display:none, so screen readers skip it too. */}
        <aside aria-label="How a trade goes" className="hidden lg:mt-[72px] lg:block">
          <TradeTicket />
        </aside>
      </div>
    </div>
  )
}

/** The six steps of a trade, shortened from the landing page's § 1 and § 2, with the live fee filled in. */
function steps(terms: Terms): [title: string, text: string][] {
  return [
    ['Post', 'Say what you send, the least you will accept and where it should arrive. Posting is free.'],
    ['Bid', 'Approved traders bid what they will deliver, from your minimum up to the full amount.'],
    ['Accept', 'See every bid, highest first, with its cost to you. Accept one and the others are turned down.'],
    ['Lock', 'Send the full amount to the platform’s escrow address and paste the transaction hash.'],
    ['Deliver', 'The winning trader sends the amount they bid to your address on the other chain.'],
    ['Confirm', `Confirm receipt. Escrow pays the trader, less the ${plain(terms.feePercent)}% fee. You keep exactly the bid you accepted.`],
  ]
}

/** A static ticket: the six steps as numbered ruled rows, and the current terms as its stub. */
function TradeTicket() {
  const terms = useTerms()
  return (
    <Ticket title="How a trade goes" right={<span className="tracking-[0.07em] text-ink-3">STEPS 01–06</span>}>
      <TicketPane>
        <ol>
          {steps(terms).map(([name, text], i) => (
            <li key={name} className="grid grid-cols-[32px_76px_minmax(0,1fr)] items-baseline border-t border-rule py-3 first:border-t-0 first:pt-0">
              <span className="font-mono text-[13px] tabular-nums text-ink-3">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-sm font-medium leading-[1.5] text-ink">{name}</span>
              <span className="text-sm leading-[1.5] text-ink-2">{text}</span>
            </li>
          ))}
        </ol>
        <Perforation className="mt-2" />
        <TicketStub className="block pt-4">
          <MonoLabel as="p">Current terms</MonoLabel>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3">
            {termCells(terms).map((cell) => (
              <div key={cell.label} className="min-w-0">
                <dt className="text-ink-3">{cell.label}</dt>
                <dd className="mt-1 text-[15px] normal-case tracking-normal text-ink">
                  {cell.value}
                  {cell.unit && <span className="ml-1.5 text-xs uppercase tracking-[0.04em] text-ink-3">{cell.unit}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </TicketStub>
      </TicketPane>
    </Ticket>
  )
}
