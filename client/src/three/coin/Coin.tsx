import type { ThreeElements } from '@react-three/fiber'
import type { ReactNode } from 'react'
import type * as THREE from 'three'
import { COIN, blankGeometry, type Detail } from './geometry'
import { bitcoinMark, ethereumMark, markShadow, solanaMark, tetherMark } from './marks'
import { useDeskMaterials } from './materials'

// The coins. Every coin is the same machined blank; only the two faces differ. A coin is modelled with its axis on
// +Z and heads facing +Z, centred on the origin, radius 1: standing on the desk is position.y = 1; lying heads-up
// is rotation.x = -PI / 2 at y = COIN.thickness / 2. Coins never animate themselves and carry no lights.

type GroupProps = ThreeElements['group']
export type Chain = 'ethereum' | 'solana'

interface FaceProps { field: THREE.Material; children?: ReactNode }

/** The blank plus one field per face. `heads` and `tails` are whatever stands on each field (already facing out). */
function Blank({ detail = 'high', heads, tails, ...props }: GroupProps & { detail?: Detail; heads: FaceProps; tails: FaceProps }) {
  const { steel } = useDeskMaterials()
  const { body, field } = blankGeometry(detail)
  // dispose={null}: the geometry and materials are shared, so unmounting one coin must not free them.
  return (
    <group {...props} dispose={null}>
      <mesh geometry={body} material={steel} />
      <group position-z={COIN.fieldZ}>
        <mesh geometry={field} material={heads.field} />
        {heads.children}
      </group>
      <group position-z={-COIN.fieldZ} rotation-y={Math.PI}>
        <mesh geometry={field} material={tails.field} />
        {tails.children}
      </group>
    </group>
  )
}

/**
 * A USDT coin. Heads (+Z) is the Tether mark on the green sunray field, ringed by an inlay in the chain's colour;
 * tails (-Z) is the mark of the chain the coin is on.
 */
export function UsdtCoin({ chain, detail = 'high', ...props }: GroupProps & { chain: Chain; detail?: Detail }) {
  const m = useDeskMaterials()
  const { inlay } = blankGeometry(detail)
  const ethereum = chain === 'ethereum'
  return (
    <Blank
      {...props}
      detail={detail}
      heads={{
        field: m.usdtField,
        children: (
          <>
            <mesh geometry={tetherMark()} material={m.emblem} />
            <mesh geometry={markShadow('tether')} material={m.contact} />
            <mesh geometry={inlay} material={ethereum ? m.inlayEth : m.inlaySol} />
          </>
        ),
      }}
      tails={ethereum
        ? { field: m.ethField, children: <><mesh geometry={ethereumMark()} material={m.diamond} /><mesh geometry={markShadow('ethereum')} material={m.contact} /></> }
        : { field: m.solField, children: <><mesh geometry={solanaMark()} material={m.bars} /><mesh geometry={markShadow('solana')} material={m.contact} /></> }}
    />
  )
}

/** The Bitcoin coin: the same blank, a warm gold field and the B in polished steel on both faces. */
export function BtcCoin({ detail = 'high', ...props }: GroupProps & { detail?: Detail }) {
  const m = useDeskMaterials()
  const face = { field: m.btcField, children: <><mesh geometry={bitcoinMark()} material={m.emblem} /><mesh geometry={markShadow('bitcoin')} material={m.contact} /></> }
  return <Blank {...props} detail={detail} heads={face} tails={face} />
}

/** An unmarked steel blank: rim, reeds and chapter ring, nothing on the brushed fields. */
export function BlankCoin({ detail = 'high', ...props }: GroupProps & { detail?: Detail }) {
  const m = useDeskMaterials()
  const face = { field: m.blankField }
  return <Blank {...props} detail={detail} heads={face} tails={face} />
}
