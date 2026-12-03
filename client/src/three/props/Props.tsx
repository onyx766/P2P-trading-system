import { useThree, type ThreeElements } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { STRIP_EMPTY, STRIP_LOCKED, useDeskMaterials } from '../coin/materials'
import { chipBody, chipTop, pedestalBody, standBody, standStrip } from './geometry'

// The desk furniture of the figures. Each stands on the desk (+Y up, y = 0 underneath), has no animation and no
// lights of its own, and shares its geometry with every other instance.

type GroupProps = ThreeElements['group']

const empty = new THREE.Color(STRIP_EMPTY), full = new THREE.Color(STRIP_LOCKED)

/** The colour of the escrow strip for `locked` between 0 (empty, grey) and 1 (a coin is locked, ledger green). */
export function stripColor(locked: number, out: THREE.Color) {
  return out.lerpColors(empty, full, THREE.MathUtils.clamp(locked, 0, 1))
}

/**
 * The escrow stand: a plain machined holder the platform owns. One coin stands upright in its slot, facing +Z.
 * `locked` (0 to 1) moves the strip on the front jaw from grey to ledger green. The strip is a mesh named "strip"
 * with its own material, so a scene can also drive it without React: stripColor(t, strip.material.color).
 */
export function EscrowStand({ locked = 0, ...props }: GroupProps & { locked?: number }) {
  const { anodised } = useDeskMaterials()
  const invalidate = useThree((state) => state.invalidate)
  const paint = useMemo(() => new THREE.MeshStandardMaterial({ color: STRIP_EMPTY, metalness: 0, roughness: 0.6 }), [])
  useEffect(() => () => paint.dispose(), [paint])
  useLayoutEffect(() => {
    stripColor(locked, paint.color)
    invalidate() // a canvas that renders on demand has to be told the colour moved
  }, [locked, paint, invalidate])
  return (
    <group {...props} dispose={null}>
      <mesh geometry={standBody()} material={anodised} />
      <mesh name="strip" geometry={standStrip()} material={paint} />
    </group>
  )
}

/** The fee chip: a small steel disc whose top is matte ledger-green paint. Lies flat, y = 0 underneath. */
export function FeeChip(props: GroupProps) {
  const { steel, ledgerPaint } = useDeskMaterials()
  return (
    <group {...props} dispose={null}>
      <mesh geometry={chipBody()} material={steel} />
      <mesh geometry={chipTop()} material={ledgerPaint} />
    </group>
  )
}

/** A specimen pedestal: a low dark cylinder with a slot that holds one coin upright, facing +Z. */
export function Pedestal(props: GroupProps) {
  const { anodised } = useDeskMaterials()
  return (
    <group {...props} dispose={null}>
      <mesh geometry={pedestalBody()} material={anodised} />
    </group>
  )
}
