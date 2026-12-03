import { PerformanceMonitor, type PerformanceMonitorApi } from '@react-three/drei'
import { Canvas, addAfterEffect, useFrame, useThree } from '@react-three/fiber'
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CANVAS_GL, StudioRig } from '../models'
import { devRecord } from './dev'

// The live canvas of a 3D stage. This module pulls in three.js and is only ever loaded through a dynamic import from
// Stage.tsx, after the window has loaded and the browser is idle.
//
// Every stage canvas is the same: transparent over the page (so it sits on the page background exactly like its
// poster), CANVAS_GL (tone mapping must be in the gl prop, see rig/StudioRig.tsx), exactly one StudioRig, pixel ratio
// between 1 and 2. While it runs it watches its own frame rate: below about 45 fps it lowers the pixel ratio
// (2, then 1.5, then 1); still below 28 fps at 1 it gives up, and the stage returns to its poster for the rest of the
// visit. A lost WebGL context, or a scene that throws, does the same.

export type StageFrameloop = 'always' | 'demand' | 'never'

export interface LiveCanvasProps {
  /** For the dev-only counters. */
  name: string
  frameloop: StageFrameloop
  /** Receive pointer events (dragging a coin). Otherwise the canvas lets every pointer and wheel event through. */
  interactive: boolean
  /** Watch the frame rate and fall back when it is too low (off under ?3d=live). */
  guard: boolean
  /** Called once the first frame is on screen. */
  onFirstFrame: () => void
  /** The canvas cannot go on (too slow, lost context, a scene error): show the poster instead. */
  onFallback: () => void
  children: ReactNode
}

/** Frame rate below which the pixel ratio steps down, and below which (at ratio 1) the canvas gives up. */
const LOW_FPS = 45
const GIVE_UP_FPS = 28
/** Pixel-ratio caps to step down through. The ratio itself is never above the screen's own. */
const CAPS = [2, 1.5, 1]

const BOUNDS = (): [number, number] => [LOW_FPS, Number.POSITIVE_INFINITY]

/** Tells the stage when the first frame has been drawn. */
function FirstFrame({ onDrawn }: { onDrawn: () => void }) {
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    done.current = true
    // The frame is rendered right after this callback; by the next animation frame it is on screen.
    requestAnimationFrame(() => onDrawn())
  })
  return null
}

/**
 * drei's PerformanceMonitor, measuring only unbroken runs of frames. A frame that follows a pause (a demand canvas
 * at rest, or the stage off-screen or in a hidden tab) starts a fresh measurement instead of reading as one very slow
 * frame. A pause is known for certain, not guessed from timing: either the frame loop changed, or at the end of the
 * previous frame no further frame was queued. So a device that is simply slow is still measured as slow.
 */
function FrameRateGuard({ frameloop, cap, onCap, onGiveUp }: { frameloop: StageFrameloop; cap: number; onCap: (cap: number) => void; onGiveUp: () => void }) {
  const [run, setRun] = useState(0)
  const get = useThree((state) => state.get)
  const flow = useRef({ drawn: false, queued: true })
  // After every loop tick: did this canvas draw, and has it asked for another frame?
  useEffect(() => addAfterEffect(() => {
    const f = flow.current
    if (!f.drawn) return
    f.drawn = false
    const state = get()
    f.queued = state.frameloop === 'always' || state.internal.frames > 0
  }), [get])
  // Priority -1: runs before the monitor's own frame callback.
  useFrame(() => {
    const f = flow.current
    if (!f.queued) { f.queued = true; setRun((r) => r + 1) }
    f.drawn = true
  }, -1)
  const onDecline = useCallback((api: PerformanceMonitorApi) => {
    const ratio = Math.min(cap, Math.max(1, window.devicePixelRatio || 1))
    const lower = CAPS.find((c) => c < ratio - 0.01)
    if (lower !== undefined) onCap(lower)
    else if (api.averages.filter((fps) => fps < GIVE_UP_FPS).length > api.averages.length * 0.75) onGiveUp()
  }, [cap, onCap, onGiveUp])
  return <PerformanceMonitor key={`${frameloop}-${run}`} bounds={BOUNDS} onDecline={onDecline} />
}

/**
 * Asks for a frame whenever the loop is switched back on. A 'demand' scene that changed while its stage was
 * off-screen (the loop at 'never') has already asked for its frame, and that request is not replayed.
 */
function Wake() {
  const invalidate = useThree((state) => state.invalidate)
  // The canvas's own value, so the request comes after the loop has really been switched on (invalidate() is
  // ignored while it is 'never').
  const frameloop = useThree((state) => state.frameloop)
  useEffect(() => {
    if (frameloop !== 'never') invalidate()
  }, [frameloop, invalidate])
  return null
}

/** A lost WebGL context (driver reset, GPU memory pressure) ends the canvas. */
function ContextGuard({ onLost }: { onLost: () => void }) {
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    const canvas = gl.domElement
    const lost = () => onLost()
    canvas.addEventListener('webglcontextlost', lost)
    return () => canvas.removeEventListener('webglcontextlost', lost)
  }, [gl, onLost])
  return null
}

/** Development only: counts frames and keeps the renderer's numbers in window.__stages[name]. */
function DevStats({ name }: { name: string }) {
  useFrame(({ gl }) => {
    const record = devRecord(name)
    record.frames = (Number(record.frames) || 0) + 1
    record.dpr = gl.getPixelRatio()
    record.calls = gl.info.render.calls
    record.triangles = gl.info.render.triangles
  })
  return null
}

/** Catches an error thrown while rendering the scene, so a WebGL problem costs the canvas, never the page. */
class CanvasBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** The canvas of a 3D stage. Fills its (positioned) parent. */
export function LiveCanvas({ name, frameloop, interactive, guard, onFirstFrame, onFallback, children }: LiveCanvasProps) {
  const [cap, setCap] = useState(CAPS[0])
  return (
    <CanvasBoundary onError={onFallback}>
      <Canvas
        gl={CANVAS_GL}
        dpr={[1, cap]}
        frameloop={frameloop}
        // The stage never moves the pointer through 3D space by scrolling, so scroll tracking is not needed.
        resize={{ scroll: false }}
        style={{ position: 'absolute', inset: 0, pointerEvents: interactive ? 'auto' : 'none' }}
        aria-hidden
      >
        <StudioRig />
        <FirstFrame onDrawn={onFirstFrame} />
        <ContextGuard onLost={onFallback} />
        <Wake />
        {guard && <FrameRateGuard frameloop={frameloop} cap={cap} onCap={setCap} onGiveUp={onFallback} />}
        {import.meta.env.DEV && <DevStats name={name} />}
        {children}
      </Canvas>
    </CanvasBoundary>
  )
}
