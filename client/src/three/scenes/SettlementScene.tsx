import { ContactShadows, OrthographicCamera } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import type { MotionValue } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { EscrowStand, FeeChip, UsdtCoin, stripColor } from '../models'
import type { StageSceneProps } from '../stage/Stage'
import { SETTLEMENT, SETTLEMENT_CAMERA, settlementPose, type Pose, type SettlementPose } from './choreography'

// FIG. 1, the settlement diagram: an orthographic table-top with two ruled lanes, the escrow stand on the Ethereum
// lane, the user's coin and the trader's coin. Everything it shows is a pure function of one damped number, the
// scroll progress, so scrolling back plays it backwards and stopping holds the pose. It draws nothing while the
// number is still (the stage renders it on demand).

/** Damping of the scroll progress (THREE.MathUtils.damp), so wheel steps look continuous. */
const LAMBDA = 8
/** The colour of every drawn rule on the desk: lanes, ticks and parking rings. */
const RULE = '#454D49'

/** The lanes, their ruler ticks and the four parking rings, as one flat unlit mesh. */
function deskRules() {
  const { laneLength, laneZ, you, trader } = SETTLEMENT
  const positions: number[] = []
  // A flat quad on the desk, centred at (x, z), w along X and d along Z.
  const quad = (x: number, z: number, w: number, d: number) => {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2
    positions.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0)
  }
  for (const z of [laneZ.ethereum, laneZ.solana]) {
    quad(0, z, laneLength, 0.022)
    // A tick every 0.5 units, every second one longer, as on the page's tick ruler.
    for (let i = -7; i <= 7; i++) quad(i * 0.5, z, 0.014, i % 2 === 0 ? 0.14 : 0.08)
  }
  const rules = new THREE.BufferGeometry()
  rules.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))

  const ring = new THREE.RingGeometry(0.86, 0.875, 128).rotateX(-Math.PI / 2)
  const parts = [rules]
  for (const z of [laneZ.ethereum, laneZ.solana]) for (const x of [you, trader]) parts.push(ring.clone().translate(x, 0, z))
  ring.dispose()
  // Merge by hand (positions only): one draw call for every line on the desk.
  const merged = new THREE.BufferGeometry()
  const all: number[] = []
  for (const g of parts) {
    const flat = g.index ? g.toNonIndexed() : g
    all.push(...(flat.getAttribute('position').array as Float32Array))
    if (flat !== g) flat.dispose()
    g.dispose()
  }
  merged.setAttribute('position', new THREE.Float32BufferAttribute(all, 3))
  merged.translate(0, 0.001, 0)
  return merged
}

function applyPose(object: THREE.Object3D | null, pose: Pose) {
  if (!object) return
  object.position.set(...pose.position)
  object.rotation.set(pose.rotation[0], pose.rotation[1], pose.rotation[2], 'YXZ')
  object.scale.setScalar(pose.scale)
  object.visible = pose.visible
}

export interface SettlementSceneProps extends Partial<StageSceneProps> {
  progress: MotionValue<number>
  /** Jump to the pose instead of damping towards it (posters). */
  immediate?: boolean
  /**
   * The progress of the poster the stage is showing. Until `playing` turns true the scene holds exactly that pose, so
   * the canvas fades in over an identical picture; then it glides (damped) to the real scroll position.
   */
  hold?: number
}

/** FIG. 1. `progress` 0..1 is scroll progress through the steps; the scene damps it unless `immediate`. */
export function SettlementScene({ progress, immediate = false, hold, playing }: SettlementSceneProps) {
  const invalidate = useThree((state) => state.invalidate)
  const width = useThree((state) => state.size.width)
  const user = useRef<THREE.Group>(null)
  const trader = useRef<THREE.Group>(null)
  const chip = useRef<THREE.Group>(null)
  const stand = useRef<THREE.Group>(null)
  const holding = playing === false && hold !== undefined
  // What the scene is heading for: the poster's pose while holding, otherwise the scroll position.
  const target = () => clamp(holding ? hold : progress.get())
  // `shown` is the damped progress on screen; `applied` the value the objects were last posed at.
  const motion = useRef({ shown: target(), applied: Number.NaN })

  const rules = useMemo(() => deskRules(), [])
  const ruleMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: RULE, toneMapped: false }), [])
  useEffect(() => () => { rules.dispose(); ruleMaterial.dispose() }, [rules, ruleMaterial])

  const pose = (pose: SettlementPose) => {
    applyPose(user.current, pose.user)
    applyPose(trader.current, pose.trader)
    applyPose(chip.current, pose.chip)
    const strip = stand.current?.getObjectByName('strip')
    if (strip instanceof THREE.Mesh && strip.material instanceof THREE.MeshStandardMaterial) stripColor(pose.locked, strip.material.color)
  }

  // Pose before the first frame, so the first picture is already right.
  useLayoutEffect(() => {
    const m = motion.current
    if (immediate || holding) m.shown = target()
    pose(settlementPose(m.shown))
    m.applied = m.shown
    invalidate()
  })

  // Every change of progress asks for a frame; the frame loop then damps towards it.
  useEffect(() => progress.on('change', () => invalidate()), [progress, invalidate])

  useFrame((_, delta) => {
    const m = motion.current
    const goal = target()
    if (immediate || holding) m.shown = goal
    else {
      // A frame after a long idle reports a large delta: cap it so the first step of a new scroll is still eased.
      m.shown = THREE.MathUtils.damp(m.shown, goal, LAMBDA, Math.min(delta, 1 / 20))
      if (Math.abs(m.shown - goal) < 1e-4) m.shown = goal
    }
    if (m.shown !== m.applied) {
      pose(settlementPose(m.shown))
      m.applied = m.shown
    }
    if (m.shown !== goal) invalidate()
  })

  const { elevation, distance, frustumWidth } = SETTLEMENT_CAMERA
  return (
    <>
      <OrthographicCamera
        makeDefault
        position={[0, distance * Math.sin(elevation), distance * Math.cos(elevation)]}
        rotation={[-elevation, 0, 0]}
        zoom={width / frustumWidth}
        near={0.1}
        far={60}
      />
      <mesh geometry={rules} material={ruleMaterial} />
      <ContactShadows position={[0, -0.002, 0]} scale={[9.4, 6]} resolution={512} blur={2.4} opacity={0.6} far={3} />
      <group ref={stand} position={SETTLEMENT.stand} name="stand">
        <EscrowStand locked={0} />
      </group>
      <group ref={user} name="coin-user">
        <UsdtCoin chain="ethereum" />
      </group>
      <group ref={trader} name="coin-trader">
        <UsdtCoin chain="solana" />
      </group>
      <group ref={chip} name="fee-chip">
        <FeeChip />
      </group>
    </>
  )
}

function clamp(p: number) {
  return Number.isFinite(p) ? THREE.MathUtils.clamp(p, 0, 1) : 0
}
