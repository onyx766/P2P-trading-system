import * as THREE from 'three'

// Small mesh-building helpers shared by the coin, the marks and the props. Everything here runs once per page load
// (results are cached by the callers); nothing in this folder allocates while a scene is running.

export type Pt = readonly [number, number]

/** Collects vertices and triangles, then turns them into a BufferGeometry. */
export class Soup {
  private pos: number[] = []
  private nor: number[] = []
  private uv: number[] = []
  private tan: number[] = []
  private idx: number[] = []

  get count() { return this.pos.length / 3 }
  get triangles() { return this.idx.length / 3 }

  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number) {
    this.pos.push(x, y, z)
    this.nor.push(nx, ny, nz)
    return this.count - 1
  }

  /** Polar UV plus a tangent, for surfaces that are brushed (anisotropic). */
  brush(u: number, v: number, tx: number, ty: number, tz: number) {
    this.uv.push(u, v)
    this.tan.push(tx, ty, tz, 1)
  }

  tri(a: number, b: number, c: number) { this.idx.push(a, b, c) }
  quad(a: number, b: number, c: number, d: number) { this.idx.push(a, b, c, a, c, d) }

  /** A flat triangle with its own three vertices, facing the way its corners turn anticlockwise. */
  flatTri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize()
    this.tri(this.vert(a.x, a.y, a.z, n.x, n.y, n.z), this.vert(b.x, b.y, b.z, n.x, n.y, n.z), this.vert(c.x, c.y, c.z, n.x, n.y, n.z))
  }

  /** A flat quad with its own four vertices. */
  flatQuad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize()
    const i = this.vert(a.x, a.y, a.z, n.x, n.y, n.z)
    this.vert(b.x, b.y, b.z, n.x, n.y, n.z)
    this.vert(c.x, c.y, c.z, n.x, n.y, n.z)
    this.vert(d.x, d.y, d.z, n.x, n.y, n.z)
    this.quad(i, i + 1, i + 2, i + 3)
  }

  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    if (this.tan.length) g.setAttribute('tangent', new THREE.Float32BufferAttribute(this.tan, 4))
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1))
    g.computeBoundingSphere()
    return g
  }
}

/**
 * Revolves a half cross-section (points as [radius, height]) around the Z axis.
 * Every profile segment gets its own pair of vertex rings, so shading is smooth around the axis and hard between
 * segments: a chamfer is a real facet with one normal, which is what makes its highlight crisp.
 * With `brushed`, polar UVs and a tangent that runs around the circumference are written too.
 */
export function revolve(soup: Soup, profile: readonly Pt[], segments: number, brushed = false) {
  for (let k = 0; k < profile.length - 1; k++) {
    const [r0, z0] = profile[k], [r1, z1] = profile[k + 1]
    const dr = r1 - r0, dz = z1 - z0, len = Math.hypot(dr, dz)
    if (len < 1e-9) continue
    const nr = -dz / len, nz = dr / len
    const first = soup.count
    // One extra column closes the circle without sharing vertices across the seam (the UVs differ there).
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      soup.vert(r0 * c, r0 * s, z0, nr * c, nr * s, nz)
      soup.vert(r1 * c, r1 * s, z1, nr * c, nr * s, nz)
      if (brushed) { soup.brush(i / segments, r0, -s, c, 0); soup.brush(i / segments, r1, -s, c, 0) }
    }
    for (let i = 0; i < segments; i++) {
      const a = first + i * 2, b = a + 1, a2 = a + 2, b2 = a + 3
      // A ring of zero radius is a single point: skip the triangle that would collapse onto it.
      if (r1 > 1e-9) soup.tri(a, b, b2)
      if (r0 > 1e-9) soup.tri(a, b2, a2)
    }
  }
}

export interface Outline { outer: THREE.Vector2[]; holes: THREE.Vector2[][] }

export interface ReliefOptions {
  /** Height of the vertical wall above z = 0. */
  depth: number
  /** Height of the chamfer on top of the wall. */
  bevel: number
  /** How far the chamfer leans in from the outline. */
  inset: number
  /** Facets in the chamfer (1 = a single 45 degree style cut). */
  steps: number
  /** The wall starts this far below z = 0, so it is buried in whatever it stands on. */
  sink?: number
  /** Corners sharper than this (radians) stay hard; gentler ones are shaded smooth along the outline. */
  crease?: number
}

function cleanLoop(points: THREE.Vector2[], wantClockwise: boolean) {
  const out: THREE.Vector2[] = []
  for (const p of points) if (!out.length || out[out.length - 1].distanceTo(p) > 1e-5) out.push(p)
  if (out.length > 1 && out[0].distanceTo(out[out.length - 1]) <= 1e-5) out.pop()
  if (THREE.ShapeUtils.isClockWise(out) !== wantClockwise) out.reverse()
  return out
}

/**
 * Raises flat outlines into a relief: a vertical wall on the exact outline, a faceted chamfer leaning in from it,
 * and a flat top. Used instead of three's ExtrudeGeometry because that one builds a hidden back face and shades
 * every curve segment as a flat facet; here curves are shaded smooth along the outline while the wall, each
 * chamfer facet and the top stay separate hard facets, so each catches its own highlight. Outlines are in final
 * units, Y up.
 */
export function relief(soup: Soup, outlines: Outline[], o: ReliefOptions) {
  const creaseDot = Math.cos(o.crease ?? 0.56)
  const layers: { z: number; off: number }[] = [{ z: -(o.sink ?? 0), off: 0 }, { z: o.depth, off: 0 }]
  for (let j = 1; j <= o.steps; j++) {
    const a = (j / o.steps) * Math.PI / 2
    layers.push({ z: o.depth + o.bevel * Math.sin(a), off: o.inset * (1 - Math.cos(a)) })
  }
  const top = layers[layers.length - 1]

  for (const outline of outlines) {
    // Outer loops anticlockwise and holes clockwise: the solid is then always on the left of the direction of travel.
    const loops = [cleanLoop(outline.outer, false), ...outline.holes.map((h) => cleanLoop(h, true))]
    const caps: THREE.Vector2[][] = []

    for (const loop of loops) {
      const n = loop.length
      // Per edge: the unit normal pointing into the solid. Per corner: the mitre that keeps both edges offset equally.
      const inward = loop.map((p, i) => { const q = loop[(i + 1) % n]; const d = new THREE.Vector2(q.x - p.x, q.y - p.y).normalize(); return new THREE.Vector2(-d.y, d.x) })
      const mitre = loop.map((_, i) => {
        const a = inward[(i + n - 1) % n], b = inward[i]
        const m = new THREE.Vector2().addVectors(a, b).divideScalar(Math.max(0.35, 1 + a.dot(b)))
        return m.clampLength(0, 2.5)
      })
      const soft = loop.map((_, i) => inward[(i + n - 1) % n].dot(inward[i]) > creaseDot)
      const outwardAt = (corner: number, edge: number) => {
        if (!soft[corner]) return inward[edge].clone().negate()
        return new THREE.Vector2().addVectors(inward[(corner + n - 1) % n], inward[corner]).normalize().negate()
      }
      const at = (i: number, layer: { z: number; off: number }) => new THREE.Vector3(loop[i].x + mitre[i].x * layer.off, loop[i].y + mitre[i].y * layer.off, layer.z)

      for (let l = 0; l < layers.length - 1; l++) {
        const lo = layers[l], hi = layers[l + 1]
        const rise = hi.z - lo.z, lean = hi.off - lo.off, len = Math.hypot(rise, lean)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          const ni = outwardAt(i, i), nj = outwardAt(j, i)
          const a = at(i, lo), b = at(j, lo), c = at(j, hi), d = at(i, hi)
          const first = soup.vert(a.x, a.y, a.z, (ni.x * rise) / len, (ni.y * rise) / len, lean / len)
          soup.vert(b.x, b.y, b.z, (nj.x * rise) / len, (nj.y * rise) / len, lean / len)
          soup.vert(c.x, c.y, c.z, (nj.x * rise) / len, (nj.y * rise) / len, lean / len)
          soup.vert(d.x, d.y, d.z, (ni.x * rise) / len, (ni.y * rise) / len, lean / len)
          soup.quad(first, first + 1, first + 2, first + 3)
        }
      }
      caps.push(loop.map((_, i) => { const p = at(i, top); return new THREE.Vector2(p.x, p.y) }))
    }

    const [outer, ...holes] = caps
    const flat = caps.flat()
    const first = soup.count
    for (const p of flat) soup.vert(p.x, p.y, top.z, 0, 0, 1)
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outer, holes)) {
      const pa = flat[a], pb = flat[b], pc = flat[c]
      const turn = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x)
      if (turn >= 0) soup.tri(first + a, first + b, first + c)
      else soup.tri(first + a, first + c, first + b)
    }
  }
}

/**
 * A soft dark halo on the field around a relief, standing in for the contact shadow a real raised mark has
 * (the scenes use no shadow maps). A flat band outside every outline edge whose vertex alpha fades from `strength`
 * at the mark to nothing `width` away; drawn with a black, transparent, unlit material just above the field.
 */
export function contactShadow(outlines: Outline[], width: number, strength: number, z = 0.0006) {
  const pos: number[] = [], col: number[] = [], idx: number[] = []
  // Two bands, so the shadow is tight against the mark and feathers out: [distance, alpha] at each ring.
  const rings = [[0, strength], [0.35 * width, 0.4 * strength], [width, 0]] as const
  const vert = (p: THREE.Vector2, dir: THREE.Vector2, ring: number) => {
    pos.push(p.x + dir.x * rings[ring][0], p.y + dir.y * rings[ring][0], z)
    col.push(0, 0, 0, rings[ring][1])
    return pos.length / 3 - 1
  }
  for (const outline of outlines) {
    for (const loop of [cleanLoop(outline.outer, false), ...outline.holes.map((h) => cleanLoop(h, true))]) {
      const n = loop.length
      // Unit normal of each edge pointing away from the solid (the solid is on the left of the direction of travel).
      const out = loop.map((p, i) => { const q = loop[(i + 1) % n]; const d = new THREE.Vector2(q.x - p.x, q.y - p.y).normalize(); return new THREE.Vector2(d.y, -d.x) })
      // Per corner: the directions the halo leaves in. A corner that sticks out gets a rounded fan between its two
      // edge normals; one that turns inwards shares a single mitred direction.
      const corner = loop.map((_, i) => {
        const a = out[(i + n - 1) % n], b = out[i]
        const turn = a.x * b.y - a.y * b.x, angle = Math.atan2(turn, a.dot(b))
        if (angle <= 0.02) return [new THREE.Vector2().addVectors(a, b).divideScalar(Math.max(0.5, 1 + a.dot(b))).clampLength(0, 1.5)]
        const steps = Math.max(1, Math.ceil(angle / 0.4))
        return Array.from({ length: steps + 1 }, (_, k) => a.clone().rotateAround(new THREE.Vector2(), (angle * k) / steps))
      })
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, dirs = corner[i]
        for (let ring = 0; ring < rings.length - 1; ring++) {
          // The fan round this corner...
          for (let k = 0; k < dirs.length - 1; k++) {
            const a = vert(loop[i], dirs[k], ring), b = vert(loop[i], dirs[k], ring + 1), c = vert(loop[i], dirs[k + 1], ring + 1), d = vert(loop[i], dirs[k + 1], ring)
            idx.push(a, b, c)
            if (ring > 0) idx.push(a, c, d)
          }
          // ...then the band along the edge to the next corner.
          const from = dirs[dirs.length - 1], to = corner[j][0]
          const a = vert(loop[i], from, ring), b = vert(loop[i], from, ring + 1), c = vert(loop[j], to, ring + 1), d = vert(loop[j], to, ring)
          idx.push(a, b, c, a, c, d)
        }
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}

/**
 * A box with every edge rounded (radius r, `steps` facets per quarter turn), centred on the origin.
 * Normals are continuous, so the rounding reads as one soft machined radius.
 */
export function roundedBox(soup: Soup, w: number, h: number, d: number, r: number, steps: number, at: readonly [number, number, number] = [0, 0, 0]) {
  const half = [w / 2, h / 2, d / 2]
  // Grid lines on each face: dense inside the rounded border (spaced so the arc gets equal angles), one long step between.
  const line = (hv: number) => {
    const inner = hv - r, side: number[] = []
    const per = Math.max(1, Math.round(steps / 2))
    for (let j = 0; j <= per; j++) side.push(inner + r * Math.tan((j / per) * Math.PI / 4))
    return [...side.map((v) => -v).reverse(), ...side]
  }
  const p = new THREE.Vector3(), q = new THREE.Vector3(), nrm = new THREE.Vector3()
  for (let axis = 0; axis < 3; axis++) {
    const ua = (axis + 1) % 3, va = (axis + 2) % 3
    const us = line(half[ua]), vs = line(half[va])
    for (const sign of [1, -1]) {
      const first = soup.count
      for (const v of vs) for (const u of us) {
        p.setComponent(axis, sign * half[axis]).setComponent(ua, u).setComponent(va, v)
        // Pull the point back to the inner box, then push it out by the radius: flat faces stay flat, borders become arcs.
        q.set(THREE.MathUtils.clamp(p.x, -half[0] + r, half[0] - r), THREE.MathUtils.clamp(p.y, -half[1] + r, half[1] - r), THREE.MathUtils.clamp(p.z, -half[2] + r, half[2] - r))
        nrm.subVectors(p, q).normalize()
        soup.vert(q.x + nrm.x * r + at[0], q.y + nrm.y * r + at[1], q.z + nrm.z * r + at[2], nrm.x, nrm.y, nrm.z)
      }
      const cols = us.length
      for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = first + j * cols + i, b = a + 1, c = a + cols + 1, e = a + cols
        if (sign > 0) soup.quad(a, b, c, e)
        else soup.quad(a, e, c, b)
      }
    }
  }
}

/** Turns a geometry modelled around +Z (the way coins are) into one that stands on the desk with +Y up. */
export function zUpToYUp(g: THREE.BufferGeometry) {
  g.rotateX(-Math.PI / 2)
  g.computeBoundingSphere()
  return g
}
