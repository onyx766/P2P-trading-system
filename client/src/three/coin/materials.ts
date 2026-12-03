import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Every material the models use. One set is made per canvas (materials belong to a WebGL context) and shared by
// all the models in it. There are no textures: the finish comes from colour, roughness, anisotropy and clearcoat,
// and the brushing direction comes from the tangents in the field geometry.

export interface DeskMaterials {
  /** Rim, chamfers, reeds and ticks: polished rhodium-white steel. */
  steel: THREE.MeshStandardMaterial
  /** The Tether and Bitcoin reliefs: the same steel, a touch whiter and closer to a mirror. */
  emblem: THREE.MeshStandardMaterial
  /** Tether-green sunray field (heads of every USDT coin). */
  usdtField: THREE.MeshPhysicalMaterial
  /** Periwinkle sunray field (tails of the Ethereum coin). */
  ethField: THREE.MeshPhysicalMaterial
  /** Black anodised sunray field (tails of the Solana coin). */
  solField: THREE.MeshPhysicalMaterial
  /** Warm gold sunray field (both faces of the Bitcoin coin). */
  btcField: THREE.MeshPhysicalMaterial
  /** Brushed steel field of the unmarked blank. */
  blankField: THREE.MeshPhysicalMaterial
  inlayEth: THREE.MeshStandardMaterial
  inlaySol: THREE.MeshStandardMaterial
  /** The faceted Ethereum diamond: mirror steel with a cool tint. */
  diamond: THREE.MeshStandardMaterial
  /** The Solana bars: vertex-coloured, clear-coated, reads as fired enamel. */
  bars: THREE.MeshPhysicalMaterial
  /** Escrow stand and pedestals: dark anodised aluminium. */
  anodised: THREE.MeshStandardMaterial
  /** Matte ledger-green paint (the fee chip's top). */
  ledgerPaint: THREE.MeshStandardMaterial
  /** The soft dark halo under a relief (vertex alpha does the fading). */
  contact: THREE.MeshBasicMaterial
}

/**
 * Colours of the escrow stand's strip: grey when empty, ledger green while a coin is locked. The grey is lighter than
 * the spec's #3A403D, which disappeared against the stand at the settlement figure's size.
 */
export const STRIP_EMPTY = '#4E5653'
export const STRIP_LOCKED = '#67E7AE'

function brushed(color: string, roughness: number, anisotropy: number, clearcoat: number, clearcoatRoughness: number) {
  return new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, anisotropy, clearcoat, clearcoatRoughness })
}

function create(): DeskMaterials {
  return {
    steel: new THREE.MeshStandardMaterial({ color: '#E6E9E8', metalness: 1, roughness: 0.16, envMapIntensity: 1.15 }),
    emblem: new THREE.MeshStandardMaterial({ color: '#F2F4F3', metalness: 1, roughness: 0.10 }),
    usdtField: brushed('#25AD86', 0.36, 0.8, 0.5, 0.2),
    ethField: brushed('#7386E6', 0.38, 0.8, 0.5, 0.2),
    solField: brushed('#0E0E13', 0.42, 0.8, 0.6, 0.15),
    btcField: brushed('#E8A12E', 0.46, 0.7, 0, 0),
    blankField: brushed('#C9CECC', 0.4, 0.8, 0, 0),
    inlayEth: new THREE.MeshStandardMaterial({ color: '#8496F2', metalness: 0.9, roughness: 0.3 }),
    inlaySol: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.3 }),
    diamond: new THREE.MeshStandardMaterial({ color: '#E8ECFF', metalness: 1, roughness: 0.08 }),
    bars: new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }),
    anodised: new THREE.MeshStandardMaterial({ color: '#59605D', metalness: 0.85, roughness: 0.32 }),
    ledgerPaint: new THREE.MeshStandardMaterial({ color: STRIP_LOCKED, metalness: 0, roughness: 0.6 }),
    contact: new THREE.MeshBasicMaterial({ color: '#000000', vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  }
}

const perRenderer = new WeakMap<THREE.WebGLRenderer, DeskMaterials>()

/** The material set of the canvas this component is rendered in, created on first use. */
export function useDeskMaterials(): DeskMaterials {
  const gl = useThree((state) => state.gl)
  let set = perRenderer.get(gl)
  if (!set) { set = create(); perRenderer.set(gl, set) }
  return set
}
