import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { motionValue } from 'motion/react'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { CANVAS_GL, StudioRig } from './models'
import { SETTLEMENT_STILLS } from './scenes/choreography'
import { ClosingScene } from './scenes/ClosingScene'
import { HeroScene, HERO_FRAME } from './scenes/HeroScene'
import { SettlementScene } from './scenes/SettlementScene'
import { SpecimenScene } from './scenes/SpecimenScene'

// Development only: the poster studio. Every 3D stage shows a poster until (and unless) its live canvas takes over,
// so each poster must be exactly the scene's pose at time zero, on a transparent background. This page renders one
// named shot at a time, alone, for scripts/render-posters.mjs to photograph:
//   /__preview?c=three/Posters                                  the list of shots (also window.__posterShots)
//   /__preview?c=three/Posters&shot=hero&w=1040&h=800           one shot, w x h CSS px (defaults from the registry)
// The script sets the device pixel ratio (1 and 2) and waits for <html data-poster-ready="1">.
//
// Adding a poster is one line in SHOTS; the stages find the rendered files by name (stage/posters.ts).

interface Shot {
  /** Size of the 1x poster in CSS px (the 2x file is twice that). Must have the aspect the stage's box expects. */
  w: number
  h: number
  /**
   * The scene in its exact pose. Scenes hold their time-zero pose when not playing. `look` is for look-dev only
   * (never used by the render script): the page's own query, e.g. &t=9.5 to see the hero at another moment.
   */
  scene: (look: URLSearchParams) => ReactNode
}

/** A number from the look-dev query, if given. */
const lookNum = (look: URLSearchParams, key: string) => (look.has(key) ? Number(look.get(key)) : undefined)

/** A FIG. 1 still: the settlement scene posed at progress p (look-dev: &p= shows another value). */
const settlement = (p: number): Shot => ({
  w: 768,
  h: 504,
  scene: (look) => <SettlementScene progress={motionValue(lookNum(look, 'p') ?? p)} immediate />,
})

/** A FIG. 2 still: each handled coin on heads (false) or tails (true). */
const specimen = (ethereum: boolean, solana: boolean): Shot => ({ w: 570, h: 404, scene: () => <SpecimenScene flipped={{ ethereum, solana }} immediate /> })

/** Every poster, by file name. */
export const SHOTS: Record<string, Shot> = {
  // Hero: the desktop composition (any box shows it whole), and the 4:3 frame for tablets and phones.
  hero: { w: Math.round(800 * HERO_FRAME.aspect), h: 800, scene: (look) => <HeroScene time={lookNum(look, 't')} scrolled={lookNum(look, 'scroll')} /> },
  'hero-phone': { w: 640, h: 480, scene: () => <HeroScene /> },
  // Closing band: the 21:9 frame, and its 4:3 crop for phones.
  'closing-wide': { w: 1260, h: 540, scene: () => <ClosingScene crop="wide" /> },
  'closing-phone': { w: 640, h: 480, scene: () => <ClosingScene crop="phone" /> },
  // FIG. 1: the four states, at the same progress values as the HTML tags over them (SETTLEMENT_STILLS).
  'settlement-start': settlement(SETTLEMENT_STILLS.start),
  'settlement-locked': settlement(SETTLEMENT_STILLS.locked),
  'settlement-delivered': settlement(SETTLEMENT_STILLS.delivered),
  'settlement-paid': settlement(SETTLEMENT_STILLS.paid),
  // FIG. 2: every combination of faces, so both Flip coin buttons work over stills too.
  'specimen-heads': specimen(false, false),
  'specimen-eth-tails': specimen(true, false),
  'specimen-sol-tails': specimen(false, true),
  'specimen-tails': specimen(true, true),
}

/** The registry as plain data, for the render script. */
const LIST = Object.entries(SHOTS).map(([name, { w, h }]) => ({ name, w, h }))

/** How many frames to draw before the picture counts as final (the studio bakes on the first). */
const SETTLE_FRAMES = 4

/** Draws a few frames on demand, then marks the page ready for the camera. */
function Ready() {
  const invalidate = useThree((state) => state.invalidate)
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    // Asked for on the next tick: a request made from inside the frame loop is dropped when the loop goes idle.
    if (frames.current < SETTLE_FRAMES) requestAnimationFrame(() => invalidate())
    else requestAnimationFrame(() => { document.documentElement.dataset.posterReady = '1' })
  })
  return null
}

/** A page with nothing but the transparent canvas: no page colour behind it, so the screenshot keeps its alpha. */
function useTransparentPage() {
  useEffect(() => {
    const els = [document.documentElement, document.body, document.getElementById('root')].filter((el) => el !== null)
    const before = els.map((el) => el.style.background)
    for (const el of els) el.style.background = 'transparent'
    return () => els.forEach((el, i) => { el.style.background = before[i] })
  }, [])
}

function ShotCanvas({ shot, w, h, look }: { shot: Shot; w: number; h: number; look: URLSearchParams }) {
  useTransparentPage()
  return (
    <div style={{ position: 'fixed', left: 0, top: 0, width: w, height: h }} data-poster-canvas>
      {/* The same canvas set-up as a live stage (stage/LiveCanvas.tsx), at the device's own pixel ratio. */}
      <Canvas gl={CANVAS_GL} dpr={window.devicePixelRatio || 1} frameloop="demand" resize={{ scroll: false }} aria-hidden>
        <StudioRig />
        {shot.scene(look)}
        <Ready />
      </Canvas>
    </div>
  )
}

export default function Posters() {
  const q = useMemo(() => new URLSearchParams(window.location.search), [])
  const name = q.get('shot')
  useEffect(() => {
    ;(window as Window & { __posterShots?: typeof LIST }).__posterShots = LIST
  }, [])

  const shot = name ? SHOTS[name] : undefined
  if (shot) {
    const size = (key: string, fallback: number) => { const v = Number(q.get(key)); return v > 0 ? v : fallback }
    return <ShotCanvas shot={shot} w={size('w', shot.w)} h={size('h', shot.h)} look={q} />
  }
  return (
    <div className="p-8 font-mono text-[13px] text-ink-2">
      <p className="text-ink">{name ? `Unknown shot "${name}".` : 'Posters'} Render all with: node scripts/render-posters.mjs</p>
      <ul className="mt-4 space-y-1">
        {LIST.map((s) => (
          <li key={s.name}>
            <a className="underline" href={`?c=three/Posters&shot=${s.name}&w=${s.w}&h=${s.h}`}>{s.name}</a> {s.w} x {s.h}
          </li>
        ))}
      </ul>
    </div>
  )
}
