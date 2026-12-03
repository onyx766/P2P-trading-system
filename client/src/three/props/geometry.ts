import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Soup, relief, revolve, roundedBox, zUpToYUp, type Outline } from '../coin/mesh'

// The desk furniture of the figures: the escrow stand, the fee chip and the specimen pedestal.
// All of them stand on the desk: +Y is up and y = 0 is the surface they rest on. Built once, then shared.

/** The escrow stand's dimensions. A coin stands in the slot along X, facing +Z. */
export const STAND = {
  width: 2.0,
  depth: 0.84,
  height: 0.34,
  slot: 0.17,
  /** Height of the lowest point of a coin seated in the slot (0.20 below the top of the jaws). */
  seatY: 0.14,
  /** Where the fee chip rests (the centre of its underside), in the stand's own space. */
  feeWell: [-0.72, 0.088, 0.7] as const,
  feeWellRadius: 0.27,
} as const

export const PEDESTAL = {
  radius: 0.55,
  height: 0.09,
  slot: 0.17,
  /** Height of the lowest point of a coin standing in the slot. */
  seatY: 0.04,
} as const

export const CHIP = { radius: 0.24, height: 0.035 } as const

const cache = new Map<string, THREE.BufferGeometry>()
function once(key: string, build: () => THREE.BufferGeometry) {
  let g = cache.get(key)
  if (!g) { g = build(); cache.set(key, g) }
  return g
}

/** Base plate, both jaws and the fee dish, as one mesh. */
export function standBody() {
  return once('stand', () => {
    const boxes = new Soup()
    const jaw = (STAND.depth - 0.01 - STAND.slot) / 2 // 0.33 deep each
    roundedBox(boxes, STAND.width, 0.12, STAND.depth, 0.03, 4, [0, 0.06, 0])
    for (const side of [1, -1]) roundedBox(boxes, STAND.width, 0.22, jaw, 0.03, 4, [0, 0.23, side * (STAND.slot / 2 + jaw / 2)])

    // The fee dish: a low round shelf fused to the front of the base plate, with a shallow well turned into its top.
    const dish = new Soup()
    const [x, floor, z] = STAND.feeWell
    revolve(dish, [[0, floor], [0.262, floor], [STAND.feeWellRadius, 0.096], [0.274, 0.1], [0.302, 0.1], [0.31, 0.092], [0.31, 0]], 64)
    const dishGeometry = zUpToYUp(dish.build()).translate(x, 0, z)

    const merged = mergeGeometries([boxes.build(), dishGeometry])
    merged.computeBoundingSphere()
    return merged
  })
}

/**
 * The status strip let into the front jaw, standing a hair proud of the face: 1.6 by 0.05 (the spec's 0.03 is about
 * 2px at the settlement figure's size, too thin to see the empty state).
 */
export function standStrip() {
  return once('strip', () => new THREE.BoxGeometry(1.6, 0.05, 0.01).translate(0, 0.23, STAND.depth / 2 - 0.005 - 0.005 + 0.0015))
}

/** The fee chip's steel body: chamfered top and bottom edges and a narrow land around the painted top. */
export function chipBody() {
  return once('chip', () => {
    const soup = new Soup()
    const { radius: r, height: h } = CHIP
    revolve(soup, [[r - 0.028, h - 0.003], [r - 0.026, h], [r - 0.006, h], [r, h - 0.006], [r, 0.006], [r - 0.006, 0], [0, 0]], 48)
    return zUpToYUp(soup.build())
  })
}

/** The painted disc on top of the fee chip, sitting just inside the steel land. */
export function chipTop() {
  return once('chip-top', () => {
    const soup = new Soup()
    revolve(soup, [[0, CHIP.height - 0.003], [CHIP.radius - 0.027, CHIP.height - 0.003]], 48)
    return zUpToYUp(soup.build())
  })
}

/** The specimen pedestal: a low chamfered cylinder with a slot across it that holds one coin upright, facing +Z. */
export function pedestalBody() {
  return once('pedestal', () => {
    const { radius: r, height, slot, seatY } = PEDESTAL
    const half = slot / 2, a0 = Math.asin(half / r), steps = 40
    const arc = (from: number, to: number) => Array.from({ length: steps + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / steps
      return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a))
    })
    // Seen from above (before it is laid down): two D-shaped lands either side of the slot, and the slot's floor.
    const lands: Outline[] = [
      { outer: arc(a0, Math.PI - a0), holes: [] },
      { outer: arc(Math.PI + a0, Math.PI * 2 - a0), holes: [] },
    ]
    const floor: Outline[] = [{ outer: [...arc(-a0, a0), ...arc(Math.PI - a0, Math.PI + a0)], holes: [] }]
    const soup = new Soup()
    relief(soup, lands, { depth: height - 0.012, bevel: 0.012, inset: 0.012, steps: 1 })
    relief(soup, floor, { depth: seatY, bevel: 0, inset: 0, steps: 0 })
    return zUpToYUp(soup.build())
  })
}
