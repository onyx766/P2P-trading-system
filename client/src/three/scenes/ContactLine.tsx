import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

// The dark line where a standing coin meets the desk. drei's ContactShadows gives the broad soft shadow, but at the
// blur the scenes use it spreads a coin's 0.17-thick footprint so thin that the coin seems to hover; a real coin on a
// dark desk shows a crisp dark contact right under its edge. This is that contact: a small flat card under the coin,
// black with a soft elliptical falloff, turning with the coin. It costs one tiny transparent quad per coin.

/**
 * A layer seen only by the scene's own camera (FramedCamera enables it). The contact cards live on it so that
 * ContactShadows, which photographs the scene from below on the default layer, does not see them as solid objects.
 */
export const VIEW_LAYER = 1

let falloff: THREE.DataTexture | undefined
/** Black with a Gaussian alpha falloff, wide along U and narrow along V (made once, shared). */
function falloffMap() {
  if (!falloff) {
    const w = 128, h = 32, data = new Uint8Array(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) / w) * 2 - 1, v = ((y + 0.5) / h) * 2 - 1
      // Fades to exactly zero at the card's border, so its edges never show.
      const edge = Math.max(0, 1 - Math.max(Math.abs(u), Math.abs(v)) ** 8)
      data[(y * w + x) * 4 + 3] = Math.round(255 * Math.exp(-((u / 0.42) ** 2) - (v / 0.36) ** 2) * edge)
    }
    falloff = new THREE.DataTexture(data, w, h, THREE.RGBAFormat)
    falloff.magFilter = falloff.minFilter = THREE.LinearFilter
    falloff.needsUpdate = true
  }
  return falloff
}

const card = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)

/**
 * The contact under a coin standing on the desk. Put it inside the group that turns the coin about the vertical axis,
 * at the coin's centre: it lies on the desk (`standY` below the centre) along the coin's face plane.
 */
export function ContactLine({ radius = 1, standY = radius, opacity = 0.75 }: { radius?: number; standY?: number; opacity?: number }) {
  const mesh = useRef<THREE.Mesh>(null)
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: '#000000', map: falloffMap(), transparent: true, depthWrite: false, opacity, toneMapped: false }), [opacity])
  useEffect(() => () => material.dispose(), [material])
  useLayoutEffect(() => { mesh.current?.layers.set(VIEW_LAYER) }, [])
  return <mesh ref={mesh} geometry={card} material={material} position-y={0.002 - standY} scale={[2.2 * radius, 1, 0.5 * radius]} renderOrder={1} />
}
