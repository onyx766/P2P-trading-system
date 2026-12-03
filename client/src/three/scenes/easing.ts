// Timing helpers for the scenes (no three.js needed).

/** CSS cubic-bezier(x1, y1, x2, y2) as a function of progress 0..1, solved the way browsers do it. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  const x = (t: number) => ((ax * t + bx) * t + cx) * t
  const y = (t: number) => ((ay * t + by) * t + cy) * t
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx
  return (progress: number) => {
    if (progress <= 0) return 0
    if (progress >= 1) return 1
    // Newton's method on x(t) = progress, then bisection if it stalls.
    let t = progress
    for (let i = 0; i < 8; i++) {
      const error = x(t) - progress
      if (Math.abs(error) < 1e-6) return y(t)
      const slope = dx(t)
      if (Math.abs(slope) < 1e-6) break
      t -= error / slope
    }
    let lo = 0, hi = 1
    t = progress
    for (let i = 0; i < 40 && hi - lo > 1e-6; i++) {
      if (x(t) < progress) lo = t
      else hi = t
      t = (lo + hi) / 2
    }
    return y(t)
  }
}
