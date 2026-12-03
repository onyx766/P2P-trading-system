import { ArrowDown, ArrowRight } from 'lucide-react'
import { useCallback, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { Kicker, MonoLabel, Section, TermsStrip, typo } from '@/components/desk'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { HeroStage } from '@/three/stages'

// The hero (spec/sections/hero.md): a four-line headline in the left five columns, opposite the 3D still life of
// three USDT coins, and below both the ruled strip of the platform's live terms. The words are static and in the
// first paint; only the eyebrow's hairline, the terms values and the 3D stage move, each once.

/**
 * How far the stage runs past the container on the right: to the edge of the window (the margin beside the 1360px
 * container plus its 24px padding), up to 1920px wide windows. Wider than that it stops growing, because the scene
 * fits its whole composition into the box, centred: an ever wider box would carry the coins away from the
 * headline. The box itself cannot be seen (a transparent canvas, and the pool of light is all but gone at its edges).
 * With a classic scrollbar 100vw is a little wider than the page; the section clips that overshoot.
 */
const BLEED = 'clamp(24px, (100vw - 1360px) / 2 + 24px, 304px)'

/** The soft pool of light the coins stand in: the one gradient the design allows (it is not a glow). */
const POOL = 'radial-gradient(55% 45% at 55% 62%, #171B19, transparent)'

/** The ⇄ of the eyebrow, drawn to the weight of the mono caps (the Plex latin subset has no arrows). */
function SwapArrows() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 10 8"
      className="inline-block h-[0.7em] w-[0.875em] align-baseline"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="square"
    >
      <path d="M1 2h7.6M6.8.3 8.6 2 6.8 3.7" />
      <path d="M9 6H1.4M3.2 4.3 1.4 6l1.8 1.7" />
    </svg>
  )
}

/** The first screen of the landing page: what the desk does, the way in, the coins and the current terms. */
export default function Hero() {
  // The 3D stage follows the pointer anywhere over the hero. Section does not forward a ref, so the <section> is
  // found from inside it when it mounts.
  const heroRef = useRef<HTMLElement | null>(null)
  const attachHero = useCallback((el: HTMLDivElement | null) => {
    const hero = el?.closest('section') ?? null
    heroRef.current = hero
    if (!hero) return
    // The first screen is the window minus what sits above the hero: the 56px desk bar, and on demo deployments
    // the demo strip too. Measured (never less than 56px), so the first screen still ends on the terms strip.
    const measure = () => {
      const top = Math.round(hero.getBoundingClientRect().top + window.scrollY)
      hero.style.setProperty('--hero-top', `${Math.max(56, top)}px`)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      heroRef.current = null
    }
  }, [])

  return (
    <Section
      id="top"
      pad={false}
      rule={false}
      aria-labelledby="hero-title"
      // -mb-px: the strip's bottom rule and the full-width rule that opens § 1 become one line.
      className="-mb-px overflow-x-clip"
      // From 1024px, on windows at least 760px tall, the hero fills the first screen under the desk bar (never
      // more than 900px), so the first screen ends on the terms strip.
      contentClassName="flex flex-col lg:[@media(min-height:760px)]:min-h-[min(100svh_-_var(--hero-top,56px),900px)]"
    >
      <div ref={attachHero} className="grid flex-1 grid-cols-12 gap-x-6">
        {/* Desktop: vertically centred beside the stage. Where the hero fills the screen the centring sets the
            margins and 24px is only the least they may shrink to; on short windows 40px keeps the terms strip
            wholly below the fold rather than cut through. */}
        <div className="col-span-12 pt-10 md:pt-16 lg:col-span-5 lg:self-center lg:py-10 lg:[@media(min-height:760px)]:py-6">
          {/* On phones the eyebrow takes two lines, broken after "USDT ·"; the hairline stays level with the first. */}
          <Kicker rule className="max-md:items-start max-md:[&>.desk-rule]:mt-[7px]">
            <span className="whitespace-nowrap">Request for quote · USDT ·</span>{' '}
            <span className="whitespace-nowrap">
              Ethereum <span className="sr-only">⇄</span>
              <SwapArrows /> Solana
            </span>
          </Kicker>

          {/* Line breaks: phones "Set your minimum. / Let traders / bid it up.", tablets two lines, desktops four. */}
          <h1 id="hero-title" className={cn(typo.h1, 'mt-5 md:mt-6')}>
            <span className="block">
              <span className="lg:block">Set your</span> <span className="lg:block">minimum.</span>
            </span>{' '}
            <span className="block">
              <span className="block md:inline lg:block">Let traders</span>{' '}
              <span className="block md:inline lg:block">bid it up.</span>
            </span>
          </h1>

          <p className={cn(typo.lead, 'mt-5 max-w-[30em] text-pretty md:mt-7')}>
            P2P Swap moves USDT between Ethereum and Solana, in either direction. Post what you are sending and the least
            you will accept. Approved traders bid to deliver more, and you choose which bid to take.
          </p>

          <div className="mt-7 flex flex-col gap-3 md:mt-8 md:flex-row md:items-center md:gap-2">
            <Button asChild size="lg" className="group active:translate-y-px">
              <Link to="/register">
                Post an order
                <ArrowRight aria-hidden className="transition-transform duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] motion-safe:group-hover:translate-x-0.5" />
              </Link>
            </Button>
            {/* An outline button on phones; a text button beside the primary from tablet up. */}
            <Button asChild size="lg" variant="outline" className="group active:translate-y-px md:border-transparent md:px-4">
              <a href="#price">
                See how it works
                <ArrowDown aria-hidden className="transition-transform duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] motion-safe:group-hover:translate-y-0.5" />
              </a>
            </Button>
          </div>

          {/* Where the note needs two lines, it breaks between its sentences. Word spaces are tightened as in the
              kit's mono labels: a full mono cell reads as a double space. */}
          <p className="mt-4 font-mono text-[12.5px] leading-[1.5] text-ink-3 [word-spacing:-0.2em]">
            <span className="min-[360px]:whitespace-nowrap">Posting is free.</span>{' '}
            <span className="min-[360px]:whitespace-nowrap">Nothing is locked until you accept a bid.</span>
          </p>
        </div>

        {/* The still life. Desktop: columns 6 to 12, bleeding to the right edge of the window, as tall as the row.
            Tablet: a 16:9 box under the buttons. Phone: 4:3, at most 300px tall. */}
        <figure className="relative col-span-12 mt-10 lg:col-span-7 lg:mt-0 lg:min-h-[520px]" style={{ '--hero-bleed': BLEED } as CSSProperties}>
          <div
            role="img"
            aria-label="Three machined USDT coins standing on a dark desk. One shows the Tether mark; the other two show the Ethereum and Solana marks on their reverse."
            className="relative aspect-[4/3] max-h-[300px] w-full md:aspect-video md:max-h-none lg:absolute lg:inset-y-0 lg:left-0 lg:right-[calc(var(--hero-bleed)*-1)] lg:aspect-auto lg:w-auto"
          >
            <div aria-hidden className="absolute inset-0" style={{ background: POOL }} />
            <div className="relative size-full">
              <HeroStage pointerTarget={heroRef} />
            </div>
          </div>
          {/* One line beside the coins; on a phone it breaks between its two sentences. */}
          <MonoLabel as="figcaption" className="mt-3 block md:text-right lg:absolute lg:right-0 lg:bottom-6 lg:mt-0">
            <span className="whitespace-nowrap">All three coins are USDT.</span>{' '}
            <span className="whitespace-nowrap">The reverse shows the chain.</span>
          </MonoLabel>
        </figure>
      </div>

      <TermsStrip railLabel="Current terms" wipe className="mt-10 md:mt-12 lg:mt-0" />
    </Section>
  )
}
