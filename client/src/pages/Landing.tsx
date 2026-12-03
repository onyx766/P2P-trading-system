import {
  ArrowLeftRight, ArrowRight, Clock, FileText, MessageCircle, Play, Rocket, ShieldCheck, Trophy, Users, Zap,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { SpaceBackdrop } from '@/components/layout/SpaceBackdrop'
import { Reveal } from '@/components/Reveal'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { useSite } from '@/hooks/use-session'
import { fmtPercent } from '@/lib/format'
import { cn } from '@/lib/utils'

const FEATURES: [LucideIcon, string, string][] = [
  [ShieldCheck, 'Secure Escrow', 'Your funds are protected'],
  [Zap, 'Competitive Bids', 'Get the best rate'],
  [Rocket, 'Fast Settlement', 'Complete in minutes'],
]
const STEPS: [LucideIcon, string, string][] = [
  [FileText, 'You Post', 'Create an order with your preferred amount and destination.'],
  [Users, 'Traders Bid', 'Approved traders compete with their best offer.'],
  [ShieldCheck, 'Escrow Settles', 'Funds are locked in escrow and released after delivery.'],
]

// Brand marks are not part of the icon set, so they are drawn here (Lucide outlines, ISC licence).
const BRAND_PATHS = {
  github: <><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></>,
  twitter: <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />,
}
function BrandIcon({ name }: { name: keyof typeof BRAND_PATHS }) {
  return (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {BRAND_PATHS[name]}
    </svg>
  )
}

const YEAR = new Date().getFullYear()

/** A link to a section of this page ("#how") that glides there. Other links ("mailto:") behave normally.
    Smooth scrolling is done here rather than in CSS so that moving between pages still jumps straight to the top. */
function SectionLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = href.startsWith('#') ? document.getElementById(href.slice(1)) : null
    if (!target) return
    event.preventDefault()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(history.state, '', href)
  }
  return <a href={href} onClick={onClick} className={className}>{children}</a>
}
const linkClass = 'rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50'

export default function Landing() {
  const site = useSite()
  const nav: [string, string][] = [['How It Works', '#how'], ['Features', '#features'], ['FAQ', '#faq']]
  if (site?.contactEmail) nav.push(['Contact', `mailto:${site.contactEmail}`])
  const socials = [
    { label: 'Discord', url: site?.social.discord, icon: 'discord' },
    { label: 'Twitter', url: site?.social.twitter, icon: 'twitter' },
    { label: 'GitHub', url: site?.social.github, icon: 'github' },
  ].filter((s) => s.url)

  const faqs: [string, string][] = [
    ['Is there a fee?', `Posting an order and bidding are free. When a swap settles, the platform keeps a ${fmtPercent(site?.feePercent ?? 0)}% fee from the escrowed amount before releasing it to the trader. The amount you receive is exactly the bid you accepted.`],
    ['How does escrow work?', `After you accept a bid you have ${site?.lockMinutes ?? 20} minutes to lock your USDT in the platform escrow. The trader then has ${site?.deliveryMinutes ?? 30} minutes to deliver to your destination address. Escrow is released to the trader only after delivery is confirmed; if they miss the deadline the order is flagged for review.`],
    ['Which networks are supported?', 'USDT on Ethereum (ERC-20) and USDT on Solana (SPL), in either direction.'],
  ]

  // SVG <animate>/<animateMotion> ignore CSS media queries, so stop them by hand for reduced motion.
  const page = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) page.current?.querySelectorAll('svg').forEach((s) => s.pauseAnimations?.())
  }, [])

  // Once the page has settled, fetch the sign-in and sign-up screens so they open instantly.
  useEffect(() => {
    const timer = setTimeout(() => { void import('./Login'); void import('./Register') }, 1500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div ref={page} className="relative isolate">
      <title>P2P Swap · Swap USDT across chains</title>
      <SpaceBackdrop>
        <div className="planet absolute -right-[30%] -top-[55%] aspect-square w-[95%] rounded-full opacity-70" />
        <div className="planet absolute -left-[20%] top-[340px] aspect-square w-[130%] rounded-full opacity-50" />
      </SpaceBackdrop>

      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/55 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-6 px-6">
          <Logo hideNameOnMobile />
          <nav aria-label="Primary" className="hidden items-center gap-10 text-sm font-medium md:flex">
            {nav.map(([label, href]) => <SectionLink key={label} href={href} className={cn(linkClass, 'text-foreground/85')}>{label}</SectionLink>)}
          </nav>
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" size="sm"><Link to="/login">Sign In</Link></Button>
            <Button asChild size="sm"><Link to="/register">Create Account</Link></Button>
          </div>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="mx-auto grid max-w-[1360px] grid-cols-1 items-center gap-10 px-6 pb-12 pt-14 lg:grid-cols-[1.45fr_0.6fr_1.05fr] lg:pt-16">
          <div className="min-w-0">
            <h1 className="animate-fade-up text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-[3.3rem] xl:whitespace-nowrap xl:text-[3.7rem]">
              Name <span className="text-muted-foreground">your</span> price.<br />
              <span className="text-shimmer animate-gradient drop-shadow-[0_0_22px_rgb(45_212_191/0.4)]">Let traders compete.</span>
            </h1>
            <p className="animate-fade-up mt-6 max-w-lg text-lg leading-relaxed text-foreground/85 [animation-delay:.12s]">
              Post an order to move USDT between Ethereum and Solana. Verified traders bid on it, you accept the best offer, and funds stay in escrow until you confirm delivery.
            </p>
            <div className="animate-fade-up mt-8 flex flex-wrap gap-4 [animation-delay:.24s]">
              <Button asChild size="lg" className="rounded-full px-7"><Link to="/register">Post your first order <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7"><SectionLink href="#how"><Play /> Learn more</SectionLink></Button>
            </div>
          </div>

          <TokenIllustration />
          <ExampleOrder />
        </section>

        {/* features */}
        <section id="features" className="mx-auto max-w-[1360px] scroll-mt-24 px-6" aria-label="Features">
          <div className="grid gap-5 md:grid-cols-3">
            {FEATURES.map(([Icon, title, text], n) => (
              <Reveal key={title} delay={n * 120} className="glass lift flex items-center gap-5 rounded-xl px-7 py-5">
                <Icon className="size-10 shrink-0 text-primary" strokeWidth={1.6} aria-hidden />
                <div><h3 className="font-semibold">{title}</h3><p className="text-sm text-muted-foreground">{text}</p></div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* how it works */}
        <section id="how" className="mx-auto max-w-[1360px] scroll-mt-24 px-6 pt-16">
          <Reveal className="text-center">
            <h2 className="text-3xl font-bold tracking-tight">How P2P Swap Works</h2>
            <p className="mt-1 text-muted-foreground">A simple and secure process in 3 easy steps.</p>
          </Reveal>
          <ol className="mt-8 grid items-center gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
            {STEPS.flatMap(([Icon, title, text], n) => [
              n > 0 && (
                <Reveal as="li" key={`${title}-arrow`} aria-hidden delay={n * 160 - 80} className="hidden justify-center text-foreground/80 lg:flex">
                  <ArrowRight className="size-8" strokeWidth={1.5} />
                </Reveal>
              ),
              <Reveal as="li" key={title} delay={n * 160} className="glass lift flex h-full items-start gap-4 rounded-xl p-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{n + 1}</span>
                <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-background/50 text-primary"><Icon className="size-9" strokeWidth={1.6} aria-hidden /></span>
                <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{text}</p></div>
              </Reveal>,
            ])}
          </ol>
        </section>

        {/* confidence + faq */}
        <section className="mx-auto grid max-w-[1360px] gap-6 px-6 py-16 lg:grid-cols-[1.25fr_1fr]">
          <Reveal className="glass lift relative flex items-center gap-8 overflow-hidden rounded-xl bg-linear-to-r from-card via-card to-primary/20 p-8">
            <svg viewBox="0 0 200 200" className="hidden size-44 shrink-0 overflow-visible sm:block" aria-hidden>
              <ellipse cx="100" cy="170" rx="85" ry="20" fill="#1d4ed8" opacity=".35" />
              <ellipse cx="100" cy="160" rx="68" ry="15" fill="none" stroke="#38bdf8" strokeOpacity=".6" strokeWidth="2" />
              <ellipse className="svg-box animate-ring" cx="100" cy="160" rx="68" ry="15" fill="none" stroke="#5eead4" strokeWidth="2" />
              <g className="svg-box animate-float">
                <path d="M100 18c18 14 38 20 58 20v50c0 40-26 60-58 74-32-14-58-34-58-74V38c20 0 40-6 58-20z" fill="url(#g-shield)" filter="url(#f-glow)" />
                <path d="m72 90 20 20 38-40" fill="none" stroke="#063a3a" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </svg>
            <div>
              <h2 className="text-2xl font-bold">Trade with Confidence</h2>
              <p className="mt-2 text-foreground/85">Built with security and transparency in mind. Your USDT is always protected throughout the swap process.</p>
              <SectionLink href="#how" className={cn(linkClass, 'mt-4 inline-flex items-center gap-1.5 font-medium text-primary hover:underline')}>Learn more <ArrowRight className="size-4" aria-hidden /></SectionLink>
            </div>
          </Reveal>

          <Reveal id="faq" delay={150} className="glass scroll-mt-24 rounded-xl px-7 py-5">
            <h2 className="text-lg font-semibold">Frequently Asked Questions</h2>
            <Accordion type="single" collapsible className="mt-1">
              {faqs.map(([question, answer]) => (
                <AccordionItem key={question} value={question}>
                  <AccordionTrigger>{question}</AccordionTrigger>
                  <AccordionContent>{answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </section>
      </main>

      <footer id="contact" className="border-t border-border/60 bg-background/60">
        <div className="mx-auto flex max-w-[1360px] flex-col items-center gap-6 px-6 py-6 md:flex-row md:justify-between">
          <Logo className="text-base" markClass="size-8" />
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-10 gap-y-2 text-sm">
            {nav.map(([label, href]) => <SectionLink key={label} href={href} className={cn(linkClass, 'text-foreground/85')}>{label}</SectionLink>)}
          </nav>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            {socials.length > 0 && (
              <div className="flex gap-4 border-r pr-6">
                {socials.map(({ label, url, icon }) => (
                  <a key={label} href={url} aria-label={label} rel="noopener noreferrer" target="_blank" className={cn(linkClass, 'text-foreground/80')}>
                    {icon === 'discord' ? <MessageCircle className="size-6" aria-hidden /> : <BrandIcon name={icon as keyof typeof BRAND_PATHS} />}
                  </a>
                ))}
              </div>
            )}
            <span>© {YEAR} P2P Swap. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

/** The floating ETH / USDT / SOL artwork between the headline and the example card. */
function TokenIllustration() {
  return (
    <div className="animate-fade-up relative mx-auto hidden aspect-[3/4] w-full max-w-[300px] [animation-delay:.2s] lg:block" aria-hidden>
      <svg viewBox="0 0 300 400" className="absolute inset-0 size-full overflow-visible">
        <g fill="none" stroke="url(#g-arc)" strokeWidth="10" strokeLinecap="round" filter="url(#f-glow)">
          <path id="arc-a" d="M200 80c60 20 70 80 30 110" />
          <path id="arc-b" d="M70 330C10 300 10 240 60 205" />
        </g>
        <path d="m222 182 16 14-22 4z" fill="#5eead4" />
        <path d="m80 214-22-2 12-17z" fill="#5eead4" />
        {/* sparks travelling along the swap arrows */}
        <circle r="4" fill="#ecfffb" filter="url(#f-glow)">
          <animateMotion dur="2.2s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="linear"><mpath href="#arc-a" /></animateMotion>
          <animate attributeName="opacity" values="0;1;1;0" dur="2.2s" repeatCount="indefinite" />
        </circle>
        <circle r="4" fill="#ecfffb" filter="url(#f-glow)">
          <animateMotion dur="2.2s" begin="1.1s" repeatCount="indefinite"><mpath href="#arc-b" /></animateMotion>
          <animate attributeName="opacity" values="0;1;1;0" dur="2.2s" begin="1.1s" repeatCount="indefinite" />
        </circle>
        {/* orbit with particles flowing round it */}
        <g transform="rotate(-12 150 215)">
          <ellipse cx="150" cy="215" rx="140" ry="40" fill="none" stroke="#22d3ee" strokeOpacity=".22" strokeWidth="1.5" />
          <ellipse className="animate-dash" cx="150" cy="215" rx="140" ry="40" fill="none" stroke="#5eead4" strokeOpacity=".7" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0.1 13.9" />
        </g>
        <use className="svg-box animate-float" href="#eth" x="95" y="0" width="80" height="130" filter="url(#f-glow)" />
        <g className="svg-box animate-float [animation-delay:-2s]">
          <circle className="svg-box animate-ring" cx="145" cy="200" r="66" fill="none" stroke="#5eead4" strokeWidth="2" />
          <use href="#usdt" x="80" y="135" width="130" height="130" filter="url(#f-glow)" />
        </g>
        <g className="svg-box animate-float [animation-delay:-4s]">
          <rect x="165" y="270" width="96" height="96" rx="22" fill="#0b1324" stroke="#1e293b" />
          <use href="#sol" x="178" y="292" width="70" height="55" />
        </g>
      </svg>
    </div>
  )
}

/** A made-up order with two bids and a ticking timer, so visitors see what the product looks like. */
function ExampleOrder() {
  const [seconds, setSeconds] = useState(872)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 872)), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <figure className="animate-fade-up min-w-0 [animation-delay:.32s]">
      <div className="glass glow-ring rounded-xl p-5">
        <figcaption className="flex items-center gap-2 font-semibold">
          <ArrowLeftRight className="size-5 text-primary" aria-hidden /> Create a Swap Order
          <span className="ml-auto rounded-full border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Example</span>
        </figcaption>

        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg bg-background/50 p-3">
          <div className="flex items-center gap-3">
            <svg className="h-11 w-7 shrink-0 max-sm:hidden" aria-hidden><use href="#eth" /></svg>
            <div><div className="text-xl font-bold tabular-nums sm:text-2xl">1,000</div><div className="whitespace-nowrap text-xs text-muted-foreground">USDT on Ethereum</div></div>
          </div>
          <span className="grid size-8 place-items-center rounded-full border bg-card"><ArrowRight className="size-4" aria-hidden /></span>
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#0b1324] max-sm:hidden"><svg className="h-6 w-8" aria-hidden><use href="#sol" /></svg></span>
            <div><div className="whitespace-nowrap text-xs text-muted-foreground">Receive at least</div><div className="text-xl font-bold tabular-nums sm:text-2xl">990</div><div className="whitespace-nowrap text-xs text-muted-foreground">USDT on Solana</div></div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 text-sm font-semibold">
          <Trophy className="size-4 text-amber-400" aria-hidden /> Current Bids
        </div>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex items-center gap-3 rounded-lg border bg-background/40 px-3 py-2">
            <span className="grid size-8 place-items-center rounded-full bg-blue-600 font-bold">B</span>
            <span className="flex-1">Bob</span>
            <span className="w-24 font-semibold tabular-nums">995 USDT</span>
            <span className="inline-flex h-8 items-center rounded-md border border-input bg-background/40 px-4 text-sm font-semibold">View</span>
          </li>
          <li className="animate-glow-pulse flex items-center gap-3 rounded-lg border border-primary/70 bg-primary/5 px-3 py-2">
            <span className="grid size-8 place-items-center rounded-full bg-blue-600 font-bold">C</span>
            <span className="flex-1">Carl</span>
            <span className="w-24 font-semibold tabular-nums">998 USDT</span>
            <span className="inline-flex h-8 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[0_0_24px_-4px_var(--primary)]">Accept</span>
          </li>
        </ul>

        <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm">
          <span className="flex items-center gap-2 text-muted-foreground">
            <Clock className="size-4" aria-hidden /> Expires in <b className="tabular-nums text-foreground">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</b>
          </span>
          <Link to="/register" className={cn(linkClass, 'inline-flex items-center gap-1 font-medium text-primary hover:underline')}>View all bids <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
      </div>
    </figure>
  )
}
