import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'

// Feasibility spike: procedural coins rendered with PBR materials and a lightformer environment (no assets).

const BTC = 'M23.189 14.02c.314-2.096-1.283-3.223-3.465-3.975l.708-2.84-1.728-.43-.69 2.765c-.454-.114-.92-.22-1.385-.326l.695-2.783L15.596 6l-.708 2.839c-.376-.086-.746-.17-1.104-.26l.002-.009-2.384-.595-.46 1.846s1.283.294 1.256.312c.7.175.826.638.805 1.006l-.806 3.235c.048.012.11.03.18.057l-.183-.045-1.13 4.532c-.086.212-.303.531-.793.41.018.025-1.256-.313-1.256-.313l-.858 1.978 2.25.561c.418.105.828.215 1.231.318l-.715 2.872 1.727.43.708-2.84c.472.127.93.245 1.378.357l-.706 2.828 1.728.43.715-2.866c2.948.558 5.164.333 6.097-2.333.752-2.146-.037-3.385-1.588-4.192 1.13-.26 1.98-1.003 2.207-2.538zm-3.95 5.538c-.533 2.147-4.148.986-5.32.695l.95-3.805c1.172.293 4.929.872 4.37 3.11zm.535-5.569c-.487 1.953-3.495.96-4.47.717l.86-3.45c.975.243 4.118.696 3.61 2.733z'
const USDT = 'M17.922 17.383v-.002c-.11.008-.677.042-1.942.042-1.01 0-1.721-.03-1.971-.042v.003c-3.888-.171-6.79-.848-6.79-1.658 0-.809 2.902-1.486 6.79-1.66v2.644c.254.018.982.061 1.988.061 1.207 0 1.812-.05 1.925-.06v-2.643c3.88.173 6.775.85 6.775 1.658 0 .81-2.895 1.485-6.775 1.657m0-3.59v-2.366h5.414V7.819H8.595v3.608h5.414v2.365c-4.4.202-7.709 1.074-7.709 2.118 0 1.044 3.309 1.915 7.709 2.118v7.582h3.913v-7.584c4.393-.202 7.694-1.073 7.694-2.116 0-1.043-3.301-1.914-7.694-2.117'

const svg = new SVGLoader()

/** A coin blank: raised rim, chamfered edges, flat recessed faces. Faces point along +Z / -Z. Radius 1. */
function coinBlank(thickness = 0.16, rim = 0.1, inset = 0.03, chamfer = 0.022) {
  const h = thickness / 2, R = 1
  const p = (x: number, y: number) => new THREE.Vector2(x, y)
  // Each corner is listed twice so the lathe gives it two normals (a crisp edge instead of a soft one).
  const corners = [
    p(R - rim - chamfer, h - inset), p(R - rim, h), p(R - chamfer, h), p(R, h - chamfer),
    p(R, -(h - chamfer)), p(R - chamfer, -h), p(R - rim, -h), p(R - rim - chamfer, -(h - inset)),
  ]
  const profile = [p(0, h - inset), ...corners.flatMap((c) => [c, c.clone()]), p(0, -(h - inset))]
  const g = new THREE.LatheGeometry(profile, 160)
  g.rotateX(Math.PI / 2)
  return g
}

/** The milled edge: a ring of fine ridges around the rim. */
function reededEdge(thickness = 0.16, chamfer = 0.022, ridges = 150) {
  const g = new THREE.CylinderGeometry(1.004, 1.004, thickness - chamfer * 2, ridges * 2, 1, true).toNonIndexed()
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const step = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * ridges * 2)
    if (step % 2) { pos.setX(i, x * 0.988); pos.setZ(i, z * 0.988) }
  }
  g.computeVertexNormals()
  g.rotateX(Math.PI / 2)
  return g
}

/** An SVG path (32x32 icon grid) raised into a relief, centred, about `size` across. */
function relief(d: string, size = 1.05, depth = 0.05) {
  const shapes = svg.parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="${d}"/></svg>`).paths.flatMap((path) => SVGLoader.createShapes(path))
  const g = new THREE.ExtrudeGeometry(shapes, { depth: 1.2, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.22, bevelSegments: 4, curveSegments: 24 })
  g.center()
  g.rotateX(Math.PI) // SVG y points down; a half-turn flips it without mirroring the mesh
  g.computeBoundingBox()
  const box = g.boundingBox!
  const s = size / Math.max(box.max.x - box.min.x, box.max.y - box.min.y)
  g.scale(s, s, depth / (box.max.z - box.min.z))
  return g
}

function Coin({ d, body, face, mark, position, spin = 0.5 }: { d: string; body: string; face: string; mark: string; position: [number, number, number]; spin?: number }) {
  const ref = useRef<THREE.Group>(null)
  const { blank, edge, logo } = useMemo(() => ({ blank: coinBlank(), edge: reededEdge(), logo: relief(d) }), [d])
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * spin })
  const z = 0.16 / 2 - 0.03 + 0.02
  return (
    <group ref={ref} position={position} rotation={[0.25, -0.5, 0.08]}>
      <mesh geometry={blank}><meshStandardMaterial color={body} metalness={1} roughness={0.28} /></mesh>
      <mesh geometry={edge}><meshStandardMaterial color={body} metalness={1} roughness={0.4} /></mesh>
      <mesh position={[0, 0, 0.16 / 2 - 0.03 + 0.001]}><circleGeometry args={[0.875, 96]} /><meshStandardMaterial color={face} metalness={1} roughness={0.5} /></mesh>
      <mesh position={[0, 0, -(0.16 / 2 - 0.03 + 0.001)]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.875, 96]} /><meshStandardMaterial color={face} metalness={1} roughness={0.5} /></mesh>
      <mesh geometry={logo} position={[0, 0, z]}><meshStandardMaterial color={mark} metalness={1} roughness={0.18} /></mesh>
      <mesh geometry={logo} position={[0, 0, -z]} rotation={[0, Math.PI, 0]}><meshStandardMaterial color={mark} metalness={1} roughness={0.18} /></mesh>
    </group>
  )
}

/** The Ethereum mark as the solid it depicts: two square pyramids, the upper one taller, with a gap between. */
function EthCrystal({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.4 })
  return (
    <group ref={ref} position={position} rotation={[0.15, Math.PI / 4, 0]}>
      <mesh position={[0, 0.72, 0]}><coneGeometry args={[0.74, 1.3, 4, 1]} /><meshPhysicalMaterial color="#8a92ff" metalness={0.9} roughness={0.16} flatShading clearcoat={1} clearcoatRoughness={0.1} /></mesh>
      <mesh position={[0, -0.07, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.74, 0.34, 4, 1]} /><meshPhysicalMaterial color="#6b73f5" metalness={0.9} roughness={0.2} flatShading clearcoat={1} /></mesh>
      <mesh position={[0, -0.86, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.74, 1.0, 4, 1]} /><meshPhysicalMaterial color="#565de0" metalness={0.9} roughness={0.2} flatShading clearcoat={1} /></mesh>
      <mesh position={[0, -0.3, 0]}><coneGeometry args={[0.74, 0.34, 4, 1]} /><meshPhysicalMaterial color="#7d85ff" metalness={0.9} roughness={0.16} flatShading clearcoat={1} /></mesh>
    </group>
  )
}

/** The Solana mark: three slanted bars, extruded, coloured purple to green along their length. */
function SolBars({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.45 })
  const bars = useMemo(() => [1, -1, 1].map((dir) => {
    const w = 1.5, h = 0.3, k = 0.3 * dir, r = 0.05
    const shape = new THREE.Shape()
    const pts: [number, number][] = [[-w / 2 + (dir > 0 ? k : 0), h / 2], [w / 2 + (dir > 0 ? 0 : -k) + (dir > 0 ? 0 : 0), h / 2], [w / 2 - (dir > 0 ? k : 0), -h / 2], [-w / 2 + (dir > 0 ? 0 : -k) * -1 * 0, -h / 2]]
    if (dir < 0) { pts[0] = [-w / 2, h / 2]; pts[1] = [w / 2 - 0.3, h / 2]; pts[2] = [w / 2, -h / 2]; pts[3] = [-w / 2 + 0.3, -h / 2] }
    shape.moveTo(pts[0][0] + r, pts[0][1]); pts.slice(1).forEach(([x, y]) => shape.lineTo(x, y)); shape.closePath()
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4 })
    g.center()
    const colors: number[] = [], a = new THREE.Color('#9945ff'), b = new THREE.Color('#19fb9b'), c = new THREE.Color()
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) { c.copy(a).lerp(b, (pos.getX(i) + w / 2) / w); colors.push(c.r, c.g, c.b) }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return g
  }), [])
  return (
    <group ref={ref} position={position} rotation={[0.1, -0.4, 0]}>
      {bars.map((g, i) => <mesh key={i} geometry={g} position={[0, (1 - i) * 0.46, 0]}><meshStandardMaterial vertexColors metalness={0.85} roughness={0.25} /></mesh>)}
    </group>
  )
}

function Studio({ children }: { children?: ReactNode }) {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#05070b']} />
      <Lightformer form="rect" intensity={5} position={[0, 5, -3]} scale={[10, 3, 1]} />
      <Lightformer form="rect" intensity={3} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[6, 1.2, 1]} />
      <Lightformer form="rect" intensity={3} position={[5, 0, 2]} rotation-y={-Math.PI / 2} scale={[6, 1.2, 1]} color="#bfe9ff" />
      <Lightformer form="ring" intensity={2} position={[0, -3, 4]} scale={3} color="#ffe7c2" />
      <Lightformer form="rect" intensity={1.2} position={[0, 0, 6]} scale={[8, 8, 1]} />
      {children}
    </Environment>
  )
}

export default function CoinSpike() {
  return (
    <div style={{ height: 520, background: '#0b0d12' }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 9], fov: 32 }} gl={{ antialias: true, alpha: true }} onCreated={() => { (window as unknown as { __r3f?: boolean }).__r3f = true }}>
        <Studio />
        <directionalLight position={[3, 5, 4]} intensity={1.2} />
        <Coin d={BTC} body="#f2a93b" face="#d98f1f" mark="#ffd27a" position={[-3.6, 0, 0]} />
        <Coin d={USDT} body="#3fbf9a" face="#2a9d7c" mark="#eafff7" position={[-1.2, 0, 0]} />
        <EthCrystal position={[1.2, 0.1, 0]} />
        <SolBars position={[3.6, 0, 0]} />
      </Canvas>
    </div>
  )
}
