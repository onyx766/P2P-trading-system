import { useMotionValueEvent, useReducedMotion, type MotionValue } from 'motion/react'
import { useState, type RefObject } from 'react'
import { cn } from '@/lib/utils'
import { SETTLEMENT_STILLS, SETTLEMENT_TAGS } from './scenes/choreography'
import { useLiveAllowed } from './stage/gate'
import { posterImage } from './stage/posters'
import { Stage } from './stage/Stage'

// The 3D stages of the landing page: the only module sections import from client/src/three. It is deliberately light:
// it never imports three.js, @react-three/* or the models at the top level, because the page's text and buttons must
// not wait for them. Each stage always shows its pre-rendered poster (client/src/assets/posters); on capable desktops
// a live canvas is loaded lazily after the window has loaded and takes over from the poster without a visible change.
// The machinery is in ./stage (Stage.tsx: poster, visibility, hand-over; gate.ts: who gets live 3D; LiveCanvas.tsx:
// the canvas itself). Scenes live in ./scenes and are plain React Three Fiber children; dev pages: three/Posters
// (the poster studio) and three/StageBench.

export interface FlippedCoins { ethereum: boolean; solana: boolean }

const HERO_ALT = 'Three machined USDT coins standing on a dark desk. One shows the Tether mark; the other two show the Ethereum and Solana marks on their reverse.'

// Scene loaders: module-level (stable) functions, each a dynamic import so three.js stays out of the page's bundle.
// (choreography.ts, imported above, is plain numbers with no three.js.)
const loadHero = () => import('./scenes/HeroScene').then((m) => m.HeroScene)
const loadSettlement = () => import('./scenes/SettlementScene').then((m) => m.SettlementScene)
const loadSpecimen = () => import('./scenes/SpecimenScene').then((m) => m.SpecimenScene)

/** Cross-fade between two stills of a figure (scope.md: 200ms; instant under reduced motion). */
const STILL_FADE_MS = 200

/** Hero still life. Fills its parent box. Always shows the poster; mounts the live canvas on capable devices. */
export function HeroStage({ className, pointerTarget }: { className?: string; pointerTarget?: RefObject<HTMLElement | null> }) {
  return (
    <Stage
      name="hero"
      className={className}
      // Phones and tablets get the 4:3 frame; from 1024px the desktop composition, which is also what the canvas shows.
      image={posterImage('hero-phone')}
      wide={{ media: '(min-width: 1024px)', image: posterImage('hero') }}
      alt={HERO_ALT}
      priority
      placeholder="3D · hero still life"
      live={{ load: loadHero, props: { pointerTarget }, loop: 'always' }}
    />
  )
}

export type SettlementState = keyof typeof SETTLEMENT_STILLS
const SETTLEMENT_STATES = Object.keys(SETTLEMENT_STILLS) as SettlementState[]
const SETTLEMENT_POSTERS = SETTLEMENT_STATES.map((state) => posterImage(`settlement-${state}`))

/**
 * Which still stands in for FIG. 1 at progress p: each one from the moment its tag appears over the figure (LOCKED
 * IN ESCROW at 0.30, DELIVERED TO YOU at 0.64, PAID TO TRADER at 0.94), so poster and tags always agree.
 */
function settlementStillAt(p: number): number {
  if (p >= SETTLEMENT_TAGS.paidFrom) return 3
  if (p >= SETTLEMENT_TAGS.deliveredFrom) return 2
  if (p >= SETTLEMENT_TAGS.lockedFrom) return 1
  return 0
}

/**
 * FIG. 1. Fills its parent box. `progress` is the scroll progress (0..1) through the settlement steps. The live scene
 * follows it continuously; without live 3D (or until the canvas takes over) the stills follow it, cross-fading.
 */
export function SettlementStage({ progress, className }: { progress: MotionValue<number>; className?: string }) {
  const reduced = useReducedMotion() ?? false
  const [active, setActive] = useState(() => settlementStillAt(progress.get()))
  // React re-renders only when a still changes, not on every scrolled pixel.
  useMotionValueEvent(progress, 'change', (p) => setActive(settlementStillAt(p)))
  return (
    <Stage
      name="settlement"
      className={className}
      stills={{ images: SETTLEMENT_POSTERS, active, fadeMs: reduced ? 0 : STILL_FADE_MS }}
      placeholder="3D · FIG. 1 settlement"
      // `hold`: the scene starts on the pose of the still under it, then glides to the scroll position once it plays.
      live={{ load: loadSettlement, props: { progress, hold: SETTLEMENT_STILLS[SETTLEMENT_STATES[active]] }, loop: 'demand' }}
    />
  )
}

/** One of the four pre-rendered stills of FIG. 1, for phones, short windows and reduced motion. */
export function SettlementStill({ state, className, alt = '' }: { state: SettlementState; className?: string; alt?: string }) {
  return <Stage name={`settlement-${state}`} image={posterImage(`settlement-${state}`)} alt={alt} placeholder={`still · ${state}`} className={className} />
}

// FIG. 2 has a still for each of the four combinations of faces, so the Flip coin buttons work without WebGL too.
// Index: Ethereum tails adds 1, Solana tails adds 2.
const SPECIMEN_POSTERS = ['specimen-heads', 'specimen-eth-tails', 'specimen-sol-tails', 'specimen-tails'].map((name) => posterImage(name))

/**
 * FIG. 2. The parent owns the flipped state so its Flip buttons work with or without WebGL. Live, a coin turns over
 * on a spring and can be dragged; otherwise the stills cross-fade. Decorative: the plate's caption and designations
 * say what it shows.
 */
export function SpecimenStage({ flipped, onFlippedChange, className }: { flipped: FlippedCoins; onFlippedChange?: (next: FlippedCoins) => void; className?: string }) {
  const reduced = useReducedMotion() ?? false
  const active = (flipped.ethereum ? 1 : 0) + (flipped.solana ? 2 : 0)
  return (
    <Stage
      name="specimen"
      // Vertical swipes over the plate scroll the page; only sideways drags turn a coin.
      className={cn('touch-pan-y', className)}
      stills={{ images: SPECIMEN_POSTERS, active, fadeMs: reduced ? 0 : STILL_FADE_MS }}
      placeholder="3D · FIG. 2 specimen"
      live={{ load: loadSpecimen, props: { flipped, onFlippedChange }, loop: 'demand', interactive: true }}
    />
  )
}

/** The pre-rendered closing image (decorative, empty alt). */
export function ClosingStill({ className }: { className?: string }) {
  return (
    <Stage
      name="closing"
      className={className}
      // Phones get the 4:3 crop; from 768px the 21:9 frame. Anchored to the right and bottom of its box.
      image={posterImage('closing-phone')}
      wide={{ media: '(min-width: 768px)', image: posterImage('closing-wide') }}
      alt=""
      position="right bottom"
      placeholder="still · closing"
    />
  )
}

/** True when this visitor gets live WebGL (capable desktop, no reduced motion). Sections may adapt layout. */
export function useLive3D(): boolean {
  return useLiveAllowed()
}
