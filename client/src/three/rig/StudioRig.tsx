import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// The one lighting set-up every scene and every poster uses, so a coin looks the same wherever it appears.
// It is a photographer's table-top studio built from light cards (no HDRI, no files, no network), rendered once
// into the scene's environment map. It never becomes the visible background: the canvas stays transparent.
//
// Polished metal shows nothing but its surroundings, so the studio is designed as a picture to be reflected:
// broad soft cards in front and above (so a face turned to the camera reads as silver, not as a black hole),
// hard bright strips at the sides (the long highlights on reeds and chamfers), and deliberate darkness between
// and below them (the black lines that make an edge look machined).

/** Exposure the rig was balanced at. */
export const EXPOSURE = 1.05

/**
 * Renderer settings for <Canvas gl={...}>. Tone mapping has to be given here as well: without it the canvas
 * falls back to a filmic curve whenever it re-renders, and that bends the Tether green and the Solana gradient.
 */
export const CANVAS_GL = {
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
  toneMapping: THREE.NeutralToneMapping,
  toneMappingExposure: EXPOSURE,
} as const

// ---- Light-card maps: small generated textures (no files). A card that fades out like a real softbox, and a ----
// ---- painted backdrop, because a hard-edged white rectangle in a mirror is the signature of a CG render. ----

/** 0 at `from`, 1 at `to`, eased; `from` may be the larger of the two. */
const smooth = (from: number, to: number, x: number) => { const t = THREE.MathUtils.clamp((x - from) / (to - from), 0, 1); return t * t * (3 - 2 * t) }
const bump = (x: number, centre: number, width: number) => Math.exp(-(((x - centre) / width) ** 2))

function cardMap(w: number, h: number, value: (u: number, v: number) => number) {
  const data = new Uint16Array(w * h * 4), one = THREE.DataUtils.toHalfFloat(1)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const f = THREE.DataUtils.toHalfFloat(Math.max(0, value((x + 0.5) / w, (y + 0.5) / h)))
    data.set([f, f, f, one], (y * w + x) * 4)
  }
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

// The backdrop is a curved wall behind and beside the camera (a photographer's cyclorama), CYC_ARC degrees wide.
const CYC_RADIUS = 10, CYC_ARC = 236, CYC_BOTTOM = -18, CYC_TOP = 12

/**
 * What a face turned towards the viewer reflects, painted as (azimuth, elevation) seen from the middle of the set.
 * Vertically, from the top: the wall fading out overhead, the bright wall, a soft horizon, a dark line where the
 * table would end, then a dimmer fill card lying on the table in front of the subject. A polished face therefore
 * shows a gradient that slides as the coin tilts, and a coin seen from above (reflecting the table) is not a hole.
 * Horizontally: three pools of light with dimmer wall between them, so the reflection changes as a coin turns.
 */
function backdrop(u: number, v: number) {
  const azimuth = (u - 0.5) * CYC_ARC
  const elevation = THREE.MathUtils.radToDeg(Math.atan((CYC_BOTTOM + v * (CYC_TOP - CYC_BOTTOM)) / CYC_RADIUS))
  const sides = 1 - smooth(92, 116, Math.abs(azimuth))
  const pools = 0.32 + 0.56 * bump(azimuth, 0, 11) + 0.7 * bump(azimuth, -40, 12) + 0.56 * bump(azimuth, 43, 11)
  const wall = smooth(-12, 3, elevation) * (1 - 0.25 * smooth(8, 34, elevation)) * (1 - smooth(34, 49, elevation)) * pools
  const table = 0.42 * smooth(-17, -28, elevation) * (1 - 0.8 * smooth(-48, -60, elevation)) * (0.7 + 0.3 * bump(azimuth, 0, 45))
  return (0.035 + wall + table) * sides
}

let maps: { soft: THREE.DataTexture; strip: THREE.DataTexture; backdrop: THREE.DataTexture } | undefined
function cardMaps() {
  maps ??= {
    // A softbox: even in the middle, fading over the outer third.
    soft: cardMap(48, 48, (u, v) => smooth(0, 0.34, Math.min(u, 1 - u)) * smooth(0, 0.34, Math.min(v, 1 - v))),
    // A strip light: hard along its long edges, fading only at the two ends.
    strip: cardMap(16, 48, (u, v) => smooth(0, 0.1, Math.min(u, 1 - u)) * smooth(0, 0.2, Math.min(v, 1 - v))),
    backdrop: cardMap(320, 224, backdrop),
  }
  return maps
}

const CYC_ARGS: [number, number, number, number, number, boolean, number, number] = [CYC_RADIUS, CYC_RADIUS, CYC_TOP - CYC_BOTTOM, 96, 1, true, THREE.MathUtils.degToRad(-CYC_ARC / 2), THREE.MathUtils.degToRad(CYC_ARC)]
const CYC_COLOR = new THREE.Color('#F1F5F4')

/** The studio: light cards in the environment plus one hard glint light. Put exactly one in each canvas. */
export function StudioRig({ resolution = 256 }: { resolution?: number }) {
  // Cheap guard, in case a canvas was created without CANVAS_GL: checked on rendered frames only.
  useFrame(({ gl }) => {
    if (gl.toneMapping !== THREE.NeutralToneMapping) gl.toneMapping = THREE.NeutralToneMapping
    if (gl.toneMappingExposure !== EXPOSURE) gl.toneMappingExposure = EXPOSURE
  })
  const { soft, strip, backdrop: wall } = cardMaps()
  return (
    <>
      <Environment resolution={resolution} frames={1}>
        {/* Near-black walls, so polished metal has deep blacks to reflect. */}
        <color attach="background" args={['#050606']} />
        {/* The backdrop behind the camera: what a face turned to the viewer reflects. */}
        <mesh position-y={(CYC_TOP + CYC_BOTTOM) / 2}>
          <cylinderGeometry args={CYC_ARGS} />
          <meshBasicMaterial map={wall} color={CYC_COLOR} toneMapped={false} side={THREE.BackSide} />
        </mesh>
        {/* Warm key softbox, high on the camera's left. */}
        <Lightformer form="rect" map={soft} intensity={3.4} color="#FFF4E6" position={[-2.5, 5.5, 4.5]} scale={[7, 3.2, 1]} />
        {/* Two tall cool strips: the long edge highlights that make reeds and rims read as machined. */}
        <Lightformer form="rect" map={strip} intensity={7} color="#EAF1FF" position={[-6.5, 1.8, -1.5]} scale={[0.5, 7, 1]} />
        <Lightformer form="rect" map={strip} intensity={5} color="#EAF1FF" position={[6.5, 2.4, -2.5]} scale={[0.4, 6, 1]} />
        {/* Overhead ring: a clean circular reflection on polished faces. */}
        <Lightformer form="ring" intensity={1.4} position={[0, 7, 0]} scale={5} />
        {/* High soft card behind: lights the faces of coins lying on the desk, seen from above. */}
        <Lightformer form="rect" map={soft} intensity={0.9} color="#EEF3F1" position={[0, 7, -7]} scale={[20, 9, 1]} />
        {/* Grey-green wall far behind, so edges and coins lying flat pick up the page tint. */}
        <Lightformer form="rect" map={soft} intensity={0.55} color="#A9B8AF" position={[0, 2, -9]} scale={[20, 7, 1]} />
      </Environment>
      <directionalLight position={[3.5, 6, 5]} intensity={0.9} color="#FFF7EE" />
      <ambientLight intensity={0.08} />
    </>
  )
}
