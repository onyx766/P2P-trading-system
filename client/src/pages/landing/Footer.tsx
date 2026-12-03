import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { LogoMark } from '@/components/brand/Logo'
import { MonoLabel, Rule, Section, TermsStrip, typo } from '@/components/desk'
import { useSite } from '@/hooks/use-session'
import { cn } from '@/lib/utils'

// The footer: a route out (sections, account, contact when configured), the live terms on one mono line and the
// standing disclosure about escrow, in the same ruled language as the rest of the page. No motion beyond the
// 120ms colour change of its links.

const SECTIONS: [string, string][] = [
  ['How it works', '#price'],
  ['Settlement', '#settlement'],
  ['Deadlines', '#clocks'],
  ['Fees', '#fees'],
  ['Escrow', '#escrow'],
  ['For traders', '#sides'],
  ['FAQ', '#faq'],
]

// Outline brand marks on a 24px grid (lucide has none). GitHub and Twitter are the Lucide (ISC) paths the old landing
// page used; the Discord mark is drawn to match them.
const BRAND_PATHS = {
  discord: (
    <>
      <path d="M8.5 5.5a16 16 0 0 0-4 1.3C2.3 10.3 1.8 13.7 2.1 17a15 15 0 0 0 4.6 2.4l1.1-2" />
      <path d="M15.5 5.5a16 16 0 0 1 4 1.3c2.2 3.5 2.7 6.9 2.4 10.2a15 15 0 0 1-4.6 2.4l-1.1-2" />
      <path d="M7.2 8.2a14 14 0 0 1 9.6 0" />
      <path d="M7 16.4a14 14 0 0 0 10 0" />
      <circle cx="9" cy="12.5" r="1.2" />
      <circle cx="15" cy="12.5" r="1.2" />
    </>
  ),
  twitter: <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />,
  github: (
    <>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </>
  ),
} as const

const SOCIALS: { key: keyof typeof BRAND_PATHS; label: string }[] = [
  { key: 'discord', label: 'Discord' },
  { key: 'twitter', label: 'Twitter' },
  { key: 'github', label: 'GitHub' },
]

/** A 16px outline brand mark, drawn like the lucide icons around it. */
function BrandIcon({ name }: { name: keyof typeof BRAND_PATHS }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0" aria-hidden>
      {BRAND_PATHS[name]}
    </svg>
  )
}

// 15px links on a 32px line; on touch screens each one is at least 44px tall.
const linkClass =
  'inline-flex min-h-8 items-center gap-2 text-[15px] leading-8 text-ink-2 decoration-rule-strong underline-offset-4 transition-colors duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] hover:text-ink hover:underline pointer-coarse:min-h-11'

/** The address with a line-break opportunity after the @. */
function atBreak(email: string): ReactNode {
  const at = email.indexOf('@')
  if (at < 0) return email
  return <>{email.slice(0, at + 1)}<wbr />{email.slice(at + 1)}</>
}

/** One link group: a mono caps head over a hairline, then the links. */
function Group({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <nav aria-label={title} className={className}>
      <MonoLabel as="h3" className="flex h-9 items-end border-b border-rule pb-3">{title}</MonoLabel>
      <ul className="mt-3">{children}</ul>
    </nav>
  )
}

/** The year for the copyright line, read when the page loads. */
const YEAR = new Date().getFullYear()

/** The footer of the landing page. */
export default function Footer() {
  const site = useSite()
  const email = site?.contactEmail?.trim() || ''
  const socials = SOCIALS.map((s) => ({ ...s, url: site?.social?.[s.key]?.trim() || '' })).filter((s) => s.url)
  const hasContact = email !== '' || socials.length > 0

  return (
    <Section as="footer" sunken rule={false} pad={false} contentClassName="pt-16 pb-8">
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-12 md:gap-y-12">
        {/* Brand block: the head row lines up with the group heads, the description sits under the rule. */}
        <div className="col-span-2 md:col-span-12 lg:col-span-5">
          <p className="flex h-9 items-end gap-2 border-b border-rule pb-2.5 lg:mr-6">
            <LogoMark className="size-[22px]" />
            <span className="text-base leading-none font-semibold tracking-[-0.01em] text-ink">P2P Swap</span>
          </p>
          <p className="mt-4 max-w-[24em] text-[15px] leading-[1.55] text-ink-2">
            A request-for-quote marketplace for moving USDT between Ethereum and Solana.
          </p>
        </div>

        <Group title="On this page" className="col-span-1 max-md:row-span-2 md:col-span-4 lg:col-span-3">
          {SECTIONS.map(([label, href]) => (
            <li key={href}><a href={href} className={linkClass}>{label}</a></li>
          ))}
        </Group>

        <Group title="Account" className="col-span-1 md:col-span-4 lg:col-span-2">
          <li><Link to="/login" className={linkClass}>Sign in</Link></li>
          <li><Link to="/register" className={linkClass}>Create account</Link></li>
        </Group>

        {hasContact && (
          <Group title="Contact" className="col-span-1 md:col-span-4 lg:col-span-2">
            {email && (
              <li>
                {/* A long address in a narrow column breaks after the @, and its lines sit closer than list rows. */}
                <a href={`mailto:${email}`} className={cn(linkClass, 'max-w-full py-1 leading-[1.45] break-words')}>
                  <span>{atBreak(email)}</span>
                </a>
              </li>
            )}
            {socials.map((s) => (
              <li key={s.key}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  <BrandIcon name={s.key} />
                  {s.label}
                </a>
              </li>
            ))}
          </Group>
        )}
      </div>

      <Rule className="mt-14 md:mt-16" />
      <TermsStrip variant="line" className="py-5" />
      <Rule />
      <div className="mt-6 flex flex-col-reverse gap-3 md:flex-row md:items-baseline md:justify-between md:gap-10">
        <p className={cn(typo.caption, 'shrink-0 tabular-nums')}>© {YEAR} P2P Swap</p>
        <p className={cn(typo.caption, 'max-w-[44em] text-balance md:text-right')}>
          Escrow on P2P Swap is a wallet held and operated by the platform. Payouts and refunds are released by an admin.
        </p>
      </div>
    </Section>
  )
}
