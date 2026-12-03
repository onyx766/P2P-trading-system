import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { Link } from 'react-router'
import { MonoLabel, Reveal, Section, SectionHeader, useEnter } from '@/components/desk'
import { Button } from '@/components/ui/button'
import { ClosingStill } from '@/three/stages'

// The closing band: a calm last invitation. A full-bleed sunken band with the pre-rendered closing still anchored
// right and bottom (its left third fading into the band), the statement headline and the three ways in. On phones
// the still (a 4:3 crop) comes first, then the words.

const CAPTION = 'Coins modelled for this site. The desk itself moves one asset: USDT, on Ethereum and Solana.'

/** How far the still travels against its frame while the band crosses the window, in pixels. */
const SHIFT = 24

/** The closing band (anchor #open). */
export default function OpenTicket() {
  const reduced = useReducedMotion()
  // The band itself is the thing to watch: the still fades in once a quarter of it is visible.
  const { ref, entered } = useEnter<HTMLDivElement>({ amount: 0.25, margin: '0px' })
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -SHIFT])

  return (
    <Section id="open" sunken pad={false} aria-labelledby="open-title" className="overflow-hidden border-b border-rule" contentClassName="md:flex md:min-h-[480px] md:items-center lg:min-h-[520px]">
      {/* The band, for the observers above (the Section does not take a ref). */}
      <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0" />

      {/* Tablet and desktop: the 21:9 still in a frame on the right, about 62% of the band, its left third masked
          into the band. It stands on a 56px strip that holds the caption, so the words never cross the foreground
          coin (the still's floor is already transparent at its bottom edge). The picture is 24px wider than the frame so the scroll shift never shows an edge. */}
      <Reveal
        play={entered}
        from="none"
        duration={600}
        className="pointer-events-none absolute right-0 bottom-14 hidden aspect-[21/9] w-[62%] overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_33%)] md:block"
      >
        <motion.div className="absolute inset-y-0 left-0" style={{ right: -SHIFT, x: reduced ? 0 : x }}>
          <ClosingStill className="size-full" />
        </motion.div>
      </Reveal>

      {/* Phones: the 4:3 crop first, edge to edge. */}
      <Reveal play={entered} from="none" duration={600} className="-mx-5 aspect-[4/3] overflow-hidden md:hidden">
        <ClosingStill className="size-full" />
      </Reveal>

      <div className="relative z-10 grid grid-cols-12 gap-x-6 pt-10 pb-12 md:w-full md:py-24">
        <Reveal play={entered} className="col-span-12 md:col-span-7 lg:col-span-6">
          <SectionHeader
            id="open-title"
            size="statement"
            title="Post an order and see what comes back."
            lead="It costs nothing to ask. If no bid is good enough, accept none."
          >
            <div className="mt-8 flex flex-col gap-3 md:mt-9 md:flex-row md:flex-wrap md:items-center md:gap-x-4">
              <Button asChild size="lg" className="group w-full md:w-auto">
                <Link to="/register">
                  Post an order
                  <ArrowRight aria-hidden className="transition-transform duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] motion-safe:group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full md:w-auto">
                <Link to="/register?role=trader">Apply as a trader</Link>
              </Button>
              <Button asChild variant="link" className="mx-auto mt-2 min-h-11 text-[15px] md:mx-0 md:mt-0 md:ml-2">
                <Link to="/login">Sign in</Link>
              </Button>
            </div>
          </SectionHeader>
        </Reveal>
      </div>

      {/* Bottom right of the band, inside the container (the Section is the positioned box, so the offset is
          the container's own margin and padding). */}
      <MonoLabel
        as="p"
        className="relative z-10 pb-10 leading-[1.5] md:absolute md:right-[max(1.5rem,calc((100%-1360px)/2+1.5rem))] md:bottom-5 md:max-w-[36em] md:pb-0 md:text-right"
      >
        {CAPTION}
      </MonoLabel>
    </Section>
  )
}
