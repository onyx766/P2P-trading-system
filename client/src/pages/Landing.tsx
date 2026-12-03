import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import Clocks from './landing/Clocks'
import DeskBar from './landing/DeskBar'
import Escrow from './landing/Escrow'
import Faq from './landing/Faq'
import Fees from './landing/Fees'
import Footer from './landing/Footer'
import Hero from './landing/Hero'
import OpenTicket from './landing/OpenTicket'
import Price from './landing/Price'
import Record from './landing/Record'
import Scope from './landing/Scope'
import Settlement from './landing/Settlement'
import Sides from './landing/Sides'

// The landing page, "The Desk" (spec/00-READ-FIRST.md, "How the landing page will be assembled"): the desk bar,
// then the sections in page order, then the footer. Every section brings its own <section id>, rule and padding,
// so nothing here adds spacing. The heavy 3D code is not imported here: each stage loads it lazily.

/** Fetch sign-in and sign-up in the background once the page is idle, so the first click on either is instant. */
function useWarmAuthPages() {
  useEffect(() => {
    const warm = () => {
      void import('./Login')
      void import('./Register')
    }
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(warm, { timeout: 4000 })
      return () => cancelIdleCallback(id)
    }
    const id = window.setTimeout(warm, 2000)
    return () => window.clearTimeout(id)
  }, [])
}

/** The public front page: what the desk does, how a trade runs, what it costs, who holds the money. */
export default function Landing() {
  useWarmAuthPages()
  return (
    <MotionConfig reducedMotion="user">
      <title>P2P Swap · USDT between Ethereum and Solana, priced by competing bids</title>
      {/* DeskBar renders the skip link, the demo strip and the sticky header as siblings: it must not be wrapped,
          or the header would stop sticking at the wrapper's end. */}
      <DeskBar />
      {/* An anchor jump puts the section's top rule exactly under the bar's own bottom rule (bar 52px, 56px from
          1024px), so the two read as one line and nothing of the previous section shows between them. The skip link
          focuses <main> (tabIndex -1); its own scroll margin keeps the top of the hero clear of the bar. */}
      <main
        id="main"
        tabIndex={-1}
        className="scroll-mt-[52px] outline-none lg:scroll-mt-14 [&>section]:scroll-mt-[51px] lg:[&>section]:scroll-mt-[55px]"
      >
        {/* Hero must be followed directly by Price: its terms strip and Price's top rule share one line. */}
        <Hero />
        <Price />
        <Settlement />
        <Clocks />
        <Fees />
        <Escrow />
        <Sides />
        <Record />
        <Scope />
        <Faq />
        <OpenTicket />
      </main>
      <Footer />
    </MotionConfig>
  )
}
