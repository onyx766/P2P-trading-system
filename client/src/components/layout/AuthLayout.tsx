import { ArrowRight, Clock, ShieldCheck, Zap } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '../brand/Logo'
import { SpaceBackdrop } from './SpaceBackdrop'

const POINTS = [
  { icon: ShieldCheck, title: 'Secure Escrow', text: 'Your funds are protected' },
  { icon: Zap, title: 'Competitive Bids', text: 'Get the best rate' },
  { icon: Clock, title: 'Fast Settlement', text: 'Complete in minutes' },
]

interface AuthLayoutProps {
  /** The link in the top-right corner, pointing at the other auth page. */
  switchTo: { prompt: string; label: string; to: string }
  children: ReactNode
}

/** Two columns: the pitch with the token artwork, and the form card passed as children. */
export function AuthLayout({ switchTo, children }: AuthLayoutProps) {
  const art = useRef<SVGSVGElement>(null)
  // SVG <animate>/<animateMotion> ignore CSS media queries, so stop them by hand for reduced motion.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) art.current?.pauseAnimations()
  }, [])

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <SpaceBackdrop>
        <div className="planet absolute -right-[35%] top-[38%] aspect-square w-[85%] rounded-full opacity-70" />
        <div className="absolute -left-[10%] -top-[30%] aspect-square w-[45%] rounded-full bg-[radial-gradient(circle,oklch(0.5_0.12_200/.25),transparent_65%)]" />
      </SpaceBackdrop>

      <header className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-4 px-6 py-6">
        <Logo className="text-xl" markClass="size-10" hideNameOnMobile />
        <p className="text-sm text-foreground/85">
          <span className="max-sm:hidden">{switchTo.prompt}</span>
          <Link to={switchTo.to} className="ml-2 inline-flex items-center gap-1 rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
            {switchTo.label} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </p>
      </header>

      <main className="mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 items-center gap-12 px-6 pb-12 max-lg:content-start lg:grid-cols-[1.1fr_1fr]">
        <section className="min-w-0 max-lg:order-2" aria-label="About P2P Swap">
          <p className="animate-fade-up text-[2.4rem] font-extrabold leading-[1.08] tracking-tight sm:text-5xl xl:text-[3.6rem]">
            Name your price.<br />
            <span className="text-shimmer animate-gradient drop-shadow-[0_0_22px_rgb(45_212_191/0.4)]">Let traders compete.</span>
          </p>
          <p className="animate-fade-up mt-5 max-w-md text-lg leading-relaxed text-foreground/85 [animation-delay:.1s]">
            Move USDT between Ethereum and Solana with the best offers from verified traders.
          </p>

          <ul className="mt-8 space-y-4">
            {POINTS.map(({ icon: Icon, title, text }, n) => (
              <li key={title} className="animate-fade-up flex items-center gap-4" style={{ animationDelay: `${200 + n * 110}ms` }}>
                <span className="relative grid size-12 shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/5 text-primary shadow-[0_0_18px_-6px_var(--primary)]">
                  <span className="animate-ring absolute inset-0 rounded-full border border-primary/60" style={{ animationDelay: `${n * 1000}ms` }} />
                  <Icon className="size-6" aria-hidden />
                </span>
                <div><p className="font-semibold">{title}</p><p className="text-sm text-muted-foreground">{text}</p></div>
              </li>
            ))}
          </ul>

          {/* tokens on a glowing platform */}
          <svg ref={art} viewBox="0 0 600 280" className="animate-fade-up mt-6 hidden w-full max-w-xl overflow-visible [animation-delay:.5s] sm:block" aria-hidden>
            <g fill="none" strokeLinecap="round">
              <ellipse cx="270" cy="232" rx="250" ry="40" stroke="#1d4ed8" strokeOpacity=".35" strokeWidth="2" />
              <ellipse cx="270" cy="222" rx="190" ry="30" stroke="#3b82f6" strokeOpacity=".6" strokeWidth="3" filter="url(#f-glow)" />
              <ellipse className="animate-dash" cx="270" cy="222" rx="190" ry="30" stroke="#a5f3fc" strokeWidth="3" strokeDasharray="0.1 13.9" />
              <ellipse cx="270" cy="212" rx="130" ry="20" stroke="#5eead4" strokeOpacity=".8" strokeWidth="2" />
              <ellipse className="svg-box animate-ring" cx="270" cy="212" rx="130" ry="20" stroke="#5eead4" strokeWidth="2" />
              <path id="auth-arc" d="M60 150c40-60 380-90 500-30" stroke="url(#g-arc)" strokeWidth="6" filter="url(#f-glow)" />
            </g>
            <circle r="4" fill="#ecfffb" filter="url(#f-glow)">
              <animateMotion dur="3s" repeatCount="indefinite"><mpath href="#auth-arc" /></animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" dur="3s" repeatCount="indefinite" />
            </circle>
            <ellipse cx="270" cy="212" rx="128" ry="19" fill="#0e3a6b" opacity=".55" />
            <use className="svg-box animate-float" href="#eth" x="105" y="40" width="80" height="130" filter="url(#f-glow)" />
            <use className="svg-box animate-float [animation-delay:-2s]" href="#usdt" x="195" y="25" width="160" height="160" filter="url(#f-glow)" />
            <g className="svg-box animate-float [animation-delay:-4s]">
              <rect x="372" y="62" width="100" height="100" rx="24" fill="#0b1324" stroke="#1e293b" />
              <use href="#sol" x="386" y="86" width="72" height="56" />
            </g>
          </svg>
        </section>

        <section className="glass animate-fade-up mx-auto w-full max-w-[34rem] rounded-2xl bg-background/55 p-7 [animation-delay:.15s] max-lg:order-1 sm:p-11">
          {children}
        </section>
      </main>
    </div>
  )
}
