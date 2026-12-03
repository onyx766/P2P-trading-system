import { ContactShadows } from '@react-three/drei'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { BlankCoin, BtcCoin, COIN, UsdtCoin } from '../models'
import { ContactLine, VIEW_LAYER } from './ContactLine'
import { FramedCamera, type FrameCrop, type Vec3 } from './FramedCamera'

// The closing band's still (open-ticket.md, 05-3d.md): the same coin models shot low across the desk. Never live; it
// exists only as the pre-rendered posters closing-wide (21:9) and closing-phone (4:3), two crops of one frame.
//   - foreground: a USDT coin lying heads-up, close to the lens, a strip of studio light along its reeded edge;
//   - behind it, standing: the Ethereum-reverse and the Solana-reverse coins;
//   - beyond, in the shadow: unmarked steel blanks, a short stack of three and one standing;
//   - at the very back: the Bitcoin coin (amendment 2), turned 40 degrees away, at about a third of the exposure,
//     cropped by the right edge of the frame and never labelled. The desk does not handle Bitcoin; the caption says so.
// The text sits over the left third of the band, so the coins keep to the right two thirds of the frame.

/** The composition's own aspect (21:9). */
export const CLOSING_FRAME = 21 / 9

const ELEVATION = THREE.MathUtils.degToRad(6)
const DISTANCE = 17.5
const TARGET: Vec3 = [0.75, 0.7, 0]
/** Low camera across the desk: elevation 6 degrees, vertical field of view 18 degrees. */
export const CLOSING_CAMERA = {
  fov: 18,
  target: TARGET,
  position: [TARGET[0], TARGET[1] + DISTANCE * Math.sin(ELEVATION), DISTANCE * Math.cos(ELEVATION)] as Vec3,
} as const

/** The two crops of the frame: the whole 21:9 frame, and the 4:3 part around the coins for phones. */
export const CLOSING_CROPS = {
  wide: undefined,
  phone: { x: 0.33, y: 0.08, w: (0.92 * (4 / 3)) / CLOSING_FRAME, h: 0.92 },
} as const satisfies Record<string, FrameCrop | undefined>

export type ClosingCrop = keyof typeof CLOSING_CROPS

const T = COIN.thickness

/** Lowers the exposure of everything inside it (a coin outside the key light). Poster-only, so cloning is fine. */
function Dimmed({ exposure, children }: { exposure: number; children: ReactNode }) {
  const group = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    const root = group.current
    if (!root) return
    const swapped: [THREE.Mesh, THREE.Material | THREE.Material[]][] = []
    const clones: THREE.Material[] = []
    const dim = (material: THREE.Material) => {
      const copy = material.clone()
      // For metal, the base colour is the reflection's colour, so scaling it scales everything the coin reflects.
      if (copy instanceof THREE.MeshStandardMaterial) copy.color.multiplyScalar(exposure)
      if (copy instanceof THREE.MeshPhysicalMaterial) copy.clearcoat *= exposure
      clones.push(copy)
      return copy
    }
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      swapped.push([object, object.material])
      object.material = Array.isArray(object.material) ? object.material.map(dim) : dim(object.material)
    })
    return () => {
      for (const [mesh, material] of swapped) mesh.material = material
      for (const copy of clones) copy.dispose()
    }
  }, [exposure])
  return <group ref={group}>{children}</group>
}

/** A short, slightly uneven stack of unmarked blanks lying flat. */
function BlankStack({ position }: { position: Vec3 }) {
  const layers: [number, number, number][] = [[0, 0, 0.2], [0.035, -0.02, 1.1], [-0.02, 0.03, 2.3]]
  return (
    <group position={position}>
      {layers.map(([x, z, spin], i) => (
        <BlankCoin key={i} position={[x, T / 2 + i * T, z]} rotation={[-Math.PI / 2, 0, spin]} />
      ))}
    </group>
  )
}

let poolMap: THREE.DataTexture | undefined
/** White with a soft elliptical alpha falloff (made once). */
function poolTexture() {
  if (!poolMap) {
    const size = 128, data = new Uint8Array(size * size * 4)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1, v = ((y + 0.5) / size) * 2 - 1
      const a = Math.exp(-3.2 * (u * u + v * v)) * Math.max(0, 1 - Math.max(Math.abs(u), Math.abs(v)) ** 6)
      data.set([255, 255, 255, Math.round(255 * a)], (y * size + x) * 4)
    }
    poolMap = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
    poolMap.magFilter = poolMap.minFilter = THREE.LinearFilter
    poolMap.needsUpdate = true
  }
  return poolMap
}

/**
 * A soft pool of light on the desk under the coins, fading to nothing well inside the frame, so the coins stand on a
 * surface instead of in empty black (the hero gets the same from a CSS gradient behind its canvas).
 */
function DeskPool({ position, size, color }: { position: Vec3; size: readonly [number, number]; color: string }) {
  const mesh = useRef<THREE.Mesh>(null)
  useLayoutEffect(() => { mesh.current?.layers.set(VIEW_LAYER) }, [])
  return (
    <mesh ref={mesh} position={position} rotation-x={-Math.PI / 2} renderOrder={-1}>
      <planeGeometry args={[size[0], size[1]]} />
      <meshBasicMaterial color={color} map={poolTexture()} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/** A coin standing on the desk, turned `yaw` about the vertical axis, with the dark contact under its edge. */
function Standing({ position, yaw, children }: { position: Vec3; yaw: number; children: ReactNode }) {
  return (
    <group position={position} rotation-y={yaw}>
      {children}
      <ContactLine />
    </group>
  )
}

/** The closing still, framed for one of its crops. */
export function ClosingScene({ crop = 'wide' }: { crop?: ClosingCrop }) {
  return (
    <>
      <FramedCamera fov={CLOSING_CAMERA.fov} frame={CLOSING_FRAME} position={CLOSING_CAMERA.position} target={CLOSING_CAMERA.target} crop={CLOSING_CROPS[crop]} />
      {/* The pool fades out inside whichever crop is being shot, so no crop ever has a hard edge on its sides. */}
      {crop === 'phone'
        ? <DeskPool position={[1.85, -0.002, 1.2]} size={[7.4, 15]} color="#1C201E" />
        : <DeskPool position={[2.4, -0.002, 1.2]} size={[24, 15]} color="#1C201E" />}
      {/* Foreground: lying heads-up close to the lens; the Tether mark reads the right way up from the camera. */}
      <UsdtCoin chain="ethereum" position={[1.85, T / 2, 6.4]} rotation={[-Math.PI / 2, 0, 0.1]} />
      {/* The two reverses, standing behind it. */}
      <Standing position={[0.95, 1, 0.55]} yaw={Math.PI + 0.3}><UsdtCoin chain="ethereum" /></Standing>
      <Standing position={[3.05, 1, -0.55]} yaw={Math.PI - 0.34}><UsdtCoin chain="solana" /></Standing>
      {/* Beyond, in the shadow: unmarked blanks. */}
      <Dimmed exposure={0.36}>
        <BlankStack position={[-0.75, 0, -2.7]} />
        <Standing position={[4.45, 1, -3.6]} yaw={-0.55}><BlankCoin /></Standing>
      </Dimmed>
      {/* At the back, turned away and underexposed, cut by the frame's right edge: the coin this desk does not handle. */}
      <Dimmed exposure={0.24}>
        <Standing position={[9.6, 1, -6.2]} yaw={-0.7}><BtcCoin /></Standing>
      </Dimmed>
      <ContactShadows position-y={0} scale={26} blur={2.4} opacity={0.6} far={2.2} resolution={1024} />
    </>
  )
}
