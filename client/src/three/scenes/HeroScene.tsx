import { ContactShadows } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { UsdtCoin, type Chain } from '../models'
import type { StageSceneProps } from '../stage/Stage'
import { ContactLine } from './ContactLine'
import { cubicBezier } from './easing'
import { FramedCamera, type Vec3 } from './FramedCamera'

// The hero still life (05-3d.md, Choreography): three USDT coins standing on the desk under a long lens. The nearest
// shows its heads (the Tether mark, with the Ethereum inlay); behind it the left coin shows its Ethereum reverse and
// the right coin its Solana reverse. Every motion is a function of the scene's own clock, which starts at zero when
// the canvas takes over from the poster, so the first frame is the poster:
//   - one light sweep: the studio turns 0.6 sin(pi t / 1.8) rad over 1.8 s, ending where it began;
//   - idle: each coin sways about its vertical axis, a sine from zero phase;
//   - every 16 s one rear coin turns over in 1.4 s, shows its Tether side for 3 s and turns back (they take turns):
//     the page's way of saying that every coin is USDT;
//   - the pointer over the hero turns the studio (so highlights follow the hand) and tips the group very slightly;
//   - the hero's own scroll progress turns every coin up to 0.6 rad further from the camera and lifts the group.
// At rest and in the idle sway every polished face stays within about 35 degrees of the camera (a mirror-polished
// emblem turned past about 60 degrees reflects the dark part of the studio and goes black); only the scroll turn, as
// the hero leaves the window, takes the faces further. The first flip comes 8 s after the hand-over.

/** The camera: vertical field of view (at the composition's own aspect), position and aim. */
export const HERO_CAMERA = { fov: 26, position: [0, 1.55, 11.2] as Vec3, target: [0, 0.95, 0] as Vec3 } as const

/**
 * The composition's frame: its aspect (width / height) and a lens shift that centres it. The spec's coins sit a little
 * right of the camera's aim, so the frame is moved right (as a shift lens would, without turning the camera) until the
 * group has the same margin, 5.5% of the frame, on both sides; at the same width the coins' sways and flips stay
 * inside their rest silhouettes. The posters are rendered at this aspect and any stage box shows the frame whole
 * (object-fit: contain, centred), so the live canvas and the poster agree at every window size.
 */
export const HERO_FRAME = { aspect: 1.25, shift: [0.0335, 0] as const }

interface CoinSpec {
  chain: Chain
  position: Vec3
  scale: number
  /** Rotation about the vertical axis at rest. Heads faces the camera at 0, tails at PI. */
  yaw: number
  /** Idle sway: amplitude (rad) and period (s). */
  sway: readonly [number, number]
  /** Which way "further from the camera" is for this coin's visible face, for the scroll turn. */
  away: 1 | -1
  /** Rear coins only: their turn in the flip rota (0 first) and which way they spin over. */
  flip?: { turn: 0 | 1; direction: 1 | -1 }
}

// Positions and rotations from the spec. The front coin is 1.18 times the others; it stands on the desk, so its centre
// is at its radius (1.18) rather than the 1.0 the spec wrote for all three.
const COINS: readonly CoinSpec[] = [
  { chain: 'ethereum', position: [0.15, 1.18, 1.1], scale: 1.18, yaw: -0.3, sway: [0.1, 11], away: -1 },
  { chain: 'ethereum', position: [-1.85, 1, -0.9], scale: 1, yaw: Math.PI + 0.42, sway: [0.14, 13], away: 1, flip: { turn: 0, direction: -1 } },
  { chain: 'solana', position: [2.15, 1, -0.35], scale: 1, yaw: Math.PI - 0.38, sway: [0.12, 9], away: -1, flip: { turn: 1, direction: 1 } },
]

/** The light sweep at hand-over: amplitude (rad) and length (s). */
const SWEEP = { amount: 0.6, seconds: 1.8 }
/** The flip rota: first flip, interval between flips, time to turn over, time held on the Tether side (s). */
const FLIP = { first: 8, every: 16, turn: 1.4, hold: 3 }
const flipEase = cubicBezier(0.3, 0, 0.1, 1)
/** Pointer response: studio turn and group tilt (rad) at the edge of the hero, and the damping. */
const POINTER = { light: 0.35, yaw: 0.05, pitch: 0.03, lambda: 3 }
/** Scroll response: extra turn of every coin (rad) and lift of the group when the hero has left the window. */
const SCROLL = { turn: 0.6, lift: 0.4, lambda: 6 }

/** How far (0 to 1) a rear coin has turned over at time t. Coins take turns, one flip every FLIP.every seconds. */
function flipAmount(t: number, turn: 0 | 1) {
  if (t < FLIP.first) return 0
  const k = Math.floor((t - FLIP.first) / FLIP.every)
  if (k % 2 !== turn) return 0
  const local = t - FLIP.first - k * FLIP.every
  if (local < FLIP.turn) return flipEase(local / FLIP.turn)
  if (local < FLIP.turn + FLIP.hold) return 1
  if (local < 2 * FLIP.turn + FLIP.hold) return 1 - flipEase((local - FLIP.turn - FLIP.hold) / FLIP.turn)
  return 0
}

/** The pointer over `target`, from -1 to 1 on each axis (0 when it leaves). Mouse and pen only: touch is scrolling. */
function usePointer(target: RefObject<HTMLElement | null> | undefined, enabled: boolean) {
  const pointer = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const el = target?.current
    if (!enabled || !el) return
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const r = el.getBoundingClientRect()
      pointer.current.x = THREE.MathUtils.clamp(((event.clientX - r.left) / r.width) * 2 - 1, -1, 1)
      pointer.current.y = THREE.MathUtils.clamp(((event.clientY - r.top) / r.height) * 2 - 1, -1, 1)
    }
    const leave = () => { pointer.current.x = 0; pointer.current.y = 0 }
    el.addEventListener('pointermove', move, { passive: true })
    el.addEventListener('pointerleave', leave, { passive: true })
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      leave()
    }
  }, [target, enabled])
  return pointer
}

/** How far the page has scrolled past `target`: 0 at the top of the page, 1 once its bottom edge has left the window. */
function useScrollProgress(target: RefObject<HTMLElement | null> | undefined, fallback: HTMLElement, enabled: boolean) {
  const progress = useRef(0)
  useEffect(() => {
    const el = target?.current ?? fallback
    if (!enabled) return
    const update = () => {
      const bottom = el.getBoundingClientRect().bottom + window.scrollY
      progress.current = bottom > 0 ? THREE.MathUtils.clamp(window.scrollY / bottom, 0, 1) : 0
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [target, fallback, enabled])
  return progress
}

/** One standing coin: it turns inside its own group (the ref), together with the contact line under its edge. */
function HeroCoin({ spec, ref }: { spec: CoinSpec; ref: RefObject<THREE.Group | null> }) {
  return (
    <group ref={ref} position={spec.position} rotation-y={spec.yaw}>
      <UsdtCoin chain={spec.chain} scale={spec.scale} />
      <ContactLine radius={spec.scale} />
    </group>
  )
}

export interface HeroSceneProps extends Partial<StageSceneProps> {
  /** The hero section: the pointer is tracked over it and its scroll progress turns the coins. */
  pointerTarget?: RefObject<HTMLElement | null>
  /** Look-dev only: show the pose at this time (s) instead of running the clock (pointer and scroll ignored). */
  time?: number
  /** Look-dev only: the hero's scroll progress (0 to 1) to show with `time`. */
  scrolled?: number
}

/** The hero still life. `playing` false holds the time-zero pose, which is exactly the poster. */
export function HeroScene({ pointerTarget, playing = false, time, scrolled = 0 }: HeroSceneProps) {
  const group = useRef<THREE.Group>(null)
  const front = useRef<THREE.Group>(null)
  const left = useRef<THREE.Group>(null)
  const right = useRef<THREE.Group>(null)
  const canvas = useThree((state) => state.gl.domElement)
  const pointer = usePointer(pointerTarget, playing)
  const scroll = useScrollProgress(pointerTarget, canvas, playing)
  // The scene's own clock and its damped inputs. Time only runs while frames are drawn, so a pause off-screen
  // resumes where it stopped instead of jumping.
  const motion = useRef({ t: 0, x: 0, y: 0, scroll: 0 })

  useFrame((state, delta) => {
    const m = motion.current
    const dt = Math.min(delta, 0.1)
    if (playing) m.t += dt
    const t = time ?? m.t

    const sweep = t < SWEEP.seconds ? SWEEP.amount * Math.sin((Math.PI * t) / SWEEP.seconds) : 0
    // The pointer joins after the sweep, so the sweep starts and ends exactly on the poster's lighting.
    const engaged = playing && time === undefined && t >= SWEEP.seconds
    m.x = THREE.MathUtils.damp(m.x, engaged ? pointer.current.x : 0, POINTER.lambda, dt)
    m.y = THREE.MathUtils.damp(m.y, engaged ? pointer.current.y : 0, POINTER.lambda, dt)
    m.scroll = time !== undefined ? scrolled : THREE.MathUtils.damp(m.scroll, playing ? scroll.current : 0, SCROLL.lambda, dt)

    state.scene.environmentRotation.y = sweep + POINTER.light * m.x
    if (group.current) {
      group.current.rotation.set(POINTER.pitch * m.y, POINTER.yaw * m.x, 0)
      group.current.position.y = SCROLL.lift * m.scroll
    }
    ;[front, left, right].forEach((ref, i) => {
      const coin = ref.current, spec = COINS[i]
      if (!coin) return
      const sway = spec.sway[0] * Math.sin((2 * Math.PI * t) / spec.sway[1])
      const flip = spec.flip ? spec.flip.direction * Math.PI * flipAmount(t, spec.flip.turn) : 0
      coin.rotation.y = spec.yaw + sway + flip + spec.away * SCROLL.turn * m.scroll
    })
  })

  return (
    <>
      <FramedCamera fov={HERO_CAMERA.fov} frame={HERO_FRAME.aspect} shift={HERO_FRAME.shift} position={HERO_CAMERA.position} target={HERO_CAMERA.target} />
      <group ref={group}>
        <HeroCoin ref={front} spec={COINS[0]} />
        <HeroCoin ref={left} spec={COINS[1]} />
        <HeroCoin ref={right} spec={COINS[2]} />
        <ContactShadows position-y={0} scale={12} blur={2.6} opacity={0.6} far={2.2} resolution={512} />
      </group>
    </>
  )
}
