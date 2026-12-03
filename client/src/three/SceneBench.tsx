import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMotionValue } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { CANVAS_GL, StudioRig } from './models'
import { SPECIMEN_ANCHORS, SETTLEMENT, projectSettlement, type Vec3 } from './scenes/choreography'
import { SettlementScene } from './scenes/SettlementScene'
import { SpecimenScene, type FlippedCoins } from './scenes/SpecimenScene'

// Development only: the two figure scenes alone, in a canvas the size of their plates, for look-dev and for proving
// that each 3D object sits where its HTML label will be. Open
//   /__preview?c=three/SceneBench&scene=settlement&p=0.5
//   /__preview?c=three/SceneBench&scene=specimen&eth=1&sol=0
// Options:
//   p=0..1           settlement progress (a slider below the plate scrubs it, damped as on the page)
//   eth, sol=0|1     specimen faces (1 = tails); the buttons below flip them on the spring
//   grid=1           the shared screen-position anchors from 00-READ-FIRST.md (thin crosses and lines), and the
//                    measured screen position of each object's centre (rings), drawn over the canvas
//   imm=1            immediate: no damping or spring (the poster path)
//   w=768            plate width in px (the height follows the aspect)
// With grid=1 it publishes window.__bench = { anchors: { name: { left, top } }, frames } (measured centres, percent of
// the canvas, and the number of frames drawn) for the probe tool; window.__benchSet(p) and window.__benchFlip({...})
// drive the scenes from outside.

const PLATES = { settlement: [768, 504], specimen: [570, 404] } as const
type SceneName = keyof typeof PLATES

interface Anchor { label: string; left: number; top: number }

/** The anchors both sides of the contract work from (00-READ-FIRST.md, "Shared screen positions"). */
function specAnchors(scene: SceneName): { points: Anchor[]; rows: number[]; cols: number[]; clearBelow?: number } {
  if (scene === 'specimen') {
    const { ethereum, solana, bitcoin, clearBelow } = SPECIMEN_ANCHORS
    return { points: [{ label: 'ETH', ...ethereum }, { label: 'SOL', ...solana }, { label: 'BTC', ...bitcoin }], rows: [], cols: [], clearBelow }
  }
  const { laneZ, you, trader, lyingY, seatY } = SETTLEMENT
  const at = (label: string, p: Vec3) => ({ label, ...projectSettlement(p) })
  return {
    points: [
      at('seat', [0, seatY, laneZ.ethereum]),
      at('you·eth', [you, lyingY, laneZ.ethereum]), at('trader·eth', [trader, lyingY, laneZ.ethereum]),
      at('you·sol', [you, lyingY, laneZ.solana]), at('trader·sol', [trader, lyingY, laneZ.solana]),
    ],
    rows: [projectSettlement([0, 0, laneZ.ethereum]).top, projectSettlement([0, 0, laneZ.solana]).top],
    cols: [you, 0, trader].map((x) => projectSettlement([x, 0, 0]).left),
  }
}

const MEASURED: Record<SceneName, string[]> = {
  settlement: ['coin-user', 'coin-trader', 'fee-chip', 'stand'],
  specimen: ['coin-ethereum', 'coin-solana', 'coin-bitcoin'],
}

/** After each frame, projects the named objects' centres to the canvas and moves the measured rings there. */
function Measure({ names, rings }: { names: string[]; rings: RefObject<(HTMLDivElement | null)[]> }) {
  const scene = useThree((state) => state.scene)
  const v = useMemo(() => new THREE.Vector3(), [])
  const frames = useRef(0)
  useFrame(({ camera }) => {
    frames.current++
    const anchors: Record<string, { left: number; top: number }> = {}
    names.forEach((name, i) => {
      const object = scene.getObjectByName(name)
      if (!object) return
      object.getWorldPosition(v).project(camera)
      const left = (v.x + 1) * 50, top = (1 - v.y) * 50
      anchors[name] = { left: Math.round(left * 10) / 10, top: Math.round(top * 10) / 10 }
      const ring = rings.current[i]
      if (ring) { ring.style.left = `${left}%`; ring.style.top = `${top}%`; ring.style.display = object.visible ? '' : 'none' }
    })
    ;(window as Window & { __bench?: unknown }).__bench = { anchors, frames: frames.current }
  })
  return null
}

export default function SceneBench() {
  const q = useMemo(() => new URLSearchParams(window.location.search), [])
  const scene: SceneName = q.get('scene') === 'specimen' ? 'specimen' : 'settlement'
  const num = (key: string, fallback: number) => { const v = Number(q.get(key)); return q.get(key) !== null && Number.isFinite(v) ? v : fallback }
  const [aw, ah] = PLATES[scene]
  const width = num('w', aw), height = (width * ah) / aw
  const grid = q.get('grid') === '1', immediate = q.get('imm') === '1'
  const anchors = specAnchors(scene)
  const rings = useRef<(HTMLDivElement | null)[]>([])

  const progress = useMotionValue(THREE.MathUtils.clamp(num('p', 0), 0, 1))
  const [p, setP] = useState(progress.get())
  const [flipped, setFlipped] = useState<FlippedCoins>({ ethereum: q.get('eth') === '1', solana: q.get('sol') === '1' })
  // For the probe tool: drive the scene from outside.
  useEffect(() => {
    const w = window as Window & { __benchSet?: (value: number) => void; __benchFlip?: (next: FlippedCoins) => void }
    w.__benchSet = (value) => { setP(value); progress.set(value) }
    w.__benchFlip = setFlipped
  }, [progress])

  return (
    <div className="flex min-h-full flex-col items-start gap-4 bg-background p-6 font-mono text-[11.5px] uppercase tracking-[0.07em] text-ink-3">
      <div className="relative rounded-lg border border-rule bg-sunken" style={{ width, height }} data-bench={scene}>
        <Canvas className="absolute inset-0" dpr={[1, 2]} frameloop="demand" gl={CANVAS_GL} aria-hidden>
          <StudioRig />
          {scene === 'settlement'
            ? <SettlementScene progress={progress} immediate={immediate} />
            : <SpecimenScene flipped={flipped} onFlippedChange={setFlipped} immediate={immediate} />}
          {grid && <Measure names={MEASURED[scene]} rings={rings} />}
        </Canvas>
        {grid && (
          <div className="pointer-events-none absolute inset-0 text-[10px] text-[#ff5ea8]">
            {anchors.rows.map((top) => <div key={`r${top}`} className="absolute inset-x-0 border-t border-dashed border-[#ff5ea8]/60" style={{ top: `${top}%` }} />)}
            {anchors.cols.map((left) => <div key={`c${left}`} className="absolute inset-y-0 border-l border-dashed border-[#ff5ea8]/40" style={{ left: `${left}%` }} />)}
            {anchors.clearBelow !== undefined && (
              <div className="absolute inset-x-0 bottom-0 border-t border-dashed border-[#ffb020] bg-[#ffb020]/10 px-2 pt-1 text-[#ffb020]" style={{ top: `${anchors.clearBelow}%` }}>clear of models</div>
            )}
            {anchors.points.map((a) => (
              <div key={a.label} className="absolute" style={{ left: `${a.left}%`, top: `${a.top}%` }}>
                <div className="absolute -left-2.5 top-0 h-px w-5 bg-[#ff5ea8]" />
                <div className="absolute -top-2.5 left-0 h-5 w-px bg-[#ff5ea8]" />
                <div className="absolute left-2 top-1 whitespace-nowrap normal-case">{a.label} {a.left.toFixed(1)}/{a.top.toFixed(1)}</div>
              </div>
            ))}
            {MEASURED[scene].map((name, i) => (
              <div key={name} ref={(el) => { rings.current[i] = el }} className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#3df0ff]" title={name} />
            ))}
          </div>
        )}
      </div>
      {scene === 'settlement' ? (
        <label className="flex items-center gap-3">
          p
          <input
            type="range" min={0} max={1} step={0.005} value={p} className="w-[480px]"
            onChange={(e) => { const v = Number(e.target.value); setP(v); progress.set(v) }}
          />
          <span className="w-12 text-ink">{p.toFixed(3)}</span>
        </label>
      ) : (
        <div className="flex items-center gap-3">
          {(['ethereum', 'solana'] as const).map((chain) => (
            <button key={chain} type="button" className="rounded-md border border-rule-strong px-3 py-2 text-ink" onClick={() => setFlipped((f) => ({ ...f, [chain]: !f[chain] }))}>
              Flip {chain} · {flipped[chain] ? 'tails' : 'heads'}
            </button>
          ))}
        </div>
      )}
      {grid && <p className="normal-case">pink: shared anchors from the spec · cyan rings: measured object centres</p>}
    </div>
  )
}
