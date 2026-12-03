import { Canvas, addAfterEffect, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import type * as THREE from 'three'
import { BITCOIN_PATH, ETHEREUM_POINTS, PLACEMENT, SOLANA_PATHS, TETHER_PATH } from './coin/marks'
import { BlankCoin, BtcCoin, CANVAS_GL, COIN, EscrowStand, FeeChip, PEDESTAL, Pedestal, STAND, StudioRig, UsdtCoin, type Detail } from './models'

// Development only: the look-dev bench for the 3D models. Open /__preview?c=three/Gallery&h=700 and steer it with
// the query string:
//   m=usdt-eth|usdt-sol|btc|blank|stand|chip|pedestal|all   which model (default all)
//   rx, ry, rz   model rotation in degrees (ry=180 shows tails)
//   spin=1       slow turntable
//   ref=1        the flat 2D mark beside the model, at the same scale, for comparison (single coins only)
//   bg=desk|sunken   page colour behind the transparent canvas
//   fit=1        stand and pedestal shown with a coin seated (and the chip in its well); locked=0..1 sets the strip
//   detail=low   the low geometry tier (coins)
//   zoom=2       closer; px, py pan the view (scene units), to inspect a detail
//   el, az       camera elevation and azimuth in degrees (single props default to el=32, as the figures see them)
//   m=ball       a chrome ball: one picture of the whole studio, for judging the lighting
// After every frame it publishes window.__three = { triangles, calls, geometries } for the probe tool.

type ModelName = 'usdt-eth' | 'usdt-sol' | 'btc' | 'blank' | 'stand' | 'chip' | 'pedestal' | 'ball'
const MODELS: ModelName[] = ['usdt-eth', 'usdt-sol', 'btc', 'blank', 'stand', 'chip', 'pedestal']
const isProp = (m: ModelName) => m === 'stand' || m === 'chip' || m === 'pedestal'
const FOV = 24
const rad = (deg: number) => (deg * Math.PI) / 180

interface Stats { triangles: number; calls: number; geometries: number }

/** Copies the renderer's counters to window.__three after each frame. */
function PublishStats() {
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    const stats: Stats = { triangles: 0, calls: 0, geometries: 0 }
    ;(window as Window & { __three?: Stats }).__three = stats
    let frames = 0
    return addAfterEffect(() => {
      stats.triangles = gl.info.render.triangles
      stats.calls = gl.info.render.calls
      stats.geometries = gl.info.memory.geometries
      // The first frame also bakes the environment, which muddles the counters: draw a few more when idle.
      // (Asked for on the next tick: a request made from inside the frame loop is dropped when the loop goes idle.)
      if (frames++ < 3) requestAnimationFrame(() => invalidate())
    })
  }, [gl, invalidate])
  return null
}

/** Applies the query-string rotation and, when asked, turns the model slowly. */
function Turntable({ rotation, spin, children }: { rotation: [number, number, number]; spin: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (spin && ref.current) ref.current.rotation.y += dt * 0.5 })
  return <group rotation-x={rotation[0]} rotation-z={rotation[2]}><group ref={ref} rotation-y={rotation[1]}>{children}</group></group>
}

function Model({ name, fit, locked, detail }: { name: ModelName; fit: boolean; locked: number; detail: Detail }) {
  switch (name) {
    case 'usdt-eth': return <UsdtCoin chain="ethereum" detail={detail} />
    case 'usdt-sol': return <UsdtCoin chain="solana" detail={detail} />
    case 'btc': return <BtcCoin detail={detail} />
    case 'blank': return <BlankCoin detail={detail} />
    case 'ball': return <mesh><sphereGeometry args={[1, 96, 64]} /><meshStandardMaterial color="#ffffff" metalness={1} roughness={0.03} /></mesh>
    case 'chip': return <FeeChip scale={3} position-y={-0.05} />
    case 'stand': return (
      <group position-y={fit ? -0.75 : -0.17}>
        <EscrowStand locked={locked} />
        {fit && <UsdtCoin chain="ethereum" scale={0.8} position-y={STAND.seatY + 0.8} />}
        {fit && <FeeChip position={STAND.feeWell} />}
      </group>
    )
    case 'pedestal': return (
      <group position-y={fit ? -0.9 : -0.045}>
        <Pedestal />
        {fit && <UsdtCoin chain="solana" position-y={PEDESTAL.seatY + COIN.radius} />}
      </group>
    )
  }
}

/** The flat mark of the face that is towards the camera, drawn at the scale of the 3D coin beside it. */
function Reference({ name, tails, viewHeight }: { name: ModelName; tails: boolean; viewHeight: number }) {
  const place = (p: { scale: number; cx: number; cy: number }) => `scale(${p.scale}) translate(${-p.cx} ${-p.cy})`
  const pts = (...names: (keyof typeof ETHEREUM_POINTS)[]) => names.map((n) => ETHEREUM_POINTS[n].join(',')).join(' ')
  const inlayR = (COIN.inlayInner + COIN.inlayOuter) / 2, inlayW = COIN.inlayOuter - COIN.inlayInner
  let field = '#1F9E7A', mark: ReactNode
  if (name === 'btc') {
    field = '#C9801F'
    mark = <path d={BITCOIN_PATH} fill="#F2F4F3" transform={place(PLACEMENT.bitcoin)} />
  } else if (name === 'blank') {
    field = '#C9CECC'
  } else if (!tails) {
    mark = (
      <>
        <circle r={inlayR} fill="none" strokeWidth={inlayW} stroke={name === 'usdt-eth' ? '#6F86F0' : 'url(#ref-sol-ring)'} />
        <path d={TETHER_PATH} fill="#F2F4F3" transform={place(PLACEMENT.tether)} />
      </>
    )
  } else if (name === 'usdt-eth') {
    field = '#5468D6'
    mark = (
      <g transform={place(PLACEMENT.ethereum)}>
        <polygon points={pts('top', 'left', 'waist')} fill="#C9D2FF" />
        <polygon points={pts('top', 'right', 'waist')} fill="#8E9BEA" />
        <polygon points={pts('left', 'waist', 'crown')} fill="#E8ECFF" />
        <polygon points={pts('lowerLeft', 'tip', 'notch')} fill="#C9D2FF" />
        <polygon points={pts('notch', 'tip', 'lowerRight')} fill="#8E9BEA" />
      </g>
    )
  } else {
    field = '#0E0E13'
    mark = <g transform={place(PLACEMENT.solana)}>{SOLANA_PATHS.map((d) => <path key={d} d={d} fill="url(#ref-sol)" />)}</g>
  }
  const width = viewHeight * 1.2
  return (
    <svg viewBox={`${-width / 2} ${-viewHeight / 2} ${width} ${viewHeight}`} className="h-full w-[42%] shrink-0" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="ref-sol" gradientUnits="userSpaceOnUse" x1="0" y1="312" x2="398" y2="0">
          <stop offset="0" stopColor="#9945FF" /><stop offset=".55" stopColor="#43B4CA" /><stop offset="1" stopColor="#14F195" />
        </linearGradient>
        <linearGradient id="ref-sol-ring" gradientUnits="userSpaceOnUse" x1={-0.5 * COIN.inlayOuter} y1={0.866 * COIN.inlayOuter} x2={0.5 * COIN.inlayOuter} y2={-0.866 * COIN.inlayOuter}>
          <stop offset="0" stopColor="#9945FF" /><stop offset=".55" stopColor="#43B4CA" /><stop offset="1" stopColor="#14F195" />
        </linearGradient>
      </defs>
      <circle r={COIN.radius} fill="#E6E9E8" />
      <circle r={COIN.fieldRadius} fill={field} />
      {mark}
    </svg>
  )
}

export default function Gallery() {
  const q = useMemo(() => new URLSearchParams(window.location.search), [])
  const num = (key: string, fallback = 0) => { const v = Number(q.get(key)); return q.get(key) !== null && Number.isFinite(v) ? v : fallback }
  const requested = q.get('m') ?? 'all'
  const single = requested === 'ball' ? 'ball' : MODELS.find((m) => m === requested)
  const spin = q.get('spin') === '1', fit = q.get('fit') === '1', locked = num('locked')
  const detail: Detail = q.get('detail') === 'low' ? 'low' : 'high'
  const rotation: [number, number, number] = [rad(num('rx')), rad(num('ry')), rad(num('rz'))]
  const zoom = num('zoom', 1) || 1
  const background = q.get('bg') === 'sunken' ? '#050706' : '#0A0D0C'

  // Distance at which `viewHeight` scene units fill the canvas from top to bottom.
  const viewHeight = (single ? (single === 'chip' ? 2.4 : fit && isProp(single) ? 3.6 : 2.9) : 7.4) / zoom
  const distance = viewHeight / 2 / Math.tan(rad(FOV / 2))
  // Props are furniture seen from above. Alone, the camera is raised over them, as in the figures (the studio stays
  // upright, so reflections are the ones a scene will show); in the overview they are simply tipped forward.
  const tilt = (m: ModelName) => (!single && isProp(m) ? rad(32) : 0)
  const elevation = rad(num('el', single && isProp(single) ? 32 : 0)), azimuth = rad(num('az'))
  const eye: [number, number, number] = [distance * Math.cos(elevation) * Math.sin(azimuth), distance * Math.sin(elevation), distance * Math.cos(elevation) * Math.cos(azimuth)]
  const showReference = q.get('ref') === '1' && single !== undefined && !isProp(single)
  const tails = Math.cos(rotation[1]) < 0

  return (
    <div className="flex size-full min-h-[320px]" style={{ background }}>
      {showReference && single && <Reference name={single} tails={tails} viewHeight={viewHeight} />}
      <div className="relative min-w-0 flex-1">
        <Canvas className="absolute inset-0" dpr={[1, 2]} frameloop={spin ? 'always' : 'demand'} gl={CANVAS_GL} camera={{ fov: FOV, position: eye, near: 1, far: 100 }} aria-hidden>
          <StudioRig />
          <PublishStats />
          {single ? (
            <group position={[-num('px'), -num('py'), 0]}>
              <Turntable rotation={rotation} spin={spin}>
                <Model name={single} fit={fit} locked={locked} detail={detail} />
              </Turntable>
            </group>
          ) : (
            MODELS.map((m, i) => {
              const coin = !isProp(m)
              const position: [number, number, number] = coin ? [(i - 1.5) * 2.7, 1.55, 0] : [[-3.3, 0.2, 3.3][i - 4], -1.85, 0]
              return (
                <group key={m} position={position}>
                  <Turntable rotation={[rotation[0] + tilt(m), rotation[1], rotation[2]]} spin={spin}>
                    <Model name={m} fit={fit} locked={locked} detail={detail} />
                  </Turntable>
                </group>
              )
            })
          )}
        </Canvas>
      </div>
    </div>
  )
}
