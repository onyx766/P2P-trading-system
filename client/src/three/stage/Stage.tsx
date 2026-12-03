import { createElement, useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type RefObject } from 'react'
import { cn } from '@/lib/utils'
import { devRecord } from './dev'
import { afterLoadIdle, devSwitch, markFallback, override, probeWebGL2, useLiveAllowed } from './gate'
import type { LiveCanvasProps, StageFrameloop } from './LiveCanvas'
import type { PosterImage } from './posters'

// The machinery shared by every 3D stage. A stage is a box that always holds its poster: an <img> sized to the box,
// so nothing shifts and no text waits for it. Only when live 3D is allowed (see gate.ts), and only once the box comes
// within one viewport, is a lazily imported canvas mounted over the poster. When the canvas has drawn its first
// frame (the same time-zero pose as the poster) it fades in over 400ms, the poster is hidden, and only then does the
// scene start to move, so the hand-over cannot be seen. This module stays light: three.js is only reached through
// the dynamic imports below.

/** How the canvas fades in over the poster (hero.md: 400ms). */
const FADE_MS = 400

export type StageLoop = 'always' | 'demand'

/** What every live scene receives from its stage, besides its own props. */
export interface StageSceneProps {
  /** False until the canvas has taken over from the poster; a scene holds its time-zero pose (the poster) until then. */
  playing: boolean
}

export interface StageLive<P extends object> {
  /** Loads the scene component (a dynamic import; it may pull in three.js). Keep it a stable, module-level function. */
  load: () => Promise<ComponentType<P & StageSceneProps>>
  /** The scene's own props. */
  props: P
  /** 'always' renders every frame while 10% of the stage is visible (idle motion); 'demand' only when the scene invalidates. */
  loop: StageLoop
  /** Lets the canvas receive pointer events (dragging a coin). Otherwise wheel and touch pass straight through. */
  interactive?: boolean
}

export interface StageProps<P extends object> {
  /** Short name, used for the dev-only frame counters (window.__stages[name]). */
  name: string
  /** The poster, from posterImage(). Missing (not rendered yet) shows a labelled placeholder box. */
  image?: PosterImage
  /** A second composition for windows matching `media`, such as the hero's desktop frame. */
  wide?: { media: string; image?: PosterImage }
  /** Text alternative of the picture; empty for a decorative stage. */
  alt?: string
  /** How the poster sits in the box. Posters are transparent, so 'contain' never shows bars. */
  fit?: 'contain' | 'cover'
  /** CSS object-position of the poster (default centre). */
  position?: string
  /** Above the fold: fetch the poster early and at high priority. */
  priority?: boolean
  /**
   * A set of posters of which one shows at a time, such as the four states of FIG. 1 or the faces of FIG. 2. Used
   * instead of `image` and `wide`. All are loaded with the stage, so a change of `active` cross-fades in `fadeMs`
   * (0 swaps instantly) without waiting for the network.
   */
  stills?: { images: (PosterImage | undefined)[]; active: number; fadeMs?: number }
  /** Label of the placeholder box shown until the poster exists. */
  placeholder: string
  /** The live scene. Without it the stage is a poster only. */
  live?: StageLive<P>
  className?: string
}

// The canvas module is shared by every stage, so it is requested once.
let canvasModule: Promise<ComponentType<LiveCanvasProps>> | undefined
const loadCanvas = () => (canvasModule ??= import('./LiveCanvas').then((m) => m.LiveCanvas))

interface Loaded<P extends object> {
  Canvas: ComponentType<LiveCanvasProps>
  Scene: ComponentType<P & StageSceneProps>
}

/** A labelled box of the right shape, for a stage whose poster has not been rendered yet. */
export function StagePlaceholder({ label, className }: { label: string; className?: string }) {
  return (
    <div className={cn('grid size-full min-h-40 place-items-center border border-dashed border-rule-strong font-mono text-[11px] uppercase tracking-[0.07em] text-ink-3', className)} aria-hidden>
      {label}
    </div>
  )
}

/** The poster image, with an optional second source for wide windows. */
function Poster({ image, wide, alt, fit, position, priority, hidden }: {
  image: PosterImage
  wide?: { media: string; image?: PosterImage }
  alt: string
  fit: 'contain' | 'cover'
  position?: string
  priority?: boolean
  hidden: boolean
}) {
  const img = (
    <img
      src={image.src}
      srcSet={image.srcSet}
      alt={alt}
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      draggable={false}
      className={cn('pointer-events-none absolute inset-0 size-full select-none', fit === 'cover' ? 'object-cover' : 'object-contain')}
      // Hidden with opacity (not visibility), so the text alternative stays available while the canvas shows.
      style={{ objectPosition: position, opacity: hidden ? 0 : 1 }}
    />
  )
  if (!wide?.image) return img
  return (
    <picture>
      <source media={wide.media} srcSet={wide.image.srcSet} />
      {img}
    </picture>
  )
}

/** A set of posters stacked in the box, the active one opaque. Only the active one carries the text alternative. */
function PosterSet({ images, active, fadeMs = 0, alt, fit, position, hidden }: {
  images: (PosterImage | undefined)[]
  active: number
  fadeMs?: number
  alt: string
  fit: 'contain' | 'cover'
  position?: string
  hidden: boolean
}) {
  return images.map((image, i) => image && (
    <img
      key={image.src}
      src={image.src}
      srcSet={image.srcSet}
      alt={i === active ? alt : ''}
      aria-hidden={i === active ? undefined : true}
      decoding="async"
      loading="lazy"
      draggable={false}
      className={cn('pointer-events-none absolute inset-0 size-full select-none', fit === 'cover' ? 'object-cover' : 'object-contain')}
      style={{
        objectPosition: position,
        opacity: hidden || i !== active ? 0 : 1,
        // Only the change between stills fades; the hand-over to the canvas is the canvas fading in over the poster.
        transition: fadeMs > 0 && !hidden ? `opacity ${fadeMs}ms cubic-bezier(0.2, 0, 0, 1)` : 'none',
      }}
    />
  ))
}

/** Whether the box has come within one viewport (once true, stays true) and whether it is visible enough to animate. */
function useViewport(ref: RefObject<HTMLDivElement | null>, enabled: boolean, minRatio: number) {
  const [armed, setArmed] = useState(false)
  const [inView, setInView] = useState(false)
  const [tabVisible, setTabVisible] = useState(() => document.visibilityState === 'visible')
  useEffect(() => {
    const box = ref.current
    if (!enabled || !box) return
    const near = new IntersectionObserver((entries) => {
      if (entries[entries.length - 1].isIntersecting) setArmed(true)
    }, { rootMargin: '100% 0px' })
    const view = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1]
      setInView(entry.isIntersecting && entry.intersectionRatio >= minRatio - 0.001)
    }, { threshold: minRatio > 0 ? [0, minRatio] : [0] })
    const onVisibility = () => setTabVisible(document.visibilityState === 'visible')
    near.observe(box)
    view.observe(box)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      near.disconnect()
      view.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [ref, enabled, minRatio])
  return { armed, visible: inView && tabVisible }
}

/** The canvas over the poster, from its first frame to its hand-over. Mounted only while live 3D is wanted. */
function LiveLayer<P extends object>({ name, loaded, live, visible, onCovered, onFailed }: {
  name: string
  loaded: Loaded<P>
  live: StageLive<P>
  visible: boolean
  onCovered: (covered: boolean) => void
  onFailed: () => void
}) {
  const [drawn, setDrawn] = useState(false)
  const [playing, setPlaying] = useState(false)

  // The first frame is drawn even off-screen, so shader compilation never happens mid-scroll. After that the canvas
  // draws only while visible: every frame for 'always', on request for 'demand', and nothing at all otherwise.
  const frameloop: StageFrameloop = !drawn ? 'demand' : visible ? live.loop : 'never'

  // Hand-over: once the canvas has faded in over the identical poster, hide the poster and let the scene move.
  useEffect(() => {
    if (!drawn) return
    const timer = window.setTimeout(() => {
      setPlaying(!devSwitch('3dhold'))
      onCovered(true)
    }, FADE_MS)
    return () => window.clearTimeout(timer)
  }, [drawn, onCovered])
  // A layout effect, so the poster is back in the same paint in which the canvas disappears.
  useLayoutEffect(() => () => onCovered(false), [onCovered])

  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(devRecord(name), { frameloop, playing })
  }, [name, frameloop, playing])

  const onFirstFrame = useCallback(() => setDrawn(true), [])
  const onFallback = useCallback(() => {
    // Under ?3d=live nothing is remembered: only this stage returns to its poster (a lost context draws nothing).
    if (override() === 'live') onFailed()
    else markFallback()
  }, [onFailed])

  const { Canvas, Scene } = loaded
  return (
    <div
      className="absolute inset-0"
      style={{ opacity: drawn ? 1 : 0, transition: `opacity ${FADE_MS}ms cubic-bezier(0.2, 0, 0, 1)` }}
      aria-hidden
    >
      <Canvas
        name={name}
        frameloop={frameloop}
        interactive={live.interactive ?? false}
        guard={override() !== 'live'}
        onFirstFrame={onFirstFrame}
        onFallback={onFallback}
      >
        {createElement(Scene, { ...live.props, playing })}
      </Canvas>
    </div>
  )
}

/** A 3D stage: the poster as the base layer, and the live canvas over it on capable devices. Fills its parent box. */
export function Stage<P extends object>({ name, image, wide, alt = '', fit = 'contain', position, priority, stills, placeholder, live, className }: StageProps<P>) {
  const allowed = useLiveAllowed() && live !== undefined
  const boxRef = useRef<HTMLDivElement>(null)
  const { armed, visible } = useViewport(boxRef, allowed, live?.loop === 'always' ? 0.1 : 0)
  const [loaded, setLoaded] = useState<Loaded<P> | null>(null)
  const [covered, setCovered] = useState(false)
  const [failed, setFailed] = useState(false)

  // The 3D code is requested once the window has loaded and the browser is idle, never with the page itself.
  const load = live?.load
  useEffect(() => {
    if (!allowed || !load) return
    let alive = true
    afterLoadIdle()
      .then(() => (probeWebGL2() ? Promise.all([loadCanvas(), load()]) : null))
      .then((modules) => { if (alive && modules) setLoaded({ Canvas: modules[0], Scene: modules[1] }) })
      // A chunk that fails to load leaves the poster in place, which is a complete page on its own.
      .catch(() => {})
    return () => { alive = false }
  }, [allowed, load])

  const onFailed = useCallback(() => setFailed(true), [])
  const base = image ?? wide?.image
  const mountCanvas = allowed && armed && loaded !== null && !failed && live !== undefined
  const hidden = mountCanvas && covered

  let poster
  if (stills) {
    poster = stills.images[stills.active]
      ? <PosterSet images={stills.images} active={stills.active} fadeMs={stills.fadeMs} alt={alt} fit={fit} position={position} hidden={hidden} />
      : <StagePlaceholder label={placeholder} />
  } else if (base) {
    poster = <Poster image={base} wide={image ? wide : undefined} alt={alt} fit={fit} position={position} priority={priority} hidden={hidden} />
  } else {
    poster = <StagePlaceholder label={placeholder} />
  }

  return (
    <div ref={boxRef} className={cn('relative size-full', className)} data-stage={name} data-live={mountCanvas || undefined}>
      {poster}
      {mountCanvas && <LiveLayer name={name} loaded={loaded} live={live} visible={visible} onCovered={setCovered} onFailed={onFailed} />}
    </div>
  )
}
