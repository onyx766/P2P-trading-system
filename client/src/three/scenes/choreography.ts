// The poses of FIG. 1 (settlement) and FIG. 2 (specimen) as plain numbers. Pure functions with no three.js import,
// so the live scenes, the poster renderer and the HTML overlays can all compute exactly the same thing.
//
// World: +Y up, the desk is y = 0, the camera looks from +Z. Rotations are Euler angles in the order 'YXZ'
// (turn about the vertical first, then tip, then roll about the coin's own axis), which is what a coin on a desk
// needs: a coin lying heads-up is [-PI/2, yaw, 0], a coin standing and facing the camera is [0, 0, 0].

export type Vec3 = [number, number, number]

/** One object's transform. `rotation` is [x, y, z] in the Euler order 'YXZ'. */
export interface Pose { position: Vec3; rotation: Vec3; scale: number; visible: boolean }

const PI = Math.PI
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 at `from`, 1 at `to`, linear in between. */
const span = (p: number, from: number, to: number) => clamp01((p - from) / (to - from))
const smooth = (t: number) => t * t * (3 - 2 * t)
/** Ease in-out cubic, the curve the spec names for the slides. */
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const deg = (d: number) => (d * PI) / 180

// ---------------------------------------------------------------------------------------------------------------
// FIG. 1 · settlement
// ---------------------------------------------------------------------------------------------------------------

/** The fixed orthographic camera of FIG. 1 (the shared screen positions in 00-READ-FIRST.md). */
export const SETTLEMENT_CAMERA = {
  /** Canvas aspect, width : height. */
  aspect: 768 / 504,
  /** Elevation above the desk, radians (38°). Azimuth is 0: the camera looks along -Z. */
  elevation: deg(38),
  /** World units across the canvas, so zoom = canvas width in px ÷ 8.6. */
  frustumWidth: 8.6,
  /** Distance from the origin (any value works for an orthographic camera; this keeps near/far comfortable). */
  distance: 20,
} as const

/** The layout of the desk. */
export const SETTLEMENT = {
  coinScale: 0.8,
  /** y of a coin of scale 0.8 lying flat (half its thickness). */
  lyingY: (0.17 / 2) * 0.8,
  laneZ: { ethereum: -1.15, solana: 1.15 },
  laneLength: 7.2,
  /** x of the two parking rings on each lane: You (left) and the Trader (right). */
  you: -3,
  trader: 3,
  /** The escrow stand stands midway along the Ethereum lane. */
  stand: [0, 0, -1.15] as Vec3,
  /** Centre of a coin of scale 0.8 seated in the stand's slot (STAND.seatY + 0.8). */
  seatY: 0.94,
  /** The fee well, in world space: the stand's position plus STAND.feeWell [-0.72, 0.088, 0.7]. */
  feeWell: [-0.72, 0.088, -1.15 + 0.7] as Vec3,
  /** Height of the top of the arc a coin makes over the jaws. */
  arcTop: 1.3,
  /**
   * Where a coin stops sliding and starts to lift. The spec says x = ±1.3, but a coin of radius 0.8 lying there
   * would cut 0.5 units into the stand (whose edge is at x = ±1.0); at ±1.9 it clears it by 0.1.
   */
  liftX: 1.9,
} as const

/** The progress values of the four stills (and posters) of FIG. 1. */
export const SETTLEMENT_STILLS = { start: 0, locked: 0.33, delivered: 0.68, paid: 1 } as const

/**
 * The thresholds the HTML overlay uses (the same numbers as the spec). The 3D motion is timed so that each tag
 * appears once the thing it describes has finished moving.
 */
export const SETTLEMENT_TAGS = {
  lockedFrom: 0.3,
  lockedUntil: 0.74,
  deliveredFrom: 0.64,
  paidFrom: 0.94,
  /** Active step in the text column: 04 below 0.36, 05 below 0.70, 06 after. */
  step05From: 0.36,
  step06From: 0.7,
} as const

/** The timing of every movement, as progress values (05-3d.md, "Settlement figure"). */
export const SETTLEMENT_TIMING = {
  lockSlide: [0.06, 0.17],
  lockArc: [0.17, 0.28],
  lockWobble: [0.28, 0.33],
  stripOn: [0.28, 0.31],
  deliver: [0.4, 0.64],
  releaseArc: [0.74, 0.8],
  stripOff: [0.74, 0.78],
  feeChip: [0.78, 0.84],
  payoutSlide: [0.8, 0.94],
} as const

/** Where a world point appears on the FIG. 1 canvas, in percent from the left and from the top. */
export function projectSettlement([x, y, z]: Vec3): { left: number; top: number } {
  const { elevation, frustumWidth, aspect } = SETTLEMENT_CAMERA
  const height = frustumWidth / aspect
  return {
    left: 50 + (x / frustumWidth) * 100,
    top: 50 - ((y * Math.cos(elevation) - z * Math.sin(elevation)) / height) * 100,
  }
}

/**
 * The coin's path from lying at the left of the stand to standing in its slot, for u = 0..1. It lifts and stands
 * up before it reaches the stand, crosses above the jaws (its lowest point stays above them) and drops into the slot.
 * Shared by the lock (left to right) and, mirrored, by the release (out of the slot to the right).
 */
function arcIntoStand(u: number): { x: number; y: number; tilt: number } {
  const { liftX, lyingY, arcTop, seatY } = SETTLEMENT
  const x = lerp(-liftX, 0, easeInOut(span(u, 0.1, 0.95)))
  const y = u < 0.45 ? lerp(lyingY, arcTop, easeInOut(u / 0.45)) : lerp(arcTop, seatY, easeInOut((u - 0.45) / 0.55))
  // 0 = lying flat, 1 = upright.
  const tilt = smooth(span(u, 0, 0.45))
  return { x, y, tilt }
}

/** Every transform in FIG. 1 at progress p (0..1). */
export interface SettlementPose {
  /** The user's coin (USDT on Ethereum): You → escrow → Trader, on the back lane. */
  user: Pose
  /** The trader's coin (USDT on Solana): Trader → You, on the front lane. */
  trader: Pose
  /** The fee chip: hidden until it leaves the escrowed coin, then in the fee well. */
  chip: Pose
  /** The escrow strip: 0 grey (empty) to 1 ledger green (a coin is locked). */
  locked: number
}

/** The pose of FIG. 1 at progress p. Pure: scrolling back gives the same poses in reverse. */
export function settlementPose(progress: number): SettlementPose {
  const p = clamp01(progress)
  const T = SETTLEMENT_TIMING
  const { coinScale: s, lyingY, laneZ, you, trader, liftX, feeWell } = SETTLEMENT
  const backZ = laneZ.ethereum, frontZ = laneZ.solana

  // ---- The user's coin --------------------------------------------------------------------------------------
  let user: Pose
  if (p < T.lockArc[0]) {
    // State A, then step 04's slide along the lane towards the stand.
    const x = lerp(you, -liftX, easeInOut(span(p, ...T.lockSlide)))
    user = { position: [x, lyingY, backZ], rotation: [-PI / 2, 0, 0], scale: s, visible: true }
  } else if (p < T.releaseArc[0]) {
    // Into the slot, then (from 0.28) a damped ±2° rock in the slot as it settles.
    const a = arcIntoStand(span(p, ...T.lockArc))
    const w = span(p, ...T.lockWobble)
    const rock = w > 0 && w < 1 ? deg(2) * (1 - w) ** 2 * Math.sin(w * 3 * PI) : 0
    user = { position: [a.x, a.y, backZ], rotation: [(a.tilt - 1) * (PI / 2), 0, rock], scale: s, visible: true }
  } else if (p < T.payoutSlide[0]) {
    // Step 06: out of the slot and down again on the trader's side (the lock arc, mirrored).
    const a = arcIntoStand(1 - span(p, ...T.releaseArc))
    user = { position: [-a.x, a.y, backZ], rotation: [(a.tilt - 1) * (PI / 2), 0, 0], scale: s, visible: true }
  } else {
    const x = lerp(liftX, trader, easeInOut(span(p, ...T.payoutSlide)))
    user = { position: [x, lyingY, backZ], rotation: [-PI / 2, 0, 0], scale: s, visible: true }
  }

  // ---- The trader's coin: the full length of the front lane, turning once about the vertical. ----------------
  // (The spec asks for half a turn; a whole one keeps the Tether mark upright at both ends.)
  const d = easeInOut(span(p, ...T.deliver))
  const traderCoin: Pose = { position: [lerp(trader, you, d), lyingY, frontZ], rotation: [-PI / 2, d * 2 * PI, 0], scale: s, visible: true }

  // ---- The fee chip: stays behind in the stand as the coin leaves. It rises out of the slot the coin stood in ------
  // ---- (standing on edge, its painted face to the camera) and tips over into the fee well. -----------------------
  let chip: Pose
  if (p < T.feeChip[0]) {
    chip = { position: [...feeWell], rotation: [0, 0, 0], scale: 1, visible: false }
  } else {
    const v = span(p, ...T.feeChip)
    const rise = easeInOut(span(v, 0, 0.35)), hop = span(v, 0.3, 1), e = easeInOut(hop)
    // Start inside the slot, below what the camera can see of it; the chip's origin is the centre of its underside.
    const slot: Vec3 = [0, -0.05, backZ - 0.0175]
    const lifted = slot[1] + 0.62 * rise
    chip = {
      position: [
        lerp(slot[0], feeWell[0], e),
        lerp(lifted, feeWell[1], hop) + 0.3 * Math.sin(PI * hop),
        lerp(slot[2], feeWell[2], e),
      ],
      // Upright (PI/2: painted top to the camera) until it clears the jaws, then down flat.
      rotation: [(PI / 2) * (1 - easeInOut(span(v, 0.35, 0.9))), 0.5 * e, 0],
      scale: 1,
      visible: true,
    }
  }

  // ---- The escrow strip ------------------------------------------------------------------------------------
  const locked = span(p, ...T.stripOn) * (1 - span(p, ...T.stripOff))

  return { user, trader: traderCoin, chip, locked }
}

// ---------------------------------------------------------------------------------------------------------------
// FIG. 2 · specimen
// ---------------------------------------------------------------------------------------------------------------

/** The perspective camera of FIG. 2 and where on its canvas each specimen sits (00-READ-FIRST.md). */
export const SPECIMEN_CAMERA = {
  aspect: 570 / 404,
  /** Vertical field of view, degrees. */
  fov: 24,
  /** How far the camera is raised: it looks down by this angle, radians (8°). */
  pitch: deg(8),
} as const

/** Screen anchors of the three specimens, percent of the canvas from the left and from the top. */
export const SPECIMEN_ANCHORS = {
  ethereum: { left: 27, top: 40 },
  solana: { left: 55, top: 40 },
  bitcoin: { left: 82, top: 46 },
  /** The bottom 24% of the canvas stays clear of models (designations and Flip buttons go there). */
  clearBelow: 76,
} as const

/** Specimen sizes and spacing. */
export const SPECIMEN = {
  /** Centre-to-centre distance of the two handled coins. */
  spacing: 2.6,
  /** Height of a coin's centre standing in its pedestal (PEDESTAL.seatY + radius 1). */
  coinY: 1.04,
  /** The Bitcoin coin: a little smaller, set back, leaning back against a steel block so the B faces the lens. */
  btcScale: 0.8,
  btcLean: deg(13),
  /** Turned a little towards the middle of the plate, as an object placed by hand. */
  btcYaw: deg(-16),
  /** The block it leans against: width, height, depth. */
  block: [0.86, 0.5, 0.42] as Vec3,
  /** The block sits off-centre behind the coin, so its end shows beside the coin's rim. */
  blockOffsetX: 0.62,
} as const

const tanV = Math.tan(deg(SPECIMEN_CAMERA.fov / 2))
const tanH = tanV * SPECIMEN_CAMERA.aspect

/** Depth (along the view direction) at which the two handled coins sit, so they are SPECIMEN.spacing apart on screen. */
const handledDepth = SPECIMEN.spacing / (((SPECIMEN_ANCHORS.solana.left - SPECIMEN_ANCHORS.ethereum.left) / 50) * tanH)

/** The camera's basis vectors for a camera pitched down by `pitch` (no yaw). */
const fwd: Vec3 = [0, -Math.sin(SPECIMEN_CAMERA.pitch), -Math.cos(SPECIMEN_CAMERA.pitch)]
const up: Vec3 = [0, Math.cos(SPECIMEN_CAMERA.pitch), -Math.sin(SPECIMEN_CAMERA.pitch)]

/** The view ray through a canvas point (percent), not normalised: forward + sx·tanH·right + sy·tanV·up. */
function rayThrough(left: number, top: number): Vec3 {
  const sx = left / 50 - 1, sy = 1 - top / 50
  return [sx * tanH, fwd[1] + sy * tanV * up[1], fwd[2] + sy * tanV * up[2]]
}

/** Camera position, chosen so the Ethereum coin's centre lands exactly on its anchor at height SPECIMEN.coinY, z = 0. */
const cameraPosition: Vec3 = (() => {
  const r = rayThrough(SPECIMEN_ANCHORS.ethereum.left, SPECIMEN_ANCHORS.ethereum.top)
  return [-handledDepth * r[0], SPECIMEN.coinY - handledDepth * r[1], -handledDepth * r[2]]
})()

/** The world point on the ray through a canvas point at view depth t. */
function pointAt(left: number, top: number, t: number): Vec3 {
  const r = rayThrough(left, top)
  return [cameraPosition[0] + t * r[0], cameraPosition[1] + t * r[1], cameraPosition[2] + t * r[2]]
}

/** The world point on the ray through a canvas point at height y. */
function pointAtHeight(left: number, top: number, y: number): Vec3 {
  const r = rayThrough(left, top)
  return pointAt(left, top, (y - cameraPosition[1]) / r[1])
}

/** Where everything in FIG. 2 stands. Coins stand on y = 0 (pedestal bases); rotations are Euler 'YXZ'. */
export const SPECIMEN_LAYOUT = (() => {
  const eth = pointAt(SPECIMEN_ANCHORS.ethereum.left, SPECIMEN_ANCHORS.ethereum.top, handledDepth)
  const sol = pointAt(SPECIMEN_ANCHORS.solana.left, SPECIMEN_ANCHORS.solana.top, handledDepth)
  // Each handled coin is turned to face the lens exactly, so the specimen is seen square on.
  const facing = (p: Vec3) => Math.atan2(cameraPosition[0] - p[0], cameraPosition[2] - p[2])

  // The Bitcoin coin rests on its lower edge, leaning back by btcLean: its centre is at this height.
  const { btcScale: s, btcLean: a, btcYaw, block } = SPECIMEN
  const thickness = 0.17 * s
  const btcY = s * Math.cos(a) + (thickness / 2) * Math.sin(a)
  const btc = pointAtHeight(SPECIMEN_ANCHORS.bitcoin.left, SPECIMEN_ANCHORS.bitcoin.top, btcY)
  // The block's top front edge touches the coin's back face. In the coin's own (yawed) frame, with the coin's centre
  // at z = 0: points on the back face satisfy (y - btcY)·sin a + z·cos a = -thickness / 2.
  const [, blockH, blockD] = block
  const edgeZ = (-thickness / 2 - (blockH - btcY) * Math.sin(a)) / Math.cos(a)

  return {
    camera: { position: cameraPosition, rotation: [-SPECIMEN_CAMERA.pitch, 0, 0] as Vec3, fov: SPECIMEN_CAMERA.fov },
    ethereum: { position: [eth[0], 0, eth[2]] as Vec3, yaw: facing(eth) },
    solana: { position: [sol[0], 0, sol[2]] as Vec3, yaw: facing(sol) },
    bitcoin: {
      /** The group on the desk under the coin's centre; the coin and its block are placed inside it. */
      position: [btc[0], 0, btc[2]] as Vec3,
      yaw: btcYaw,
      coin: { position: [0, btcY, 0] as Vec3, rotation: [-a, 0, 0] as Vec3, scale: s },
      block: { position: [SPECIMEN.blockOffsetX, blockH / 2, edgeZ - blockD / 2] as Vec3, size: block },
    },
  }
})()

/** Spring of the flip (stiffness 120, damping 18, mass 1: about 0.9 s from one face to the other). */
export const FLIP_SPRING = { stiffness: 120, damping: 18 } as const

/** Advances a spring towards `target` by dt seconds and returns [value, velocity] (sub-stepped, so a long frame stays stable). */
export function stepSpring(value: number, velocity: number, target: number, dt: number): [number, number] {
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)))
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    velocity += (-FLIP_SPRING.stiffness * (value - target) - FLIP_SPRING.damping * velocity) * h
    value += velocity * h
  }
  return [value, velocity]
}

/** Which face a turn angle shows: 0 is heads, PI is tails, and so on round. */
export const showsTails = (angle: number) => Math.abs(Math.round(angle / PI)) % 2 === 1
