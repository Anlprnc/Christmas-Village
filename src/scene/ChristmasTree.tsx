import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FairyLights, type Bulb } from './FairyLights'
import { env } from './env'
import { rng } from '../utils/random'
import { useVillage } from '../store/useVillage'
import { radialTexture } from './textures'

const TREE_H = 13.5
const TIERS = 9

/** radius of the foliage silhouette at height y */
function radiusAt(y: number) {
  const t = y / TREE_H
  return Math.max(0, 4.6 * Math.pow(1 - t, 1.05) + 0.15)
}

/**
 * Layered branch tiers: each tier is a cone whose rim is pulled down and broken
 * into drooping tips, giving the silhouette of heavy fir branches.
 */
function tierGeometry(radius: number, height: number, seed: number) {
  const r = rng(seed)
  const seg = 28
  const g = new THREE.ConeGeometry(radius, height, seg, 4, true)
  const pos = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const t = (height / 2 - v.y) / height // 0 at apex, 1 at rim
    const ang = Math.atan2(v.z, v.x)
    const tip = Math.pow(Math.abs(Math.sin(ang * 7 + seed)), 3)
    const jag = (r() - 0.5) * 0.16 * t
    const k = 1 + tip * 0.18 * t + jag
    v.x *= k
    v.z *= k
    v.y -= t * t * (0.35 + tip * 0.45)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  // vertex colour: darker in the folds, lighter at the tips
  const col = new Float32Array(pos.count * 3)
  const base = new THREE.Color('#10241a')
  const tipC = new THREE.Color('#2c5a40')
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const t = THREE.MathUtils.clamp((height / 2 - v.y) / height, 0, 1)
    c.copy(base).lerp(tipC, t * 0.8 + r() * 0.15)
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

function snowTierGeometry(radius: number, height: number, seed: number) {
  const g = new THREE.ConeGeometry(radius, height, 28, 2, true)
  const pos = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const t = (height / 2 - v.y) / height
    const ang = Math.atan2(v.z, v.x)
    const tip = Math.pow(Math.abs(Math.sin(ang * 7 + seed)), 3)
    v.y -= t * t * (0.25 + tip * 0.3)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

export function ChristmasTree() {
  const quality = useVillage((s) => s.quality)
  const tiers = useMemo(() => {
    const out: { y: number; r: number; h: number; geo: THREE.BufferGeometry; snow: THREE.BufferGeometry }[] = []
    for (let i = 0; i < TIERS; i++) {
      const t = i / TIERS
      const y = 1.2 + t * (TREE_H - 2.6)
      const h = 2.6 - t * 0.9
      const r = radiusAt(y - h * 0.45) * 1.08
      out.push({
        y,
        r,
        h,
        geo: tierGeometry(r, h, i * 3 + 1),
        snow: snowTierGeometry(r * 0.74, h * 0.55, i * 3 + 1),
      })
    }
    return out
  }, [])

  // ~600 lights spiralling around the silhouette
  const bulbs = useMemo<Bulb[]>(() => {
    const r = rng(42)
    const out: Bulb[] = []
    const palette = ['#ffd69a', '#ffd69a', '#ffe8c0', '#ffc47a', '#ff9f7a', '#ffd69a']
    const n = quality === 'high' ? 620 : 320
    for (let i = 0; i < n; i++) {
      const t = i / n
      const y = 1.0 + t * (TREE_H - 2.2) + (r() - 0.5) * 0.3
      const ang = t * Math.PI * 2 * 15 + r() * 0.6
      const rad = radiusAt(y) * (0.92 + r() * 0.1)
      out.push({
        p: new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad),
        c: new THREE.Color(palette[Math.floor(r() * palette.length)]),
        mode: 0,
        phase: r(),
      })
    }
    return out
  }, [quality])

  const ornaments = useMemo(() => {
    const r = rng(7)
    const out: { p: THREE.Vector3; s: number; c: THREE.Color }[] = []
    const cols = ['#D6AD69', '#D6AD69', '#8c2a30', '#e8dcc2', '#b8862e']
    for (let i = 0; i < 150; i++) {
      const y = 1.2 + r() * (TREE_H - 3)
      const ang = r() * Math.PI * 2
      const rad = radiusAt(y) * 0.95
      out.push({
        p: new THREE.Vector3(Math.cos(ang) * rad, y - 0.15, Math.sin(ang) * rad),
        s: 0.16 + r() * 0.16 * (1 - y / TREE_H) + 0.04,
        c: new THREE.Color(cols[Math.floor(r() * cols.length)]),
      })
    }
    return out
  }, [])

  // burgundy ribbon spiralling down the tree
  const ribbon = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 220; i++) {
      const t = i / 220
      const y = 1.6 + t * (TREE_H - 3.4)
      const ang = -t * Math.PI * 2 * 4.2
      const rad = radiusAt(y) * 1.0 + 0.05
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad))
    }
    const curve = new THREE.CatmullRomCurve3(pts)
    return new THREE.TubeGeometry(curve, 400, 0.085, 6, false)
  }, [])

  const ornRef = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    ornaments.forEach((o, i) => {
      m.makeScale(o.s, o.s, o.s).setPosition(o.p)
      ornRef.current.setMatrixAt(i, m)
      ornRef.current.setColorAt(i, o.c)
    })
    ornRef.current.instanceMatrix.needsUpdate = true
    if (ornRef.current.instanceColor) ornRef.current.instanceColor.needsUpdate = true
  }, [ornaments])

  const starRef = useRef<THREE.Group>(null!)
  const haloRef = useRef<THREE.Sprite>(null!)
  const glowLight = useRef<THREE.PointLight>(null!)
  const starMat = useRef<THREE.MeshBasicMaterial>(null!)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const reduce = useVillage.getState().reducedMotion
    if (!reduce) starRef.current.rotation.y += dt * 0.35
    const pulse = 1 + Math.sin(t * 1.6) * 0.08
    const boost = 1 + env.treeMoment * 1.4
    haloRef.current.scale.setScalar((3.2 + env.treeMoment * 2.2) * pulse)
    ;(haloRef.current.material as THREE.SpriteMaterial).opacity = (0.45 + env.lamps * 0.4) * Math.min(boost, 1.6)
    starMat.current.color.setRGB(2.4 * boost * pulse, 1.9 * boost * pulse, 1.1 * boost * pulse)
    glowLight.current.intensity = (14 + env.lamps * 26) * boost
  })

  const star = useMemo(() => {
    const s = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      const r = i % 2 ? 0.38 : 0.92
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      if (i === 0) s.moveTo(x, y)
      else s.lineTo(x, y)
    }
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 2 })
    g.center()
    return g
  }, [])

  return (
    <group>
      {/* stone base & trunk */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.6, 2.9, 0.7, 24]} />
        <meshStandardMaterial color="#7d7774" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.74, 0]}>
        <cylinderGeometry args={[2.55, 2.55, 0.08, 24]} />
        <meshStandardMaterial color="#f4f1e9" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.6, 1.4, 10]} />
        <meshStandardMaterial color="#3a2a20" roughness={1} />
      </mesh>

      {tiers.map((t, i) => (
        <group key={i} position={[0, t.y, 0]} rotation={[0, i * 0.7, 0]}>
          <mesh geometry={t.geo} castShadow receiveShadow>
            <meshStandardMaterial vertexColors roughness={0.85} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={t.snow} position={[0, t.h * 0.3, 0]}>
            <meshStandardMaterial color="#eef0f4" roughness={0.95} transparent opacity={0.9} />
          </mesh>
        </group>
      ))}

      <mesh geometry={ribbon} castShadow>
        <meshStandardMaterial color="#7a2a30" roughness={0.45} metalness={0.25} />
      </mesh>

      <instancedMesh ref={ornRef} args={[undefined, undefined, ornaments.length]} castShadow>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial roughness={0.18} metalness={0.9} envMapIntensity={1} />
      </instancedMesh>

      <FairyLights bulbs={bulbs} size={0.34} boost={() => (0.7 + env.lamps * 0.6) * (1 + env.treeMoment * 1.6)} wave={treeWave} />

      {/* the star */}
      <group ref={starRef} position={[0, TREE_H + 0.35, 0]}>
        <mesh geometry={star}>
          <meshBasicMaterial ref={starMat} color={[2.4, 1.9, 1.1]} toneMapped={false} />
        </mesh>
      </group>
      <sprite ref={haloRef} position={[0, TREE_H + 0.35, 0]}>
        <spriteMaterial map={radialTexture()} color="#ffd69a" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <pointLight ref={glowLight} position={[0, 6, 0]} color="#ffbe7a" distance={22} decay={1.6} intensity={30} />

      <TreeGifts />
      <VisitorBaubles />
    </group>
  )
}

/**
 * Every so often a wave of light cascades from the star to the ground. During
 * the tree moment the waves come faster, rising from the ground up.
 */
function treeWave(): [number, number] {
  const t = performance.now() / 1000
  if (useVillage.getState().reducedMotion) return [0, 0]
  if (env.treeMoment > 0.2) {
    const k = (t % 3.2) / 3.2
    return [k * (TREE_H + 2) - 1, env.treeMoment]
  }
  const period = 24
  const k = (t % period) / 3.5
  return k < 1 ? [TREE_H + 1 - k * (TREE_H + 2), Math.sin(k * Math.PI)] : [0, 0]
}

/** Ornaments made by visitors at the market's glass-bauble stall. */
function VisitorBaubles() {
  const baubles = useVillage((s) => s.baubles)
  return (
    <group>
      {baubles.map((b, i) => {
        const y = 2.4 + ((i * 3) % 9) * 1.0
        const a = i * 2.39996 + 0.6
        const rad = radiusAt(y) * 1.0 + 0.12
        const pos: [number, number, number] = [Math.cos(a) * rad, y, Math.sin(a) * rad]
        return (
          <group key={i} position={pos}>
            <mesh castShadow>
              <sphereGeometry args={[0.3, 20, 14]} />
              <meshStandardMaterial color={b.color} metalness={0.75} roughness={0.2} emissive={b.color} emissiveIntensity={0.08} />
            </mesh>
            {b.pattern === 'band' && (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.3, 0.035, 8, 28]} />
                <meshStandardMaterial color={b.accent} metalness={0.8} roughness={0.3} />
              </mesh>
            )}
            {b.pattern === 'stars' &&
              [0, 1, 2, 3, 4, 5, 6].map((k) => {
                const t = (k / 7) * Math.PI * 2
                return (
                  <mesh key={k} position={[Math.cos(t) * 0.29, Math.sin(k * 1.7) * 0.15, Math.sin(t) * 0.29]}>
                    <sphereGeometry args={[0.035, 8, 6]} />
                    <meshBasicMaterial color={b.accent} toneMapped={false} />
                  </mesh>
                )
              })}
            {b.pattern === 'frost' && (
              <mesh>
                <sphereGeometry args={[0.31, 20, 14]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.35} roughness={0.9} />
              </mesh>
            )}
            <mesh position={[0, 0.32, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.08, 10]} />
              <meshStandardMaterial color="#D6AD69" metalness={0.9} roughness={0.3} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

/** Parcels heaped around the base of the tree. */
function TreeGifts() {
  const gifts = useMemo(() => {
    const r = rng(12)
    const cols = ['#702E32', '#D6AD69', '#14291F', '#F4F1E9', '#172536', '#8c3a3e']
    return Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2 + r() * 0.2
      const rad = 3.3 + r() * 0.9
      const s = 0.4 + r() * 0.45
      return { p: [Math.cos(a) * rad, s / 2, Math.sin(a) * rad] as [number, number, number], s, ry: r() * 3, c: cols[i % cols.length], rb: i % 2 ? '#D6AD69' : '#702E32' }
    })
  }, [])
  return (
    <group>
      {gifts.map((g, i) => (
        <group key={i} position={g.p} rotation={[0, g.ry, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[g.s, g.s, g.s]} />
            <meshStandardMaterial color={g.c} roughness={0.7} />
          </mesh>
          <mesh>
            <boxGeometry args={[g.s + 0.02, g.s + 0.02, g.s * 0.16]} />
            <meshStandardMaterial color={g.rb} metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh>
            <boxGeometry args={[g.s * 0.16, g.s + 0.02, g.s + 0.02]} />
            <meshStandardMaterial color={g.rb} metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export const TREE_HEIGHT = TREE_H
