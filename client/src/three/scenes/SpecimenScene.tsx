import { ContactShadows, PerspectiveCamera, RoundedBox } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BtcCoin, PEDESTAL, Pedestal, UsdtCoin, type Chain } from '../models'
import type { StageSceneProps } from '../stage/Stage'
import { SPECIMEN_LAYOUT, showsTails, stepSpring } from './choreography'

// FIG. 2, the specimen plate: the two coins the desk handles, standing in pedestals and seen square on like a
// museum specimen, and the Bitcoin coin it does not handle, leaning against a steel block beside them. A handled
// coin turns over when its `flipped` value changes, and can be spun by dragging it sideways; it then settles on the
// nearer face and reports that face. Frames are drawn only while something moves.

export interface FlippedCoins { ethereum: boolean; solana: boolean }

/** Below this angular speed (rad/s) a released coin stops coasting and the flip spring takes it to the nearer face. */
const SETTLE_SPEED = 2.6
/** How quickly a coasting coin loses speed (1/s). */
const FRICTION = 2.2

// The canvas belongs to the stage; the scene only sets these two style properties on it.
const setCursor = (canvas: HTMLElement, cursor: string) => canvas.style.setProperty('cursor', cursor)
const setTouchAction = (canvas: HTMLElement, value: string) => canvas.style.setProperty('touch-action', value)

interface Spin {
  angle: number
  velocity: number
  /** The face the spring is taking the coin to (a multiple of PI). */
  target: number
  mode: 'rest' | 'spring' | 'drag' | 'coast'
  /** Last pointer x and time while dragging. */
  lastX: number
  lastT: number
}

/** One handled coin in its pedestal: turns on a spring, spins when dragged. */
function HandledCoin({ chain, flipped, immediate, onFace }: {
  chain: Chain
  flipped: boolean
  immediate: boolean
  /** Called when a drag leaves the coin on a face (true = tails). */
  onFace: (chain: Chain, tails: boolean) => void
}) {
  const invalidate = useThree((state) => state.invalidate)
  const gl = useThree((state) => state.gl)
  const width = useThree((state) => state.size.width)
  const turn = useRef<THREE.Group>(null)
  const spin = useRef<Spin>({ angle: flipped ? Math.PI : 0, velocity: 0, target: flipped ? Math.PI : 0, mode: 'rest', lastX: 0, lastT: 0 })
  const place = SPECIMEN_LAYOUT[chain]

  // A new `flipped` value turns the coin exactly half a turn, always the same way round, unless it already shows
  // that face (for example because the value came back from this coin's own drag report).
  useLayoutEffect(() => {
    const s = spin.current
    if (showsTails(s.target) !== flipped) {
      s.target += Math.PI
      if (s.mode !== 'drag') s.mode = 'spring'
    }
    if (immediate && s.mode !== 'drag') {
      s.angle = s.target
      s.velocity = 0
      s.mode = 'rest'
    }
    if (turn.current) turn.current.rotation.y = s.angle
    invalidate()
  }, [flipped, immediate, invalidate])

  useFrame((_, delta) => {
    const s = spin.current
    const dt = Math.min(delta, 1 / 20)
    if (s.mode === 'coast') {
      s.angle += s.velocity * dt
      s.velocity *= Math.exp(-FRICTION * dt)
      if (Math.abs(s.velocity) < SETTLE_SPEED) settle(s)
    } else if (s.mode === 'spring') {
      [s.angle, s.velocity] = stepSpring(s.angle, s.velocity, s.target, dt)
      if (Math.abs(s.angle - s.target) < 1e-4 && Math.abs(s.velocity) < 1e-3) {
        // Keep the numbers small: the angle only matters modulo a whole turn.
        const whole = Math.round(s.target / (2 * Math.PI)) * 2 * Math.PI
        s.target -= whole
        s.angle = s.target
        s.velocity = 0
        s.mode = 'rest'
      }
    }
    if (turn.current) turn.current.rotation.y = s.angle
    if (s.mode === 'spring' || s.mode === 'coast') invalidate()
  })

  function settle(s: Spin) {
    // Aim for the face nearest to where the coin would roll to on its own, and report it.
    s.target = Math.round((s.angle + s.velocity * 0.18) / Math.PI) * Math.PI
    s.mode = 'spring'
    onFace(chain, showsTails(s.target))
  }

  // Pixels of drag per radian: the coin's face follows the pointer (its radius on screen, about 10.7% of the width).
  const pxPerRadian = Math.max(40, width * 0.107)

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    const s = spin.current
    s.mode = 'drag'
    s.velocity = 0
    s.lastX = e.nativeEvent.clientX
    s.lastT = performance.now()
    setCursor(gl.domElement, 'grabbing')
  }
  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    const s = spin.current
    if (s.mode !== 'drag') return
    const now = performance.now(), x = e.nativeEvent.clientX
    const d = (x - s.lastX) / pxPerRadian
    s.angle += d
    const dt = Math.max(1, now - s.lastT) / 1000
    s.velocity = THREE.MathUtils.lerp(s.velocity, d / dt, 0.6)
    s.lastX = x
    s.lastT = now
    if (turn.current) turn.current.rotation.y = s.angle
    invalidate()
  }
  const release = (e: ThreeEvent<PointerEvent>) => {
    const s = spin.current
    if (s.mode !== 'drag') return
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
    // A pause before letting go means no throw.
    if (performance.now() - s.lastT > 80) s.velocity = 0
    setCursor(gl.domElement, 'grab')
    if (Math.abs(s.velocity) >= SETTLE_SPEED) s.mode = 'coast'
    else settle(s)
    invalidate()
  }

  return (
    <group position={place.position} rotation-y={place.yaw}>
      <Pedestal />
      <group
        ref={turn}
        name={`coin-${chain}`}
        position-y={PEDESTAL.seatY + 1}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onPointerOver={() => { if (spin.current.mode !== 'drag') setCursor(gl.domElement, 'grab') }}
        onPointerOut={() => { if (spin.current.mode !== 'drag') setCursor(gl.domElement, '') }}
      >
        <UsdtCoin chain={chain} />
      </group>
    </group>
  )
}

export interface SpecimenSceneProps extends Partial<StageSceneProps> {
  flipped: FlippedCoins
  onFlippedChange?: (next: FlippedCoins) => void
  /** Jump to the pose instead of animating (posters). */
  immediate?: boolean
}

/**
 * FIG. 2. Two USDT coins in pedestals plus the Bitcoin coin, which neither flips nor drags (amendment 2). Until the
 * stage says `playing` (the canvas has taken over from the poster) a change of `flipped` jumps instead of turning,
 * exactly as the poster under the fading-in canvas swaps to the matching still.
 */
export function SpecimenScene({ flipped, onFlippedChange, immediate: jump = false, playing }: SpecimenSceneProps) {
  const immediate = jump || playing === false
  const gl = useThree((state) => state.gl)
  // The latest props, read when a drag reports a face (so a report never carries a stale value for the other coin).
  const latest = useRef({ flipped, onFlippedChange })
  useLayoutEffect(() => { latest.current = { flipped, onFlippedChange } })

  // Horizontal drags turn coins; vertical swipes still scroll the page on touch screens.
  useEffect(() => {
    const canvas = gl.domElement
    const before = canvas.style.touchAction
    setTouchAction(canvas, 'pan-y')
    return () => { setTouchAction(canvas, before); setCursor(canvas, '') }
  }, [gl])

  const onFace = useMemo(() => (chain: Chain, tails: boolean) => {
    const { flipped: current, onFlippedChange: report } = latest.current
    if (current[chain] !== tails) report?.({ ...current, [chain]: tails })
  }, [])

  const { camera, bitcoin } = SPECIMEN_LAYOUT
  return (
    <>
      <PerspectiveCamera makeDefault position={camera.position} rotation={camera.rotation} fov={camera.fov} near={1} far={60} />
      <ContactShadows position={[0.4, 0, 0]} scale={[12, 5]} resolution={512} blur={2.4} opacity={0.6} far={3} />
      <HandledCoin chain="ethereum" flipped={flipped.ethereum} immediate={immediate} onFace={onFace} />
      <HandledCoin chain="solana" flipped={flipped.solana} immediate={immediate} onFace={onFace} />
      <group position={bitcoin.position} rotation-y={bitcoin.yaw} name="bitcoin">
        <BtcCoin position={bitcoin.coin.position} rotation={bitcoin.coin.rotation} scale={bitcoin.coin.scale} name="coin-bitcoin" />
        <RoundedBox args={bitcoin.block.size} radius={0.03} smoothness={4} position={bitcoin.block.position}>
          <meshStandardMaterial color="#7C8380" metalness={1} roughness={0.4} />
        </RoundedBox>
      </group>
    </>
  )
}
