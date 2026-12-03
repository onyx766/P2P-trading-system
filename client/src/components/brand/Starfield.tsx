import { useEffect, useRef } from 'react'

interface Star { x: number; y: number; z: number; r: number; phase: number; speed: number; tint: string }
interface Meteor { x: number; y: number; vx: number; vy: number; len: number; life: number; max: number }

const TINTS = ['255,255,255', '255,255,255', '255,255,255', '190,235,255', '120,240,220']

/** Canvas starfield: twinkling stars at three depths, pointer and scroll parallax, and the occasional shooting
    star. Honors prefers-reduced-motion (one static frame) and pauses while the tab is hidden. */
export function Starfield({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0, H = 0, raf = 0, last = 0, nextMeteor = 1500
    let stars: Star[] = []
    const meteors: Meteor[] = []
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }

    function seed() {
      const count = Math.min(420, Math.round((W * H) / 3800))
      stars = Array.from({ length: count }, () => {
        const z = Math.random() // depth: 0 far … 1 near
        return {
          x: Math.random() * W, y: Math.random() * H, z,
          r: 0.35 + z * z * 1.4,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.6,
          tint: TINTS[(Math.random() * TINTS.length) | 0],
        }
      })
    }

    function spawnMeteor() {
      const speed = 0.7 + Math.random() * 0.5 // px per ms
      const angle = Math.PI * (0.8 + Math.random() * 0.1) // heading down-left (canvas y grows downward)
      meteors.push({
        x: W * (0.35 + Math.random() * 0.65), y: -20 + Math.random() * H * 0.35,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        len: 120 + Math.random() * 120, life: 0, max: 900 + Math.random() * 700,
      })
    }

    function draw(t: number, dt: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, W, H)
      pointer.x += (pointer.tx - pointer.x) * 0.04
      pointer.y += (pointer.ty - pointer.y) * 0.04
      const scroll = window.scrollY || 0

      for (const s of stars) {
        s.x -= dt * 0.004 * (0.2 + s.z) // slow drift, nearer stars move faster
        if (s.x < -4) s.x += W + 8
        const x = s.x + pointer.x * 18 * s.z
        let y = s.y + pointer.y * 12 * s.z - scroll * 0.12 * s.z
        y = ((y % H) + H) % H
        const twinkle = 0.5 + 0.5 * Math.sin(t * 0.001 * s.speed + s.phase)
        const a = (0.25 + 0.75 * twinkle) * (0.35 + 0.65 * s.z)
        ctx.fillStyle = `rgba(${s.tint},${a.toFixed(3)})`
        ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.2832); ctx.fill()
        if (s.r > 1.3 && twinkle > 0.85) { // brief cross-shaped glint on the brightest stars
          ctx.strokeStyle = `rgba(${s.tint},${(a * 0.35).toFixed(3)})`
          ctx.lineWidth = 0.6
          ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke()
        }
      }

      if (!reduce && t > nextMeteor) { spawnMeteor(); nextMeteor = t + 3000 + Math.random() * 6000 }
      for (let m = meteors.length - 1; m >= 0; m--) {
        const me = meteors[m]
        me.life += dt; me.x += me.vx * dt; me.y += me.vy * dt
        const p = me.life / me.max
        if (p >= 1) { meteors.splice(m, 1); continue }
        const fade = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85
        const norm = Math.hypot(me.vx, me.vy)
        const tx = me.x - (me.vx / norm) * me.len, ty = me.y - (me.vy / norm) * me.len
        const g = ctx.createLinearGradient(me.x, me.y, tx, ty)
        g.addColorStop(0, `rgba(220,255,250,${(0.95 * fade).toFixed(3)})`)
        g.addColorStop(0.3, `rgba(94,234,212,${(0.45 * fade).toFixed(3)})`)
        g.addColorStop(1, 'rgba(94,234,212,0)')
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round'
        ctx.beginPath(); ctx.moveTo(me.x, me.y); ctx.lineTo(tx, ty); ctx.stroke()
        ctx.fillStyle = `rgba(255,255,255,${fade.toFixed(3)})`
        ctx.beginPath(); ctx.arc(me.x, me.y, 1.6, 0, 6.2832); ctx.fill()
      }
    }

    function resize() {
      if (!canvas || !ctx) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = canvas.clientWidth; H = canvas.clientHeight
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seed()
      if (reduce) draw(0, 0)
    }

    function frame(t: number) {
      const dt = last ? Math.min(t - last, 50) : 16
      last = t
      draw(t, dt)
      raf = requestAnimationFrame(frame)
    }
    const start = () => { if (!raf && !reduce) { last = 0; raf = requestAnimationFrame(frame) } }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }
    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2
    }
    const onScroll = () => { if (reduce) draw(0, 0) }
    const onVisibility = () => (document.hidden ? stop() : start())

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    start()
    return () => {
      stop()
      observer.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={ref} className={className} />
}
