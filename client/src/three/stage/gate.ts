import { useSyncExternalStore } from 'react'

// Who gets live WebGL, and when the 3D code may be fetched. This module ships with the page itself, so it must
// never import three.js: everything heavy is loaded later, behind afterLoadIdle().
//
// Live 3D needs all of: a WebGL2 context that is not software-rendered; no prefers-reduced-motion; a window at least
// 1024px wide with a fine pointer (so phones and most tablets always get posters); Save-Data off; at least 4 cores and
// 4 GB of memory where the browser reports them; and no earlier fallback in this visit. The URL switch ?3d=live or
// ?3d=poster overrides all of it (headless Chrome renders WebGL in software, so tests need to force the canvas).

const FLAG = 'desk:3d-posters'
const REDUCED = '(prefers-reduced-motion: reduce)'
const DESKTOP = '(min-width: 1024px) and (pointer: fine)'

export type Override = 'live' | 'poster' | null

/** The ?3d= debug switch: 'live' forces the canvas (no gate, no frame-rate fallback), 'poster' forces the poster. */
export function override(): Override {
  const value = new URLSearchParams(window.location.search).get('3d')
  return value === 'live' || value === 'poster' ? value : null
}

/**
 * Development-only test switches (ignored in production builds):
 *   ?3dhold     the live scene stays on its time-zero pose after the hand-over (to compare it with the poster);
 *   ?3dnoprobe  skips the software-renderer probe, so headless Chrome runs the real gate and the frame-rate fallback.
 */
export function devSwitch(name: '3dhold' | '3dnoprobe'): boolean {
  return import.meta.env.DEV && new URLSearchParams(window.location.search).has(name)
}

// Media query lists are made once and kept: reading .matches is cheap, creating them is not.
let queries: MediaQueryList[] | undefined
const mediaQueries = () => (queries ??= [window.matchMedia(REDUCED), window.matchMedia(DESKTOP)])

// Set when a canvas gave up in this visit (too slow, or the GPU dropped the context). Kept in sessionStorage so later
// pages of the visit go straight to posters; mirrored in memory for browsers that refuse storage.
let fellBack = false
function readFlag() {
  if (fellBack) return true
  try { return window.sessionStorage.getItem(FLAG) === '1' } catch { return false }
}

// undefined until probed. Probing creates a real context, so it waits until the 3D code is about to load.
let webgl2: boolean | undefined

function compute(): boolean {
  const forced = override()
  if (forced) return forced === 'live'
  if (readFlag() || webgl2 === false || typeof WebGL2RenderingContext === 'undefined') return false
  const [reduced, desktop] = mediaQueries()
  if (reduced.matches || !desktop.matches) return false
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
  if (nav.connection?.saveData) return false
  if (nav.hardwareConcurrency > 0 && nav.hardwareConcurrency < 4) return false
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false
  return true
}

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((listener) => listener())

function subscribe(listener: () => void) {
  if (!listeners.size) mediaQueries().forEach((query) => query.addEventListener('change', emit))
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (!listeners.size) mediaQueries().forEach((query) => query.removeEventListener('change', emit))
  }
}

/** True when this visitor gets live WebGL. Follows reduced-motion and window-size changes and any fallback. */
export function useLiveAllowed(): boolean {
  return useSyncExternalStore(subscribe, compute, () => false)
}

/**
 * Creates and immediately releases a WebGL2 context, once per page load. A context that the browser would only
 * give through a software renderer counts as no context: that machine is better served by the poster.
 */
export function probeWebGL2(): boolean {
  if (override() === 'live' || devSwitch('3dnoprobe')) return true
  if (webgl2 === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
      webgl2 = gl !== null
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      webgl2 = false
    }
    if (!webgl2) emit()
  }
  return webgl2
}

/** A canvas gave up (frame rate or lost context): posters for every stage, for the rest of the visit. */
export function markFallback() {
  if (override() === 'live') return
  fellBack = true
  try { window.sessionStorage.setItem(FLAG, '1') } catch { /* storage refused: the in-memory flag still holds */ }
  emit()
}

let idle: Promise<void> | undefined
/**
 * Resolves once the window has loaded and the browser is idle (at most 2 s after load), so the 3D code never competes
 * with the page's own first paint. Shared by every stage: the chunk is requested once.
 */
export function afterLoadIdle(): Promise<void> {
  idle ??= new Promise<void>((resolve) => {
    const whenIdle = () => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => resolve(), { timeout: 2000 })
      else window.setTimeout(resolve, 1)
    }
    if (document.readyState === 'complete') whenIdle()
    else window.addEventListener('load', whenIdle, { once: true })
  })
  return idle
}
