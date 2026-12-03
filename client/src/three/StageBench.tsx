import { useEffect, useRef, useState } from 'react'
import { ClosingStill, HeroStage, useLive3D } from './stages'

// Development only: the stage machinery on a page that scrolls, to check the hand-over and that frames stop.
//   /__preview?c=three/StageBench            normal rules (headless Chrome gets posters: its WebGL is software)
//   /__preview?c=three/StageBench&3d=live    force the live canvas   ·   &3d=poster   force the poster
// A hero-sized stage at the top (tracking the pointer over its section), a long gap, then the closing still.
// The panel at the top left reads window.__stages (frames drawn, frame loop, hand-over) twice a second.

type Stats = Record<string, Record<string, unknown>>

function Readout() {
  const live = useLive3D()
  const [stats, setStats] = useState<Stats>({})
  useEffect(() => {
    const timer = window.setInterval(() => setStats({ ...((window as Window & { __stages?: Stats }).__stages ?? {}) }), 500)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <pre className="fixed top-2 left-2 z-50 rounded-sm border border-rule bg-surface-1 px-3 py-2 font-mono text-[11px] leading-[1.5] text-ink-2" data-bench-readout>
      {`live3D ${live}\n`}
      {Object.entries(stats).map(([name, s]) => `${name}: ${Object.entries(s).map(([k, v]) => `${k} ${typeof v === 'number' ? Math.round(v * 100) / 100 : String(v)}`).join(' · ')}`).join('\n')}
    </pre>
  )
}

export default function StageBench() {
  const hero = useRef<HTMLElement | null>(null)
  return (
    <div className="bg-background">
      <Readout />
      <section ref={hero} className="grid h-[720px] grid-cols-[1fr_minmax(0,733px)]" data-bench-hero>
        <div />
        <div className="relative" style={{ background: 'radial-gradient(55% 45% at 55% 62%, #171B19, transparent)' }}>
          <HeroStage pointerTarget={hero} />
        </div>
      </section>
      <div className="h-[1800px] border-t border-rule" />
      <section className="relative h-[520px] border-y border-rule bg-sunken" data-bench-closing>
        <div className="absolute right-0 bottom-0 aspect-[21/9] w-[62%]">
          <ClosingStill className="size-full" />
        </div>
      </section>
    </div>
  )
}
