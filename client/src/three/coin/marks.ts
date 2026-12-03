import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { solanaGradient } from './geometry'
import { Soup, contactShadow, relief, type Outline } from './mesh'

// The marks that stand on a coin's field. Each is modelled facing +Z with z = 0 on the field, centred on the
// coin's axis, in coin units (radius 1). Built on first use, then shared.

// ---- Flat artwork (the same shapes the 2D marks use; copied here so this chunk needs nothing from the page) ----

/** The Tether mark: the T with its elliptical ring (100 x 100 grid; the second sub-path is the hole in the ring). */
export const TETHER_PATH = 'M24 24h52v12H56v8.3c11 .9 19 3.6 19 6.7s-8 5.8-19 6.7V78H44V57.7c-11-.9-19-3.6-19-6.7s8-5.8 19-6.7V36H24zm20 23.4c-7.5.6-12.6 2-12.6 3.6 0 2.1 8.3 3.8 18.6 3.8S68.6 53.1 68.6 51c0-1.6-5.1-3-12.6-3.6V53c-1.9.1-3.9.2-6 .2s-4.1-.1-6-.2z'

/** The Solana mark: three slanted bars (398 x 312 grid). */
export const SOLANA_PATHS = [
  'M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z',
  'M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z',
  'M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1z',
]

/** The Bitcoin B with its four ticks, already slanted (32 x 32 icon grid). */
export const BITCOIN_PATH = 'M23.189 14.02c.314-2.096-1.283-3.223-3.465-3.975l.708-2.84-1.728-.43-.69 2.765c-.454-.114-.92-.22-1.385-.326l.695-2.783L15.596 6l-.708 2.839c-.376-.086-.746-.17-1.104-.26l.002-.009-2.384-.595-.46 1.846s1.283.294 1.256.312c.7.175.826.638.805 1.006l-.806 3.235c.048.012.11.03.18.057l-.183-.045-1.13 4.532c-.086.212-.303.531-.793.41.018.025-1.256-.313-1.256-.313l-.858 1.978 2.25.561c.418.105.828.215 1.231.318l-.715 2.872 1.727.43.708-2.84c.472.127.93.245 1.378.357l-.706 2.828 1.728.43.715-2.866c2.948.558 5.164.333 6.097-2.333.752-2.146-.037-3.385-1.588-4.192 1.13-.26 1.98-1.003 2.207-2.538zm-3.95 5.538c-.533 2.147-4.148.986-5.32.695l.95-3.805c1.172.293 4.929.872 4.37 3.11zm.535-5.569c-.487 1.953-3.495.96-4.47.717l.86-3.45c.975.243 4.118.696 3.61 2.733z'

/** The nine points of the Ethereum mark in its 256 x 417 box. */
export const ETHEREUM_POINTS = {
  top: [128, 0], left: [0, 212.3], right: [256, 212.3], waist: [128, 288], crown: [128, 154.2],
  lowerLeft: [0, 236.6], lowerRight: [256, 236.6], tip: [128, 416.9], notch: [128, 312.2],
} as const

/** How each flat mark is placed on the coin: `scale` coin units per artwork unit, about the artwork point (cx, cy). */
export const PLACEMENT = {
  tether: { scale: 0.98 / 52, cx: 50, cy: 51 },
  solana: { scale: 1.06 / 398, cx: 199, cy: 156 },
  ethereum: { scale: 1.22 / 417, cx: 128, cy: 208.45 },
  bitcoin: { scale: 1.16 / 19.95, cx: 15.69, cy: 15.97 },
} as const

type Placement = { scale: number; cx: number; cy: number }

const loader = new SVGLoader()

/** Path data to outlines in coin units: Y flipped (SVG's Y points down), centred and scaled. */
function outlines(paths: readonly string[], place: Placement, curveSegments: number): Outline[] {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`
  const fit = (p: THREE.Vector2) => new THREE.Vector2((p.x - place.cx) * place.scale, (place.cy - p.y) * place.scale)
  return loader.parse(svg).paths.flatMap((path) => path.toShapes()).map((shape) => {
    const pts = shape.extractPoints(curveSegments)
    return { outer: pts.shape.map(fit), holes: pts.holes.map((h) => h.map(fit)) }
  })
}

const flat = {
  tether: () => outlines([TETHER_PATH], PLACEMENT.tether, 16),
  bitcoin: () => outlines([BITCOIN_PATH], PLACEMENT.bitcoin, 8),
  solana: () => outlines(SOLANA_PATHS, PLACEMENT.solana, 10),
  ethereum: () => {
    const { scale, cx, cy } = PLACEMENT.ethereum
    const loop = (...names: (keyof typeof ETHEREUM_POINTS)[]) => names.map((n) => new THREE.Vector2((ETHEREUM_POINTS[n][0] - cx) * scale, (cy - ETHEREUM_POINTS[n][1]) * scale))
    return [{ outer: loop('top', 'left', 'waist', 'right'), holes: [] }, { outer: loop('lowerLeft', 'tip', 'lowerRight', 'notch'), holes: [] }]
  },
} satisfies Record<string, () => Outline[]>

export type MarkName = keyof typeof flat

const cache = new Map<string, THREE.BufferGeometry>()
function once(key: string, build: () => THREE.BufferGeometry) {
  let g = cache.get(key)
  if (!g) { g = build(); cache.set(key, g) }
  return g
}

/** The soft contact shadow a mark throws on the field around itself (see contactShadow). */
export function markShadow(name: MarkName) {
  return once(`shadow-${name}`, () => contactShadow(flat[name](), name === 'ethereum' ? 0.05 : 0.042, 0.42))
}

/** The Tether mark as a chamfered relief. */
export function tetherMark() {
  return once('tether', () => {
    const soup = new Soup()
    relief(soup, flat.tether(), { depth: 0.032, bevel: 0.011, inset: 0.012, steps: 2, sink: 0.002 })
    return soup.build()
  })
}

/** The Bitcoin B as a chamfered relief. */
export function bitcoinMark() {
  return once('bitcoin', () => {
    const soup = new Soup()
    relief(soup, flat.bitcoin(), { depth: 0.030, bevel: 0.011, inset: 0.012, steps: 2, sink: 0.002 })
    return soup.build()
  })
}

/** The three Solana bars as a relief, carrying the mark's own gradient as vertex colours. */
export function solanaMark() {
  return once('solana', () => {
    const soup = new Soup()
    relief(soup, flat.solana(), { depth: 0.030, bevel: 0.007, inset: 0.006, steps: 2, sink: 0.002 })
    const g = soup.build()
    // Colour from where each vertex sits in the artwork: bottom left purple, top right green, as in the flat mark.
    const { scale, cx, cy } = PLACEMENT.solana
    const pos = g.getAttribute('position'), colors = new Float32Array(pos.count * 3), c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / scale + cx, y = cy - pos.getY(i) / scale
      solanaGradient(THREE.MathUtils.clamp((x / 398 + 1 - y / 312) / 2, 0, 1), c)
      // A little gain: the bars are mostly metal, so their colour is multiplied by what they reflect.
      colors.set([c.r * 1.25, c.g * 1.25, c.b * 1.25], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return g
  })
}

/**
 * The Ethereum diamond as real facets: an upper stone of four triangles meeting at a raised crown and a lower
 * chevron of two meeting along a raised ridge, both on a low plinth. Flat normals, so each facet reflects a
 * different part of the studio and the mark's familiar shading appears by itself.
 */
export function ethereumMark() {
  return once('ethereum', () => {
    const { scale, cx, cy } = PLACEMENT.ethereum
    const plinth = 0.012, crownZ = 0.085, notchZ = 0.060
    const at = (name: keyof typeof ETHEREUM_POINTS, z: number) => new THREE.Vector3((ETHEREUM_POINTS[name][0] - cx) * scale, (cy - ETHEREUM_POINTS[name][1]) * scale, z)
    const P = {
      top: at('top', plinth), left: at('left', plinth), right: at('right', plinth), waist: at('waist', plinth), crown: at('crown', crownZ),
      lowerLeft: at('lowerLeft', plinth), lowerRight: at('lowerRight', plinth), tip: at('tip', plinth), notch: at('notch', notchZ),
    }
    const soup = new Soup()
    // Facets, each listed anticlockwise seen from the front.
    soup.flatTri(P.top, P.left, P.crown)
    soup.flatTri(P.top, P.crown, P.right)
    soup.flatTri(P.left, P.waist, P.crown)
    soup.flatTri(P.crown, P.waist, P.right)
    soup.flatTri(P.lowerLeft, P.tip, P.notch)
    soup.flatTri(P.notch, P.tip, P.lowerRight)
    // Vertical walls under each outline edge, down into the field.
    const wall = (a: THREE.Vector3, b: THREE.Vector3) => {
      const a0 = new THREE.Vector3(a.x, a.y, -0.002), b0 = new THREE.Vector3(b.x, b.y, -0.002)
      soup.flatTri(a0, b0, b)
      soup.flatTri(a0, b, a)
    }
    // Outlines anticlockwise seen from the front, so each wall faces outwards.
    const stone = [P.top, P.left, P.waist, P.right], chevron = [P.lowerLeft, P.tip, P.lowerRight, P.notch]
    for (const loop of [stone, chevron]) loop.forEach((p, i) => wall(p, loop[(i + 1) % loop.length]))
    return soup.build()
  })
}
