import * as THREE from 'three'
import { Soup, revolve, type Pt } from './mesh'

// The machined coin blank shared by every coin. Modelled around +Z: heads faces +Z, tails faces -Z, radius 1.
// Built once per page load and shared by every coin in every canvas.

/** The blank's dimensions (scene units; the coin's radius is 1). */
export const COIN = {
  radius: 1,
  thickness: 0.17,
  /** Height of the flat field above the coin's mid-plane. Marks and inlays stand on this. */
  fieldZ: 0.085 - 0.014,
  /** Where the field meets the inner bevel of the rim. */
  fieldRadius: 0.913,
  rimInner: 0.925,
  rimOuter: 0.984,
  /** Half the height of the reeded band between the two outer chamfers. */
  edgeZ: 0.085 - 0.016,
  reeds: 120,
  reedDepth: 0.012,
  /** Chapter ring: 60 ticks per face, their outer ends on this radius. */
  tickOuter: 0.893,
  /** Chain inlay ring on the heads face. */
  inlayInner: 0.738,
  inlayOuter: 0.778,
} as const

export type Detail = 'high' | 'low'
const SEGMENTS: Record<Detail, number> = { high: 128, low: 96 }

export interface BlankGeometry {
  /** Rim, chamfers, reeded edge and both chapter rings: one mesh, polished steel. */
  body: THREE.BufferGeometry
  /** One face's field disc, facing +Z at z = 0, with polar UVs and circumferential tangents for the brushing. */
  field: THREE.BufferGeometry
  /** The chain inlay ring, facing +Z at z = 0. Carries the Solana gradient as vertex colours (ignored unless asked for). */
  inlay: THREE.BufferGeometry
}

const cache = new Map<Detail, BlankGeometry>()

/** The blank's geometry for a detail tier, built on first use. */
export function blankGeometry(detail: Detail = 'high'): BlankGeometry {
  let g = cache.get(detail)
  if (!g) {
    g = { body: buildBody(SEGMENTS[detail]), field: buildField(SEGMENTS[detail]), inlay: buildInlay(SEGMENTS[detail]) }
    cache.set(detail, g)
  }
  return g
}

function buildBody(segments: number) {
  const soup = new Soup()
  const h = COIN.thickness / 2

  // Rim cross-section for the heads side, from the field outwards: inner bevel, flat rim top, two-facet outer chamfer.
  const rim: Pt[] = [
    [COIN.fieldRadius, COIN.fieldZ],
    [COIN.rimInner, h],
    [COIN.rimOuter, h],
    [0.9937, 0.0787],
    [COIN.radius, COIN.edgeZ],
  ]
  revolve(soup, rim, segments)
  // The same on the tails side, listed from the edge inwards so the faces still point out of the coin.
  revolve(soup, rim.map(([r, z]): Pt => [r, -z]).reverse(), segments)

  // The reeded edge: real V-grooves, each side of a groove one flat facet.
  const steps = COIN.reeds * 2
  const ring = Array.from({ length: steps }, (_, k) => {
    const a = (k / steps) * Math.PI * 2, r = k % 2 ? COIN.radius - COIN.reedDepth : COIN.radius
    return [r * Math.cos(a), r * Math.sin(a)] as const
  })
  const e = COIN.edgeZ
  for (let k = 0; k < steps; k++) {
    const [x0, y0] = ring[k], [x1, y1] = ring[(k + 1) % steps]
    const len = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / len, ny = -(x1 - x0) / len
    const i = soup.vert(x0, y0, -e, nx, ny, 0)
    soup.vert(x1, y1, -e, nx, ny, 0)
    soup.vert(x1, y1, e, nx, ny, 0)
    soup.vert(x0, y0, e, nx, ny, 0)
    soup.quad(i, i + 1, i + 2, i + 3)
  }
  // Close the little shelf above and below each groove, where the chamfer overhangs it.
  for (let k = 0; k < steps; k += 2) {
    const [ax, ay] = ring[k], [vx, vy] = ring[k + 1], [bx, by] = ring[(k + 2) % steps]
    let i = soup.vert(ax, ay, e, 0, 0, -1); soup.vert(vx, vy, e, 0, 0, -1); soup.vert(bx, by, e, 0, 0, -1)
    soup.tri(i, i + 1, i + 2)
    i = soup.vert(ax, ay, -e, 0, 0, 1); soup.vert(bx, by, -e, 0, 0, 1); soup.vert(vx, vy, -e, 0, 0, 1)
    soup.tri(i, i + 1, i + 2)
  }

  // The chapter ring: 60 raised ticks per face, every fifth longer, wider and taller. Each tick is a little
  // truncated prism, so its sloped flanks catch the strip lights the way applied watch indices do.
  const v = (r: number, t: number, z: number, c: number, s: number, side: number) => new THREE.Vector3(r * c - t * s, r * s + t * c, z * side)
  for (const side of [1, -1]) {
    for (let k = 0; k < 60; k++) {
      const major = k % 5 === 0
      const w = (major ? 0.014 : 0.010) / 2, len = major ? 0.075 : 0.045, height = major ? 0.010 : 0.008
      const cut = major ? 0.0035 : 0.0028
      const a = Math.PI / 2 - (k / 60) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      const r1 = COIN.tickOuter, r0 = r1 - len, z0 = COIN.fieldZ - 0.002, z1 = COIN.fieldZ + height
      // Base corners b*, top corners t*, going round anticlockwise seen from outside the face.
      const b = [v(r0, -w, z0, c, s, side), v(r1, -w, z0, c, s, side), v(r1, w, z0, c, s, side), v(r0, w, z0, c, s, side)]
      const t = [v(r0 + cut, -w + cut, z1, c, s, side), v(r1 - cut, -w + cut, z1, c, s, side), v(r1 - cut, w - cut, z1, c, s, side), v(r0 + cut, w - cut, z1, c, s, side)]
      const quad = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, u: THREE.Vector3) => (side > 0 ? soup.flatQuad(p, q, r, u) : soup.flatQuad(u, r, q, p))
      quad(t[0], t[1], t[2], t[3])
      for (let i = 0; i < 4; i++) quad(b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i])
    }
  }
  return soup.build()
}

function buildField(segments: number) {
  const soup = new Soup()
  // Slightly wider than the visible field so its edge is tucked under the rim's inner bevel.
  const outer = COIN.fieldRadius + 0.004, inner = 0.02, rings = 4
  const radii = Array.from({ length: rings + 1 }, (_, i) => inner + ((outer - inner) * i) / rings)
  revolve(soup, radii.map((r): Pt => [r, 0]), segments, true)
  // The pole: each sliver gets its own centre vertex, so its brushing direction is that sliver's, not an average.
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2, am = (a0 + a1) / 2
    const first = soup.vert(0, 0, 0, 0, 0, 1); soup.brush((i + 0.5) / segments, 0, -Math.sin(am), Math.cos(am), 0)
    soup.vert(inner * Math.cos(a0), inner * Math.sin(a0), 0, 0, 0, 1); soup.brush(i / segments, inner, -Math.sin(a0), Math.cos(a0), 0)
    soup.vert(inner * Math.cos(a1), inner * Math.sin(a1), 0, 0, 0, 1); soup.brush((i + 1) / segments, inner, -Math.sin(a1), Math.cos(a1), 0)
    soup.tri(first, first + 1, first + 2)
  }
  return soup.build()
}

function buildInlay(segments: number) {
  const soup = new Soup()
  const lift = 0.004
  revolve(soup, [[COIN.inlayInner, lift], [COIN.inlayOuter, lift], [COIN.inlayOuter + 0.003, -0.001]], segments)
  revolve(soup, [[COIN.inlayInner - 0.003, -0.001], [COIN.inlayInner, lift]], segments)
  const g = soup.build()
  // The Solana gradient across the ring, from 7 o'clock (purple) to 1 o'clock (green).
  const pos = g.getAttribute('position'), colors = new Float32Array(pos.count * 3), c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getX(i) * 0.5 + pos.getY(i) * 0.866) / COIN.inlayOuter
    solanaGradient(THREE.MathUtils.clamp((t + 1) / 2, 0, 1), c)
    colors.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return g
}

// ---- The Solana gradient, interpolated in OKLab so the middle stays clean instead of going grey ----

type Lab = [number, number, number]
function toLab(hex: string): Lab {
  const { r, g, b } = new THREE.Color(hex) // linear working space
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
const SOL_STOPS: [number, Lab][] = [[0, toLab('#9945FF')], [0.55, toLab('#43B4CA')], [1, toLab('#14F195')]]

/** The Solana mark's gradient at t (0 = purple, bottom left; 1 = green, top right), written into `out` (linear RGB). */
export function solanaGradient(t: number, out: THREE.Color) {
  const k = t < SOL_STOPS[1][0] ? 0 : 1
  const [t0, a] = SOL_STOPS[k], [t1, b] = SOL_STOPS[k + 1]
  const f = THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1)
  const L = a[0] + (b[0] - a[0]) * f, A = a[1] + (b[1] - a[1]) * f, B = a[2] + (b[2] - a[2]) * f
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return out.setRGB(
    Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    THREE.LinearSRGBColorSpace,
  )
}
