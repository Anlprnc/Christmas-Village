import { useCallback, useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { buildVillage } from './architecture/village'
import { getMaterials, type Part } from './architecture/kit'
import { PartsBatches } from './architecture/PartsBatches'
import { env } from './env'
import { useVillage } from '../store/useVillage'

export function VillageBuildings() {
  const quality = useVillage((s) => s.quality)
  const parts = useMemo(() => buildVillage().parts, [])
  const windows = useRef<{ mesh: THREE.InstancedMesh; parts: Part[] } | null>(null)
  const onMesh = useCallback((key: string, mesh: THREE.InstancedMesh, ps: Part[]) => {
    if (key === 'box:window') windows.current = { mesh, parts: ps }
  }, [])
  useWindowLife(windows)

  // windows & lanterns follow the time of day (and dim during the tree moment)
  useFrame((state) => {
    const mats = getMaterials()
    const t = state.clock.elapsedTime
    const flicker = 1 + Math.sin(t * 7.3) * 0.015 + Math.sin(t * 13.1) * 0.01
    const dimForTree = 1 - env.treeMoment * 0.45
    ;(mats.window as THREE.MeshBasicMaterial).color.setScalar(env.windows * flicker * dimForTree)
    ;(mats.glow as THREE.MeshBasicMaterial).color.setScalar((0.6 + env.lamps * 2.2) * flicker * dimForTree)
  })

  return (
    <group>
      <PartsBatches parts={parts} shadows={quality === 'high'} onMesh={onMesh} />
      <AnimatedProps />
    </group>
  )
}

/**
 * The village is lived in: now and then a light goes off in one room and on in
 * another, as if somebody just walked through the house.
 */
function useWindowLife(windows: RefObject<{ mesh: THREE.InstancedMesh; parts: Part[] } | null>) {
  const st = useRef({ next: 4, off: new Map<number, THREE.Color>(), candidates: null as number[] | null })
  const dim = useMemo(() => new THREE.Color(), [])
  useFrame((state) => {
    const w = windows.current
    if (!w || useVillage.getState().reducedMotion) return
    const s = st.current
    // only the warm house windows, not stained glass or posters
    s.candidates ??= w.parts.map((p, i) => (p.color.r > p.color.b * 1.6 && p.color.r > 0.4 ? i : -1)).filter((i) => i >= 0)
    const t = state.clock.elapsedTime
    if (t < s.next || !s.candidates.length) return
    s.next = t + 1.5 + Math.random() * 3.5
    if (s.off.size > 0 && (s.off.size > s.candidates.length * 0.1 || Math.random() < 0.55)) {
      // someone walks back in: restore a window
      const [i, c] = [...s.off.entries()][Math.floor(Math.random() * s.off.size)]
      w.mesh.setColorAt(i, c)
      s.off.delete(i)
    } else {
      const i = s.candidates[Math.floor(Math.random() * s.candidates.length)]
      if (s.off.has(i)) return
      s.off.set(i, w.parts[i].color.clone())
      w.mesh.setColorAt(i, dim.copy(w.parts[i].color).multiplyScalar(0.12))
    }
    if (w.mesh.instanceColor) w.mesh.instanceColor.needsUpdate = true
  })
}

/* ------------------------------------------------------------------ */
/* Moving parts: workshop gear, church clock hands, post-office flag  */
/* ------------------------------------------------------------------ */

function useAnchor(name: string) {
  return useMemo(() => {
    const m = buildVillage().anchors[name]
    const p = new THREE.Vector3()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    m?.decompose(p, q, s)
    return { p, q, ok: !!m }
  }, [name])
}

function Gear() {
  const a = useAnchor('workshop.gear')
  const ref = useRef<THREE.Group>(null!)
  const teeth = useMemo(() => Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2), [])
  useFrame((_, dt) => {
    if (!useVillage.getState().reducedMotion) ref.current.rotation.z += dt * 0.25
  })
  if (!a.ok) return null
  return (
    <group position={a.p} quaternion={a.q}>
      <group ref={ref}>
        <mesh castShadow>
          <torusGeometry args={[0.8, 0.16, 8, 28]} />
          <meshStandardMaterial color="#c9a25e" metalness={0.85} roughness={0.35} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.24, 16]} />
          <meshStandardMaterial color="#c9a25e" metalness={0.85} roughness={0.35} />
        </mesh>
        {[0, Math.PI / 3, (2 * Math.PI) / 3].map((r) => (
          <mesh key={r} rotation={[0, 0, r]}>
            <boxGeometry args={[1.6, 0.12, 0.08]} />
            <meshStandardMaterial color="#c9a25e" metalness={0.85} roughness={0.35} />
          </mesh>
        ))}
        {teeth.map((r) => (
          <mesh key={r} position={[Math.cos(r) * 0.98, Math.sin(r) * 0.98, 0]} rotation={[0, 0, r]}>
            <boxGeometry args={[0.26, 0.2, 0.18]} />
            <meshStandardMaterial color="#c9a25e" metalness={0.85} roughness={0.35} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function ClockHands({ name }: { name: string }) {
  const a = useAnchor(name)
  const hour = useRef<THREE.Group>(null!)
  const minute = useRef<THREE.Group>(null!)
  useFrame(() => {
    // the chapel keeps real local time
    const now = new Date()
    const m = now.getMinutes() + now.getSeconds() / 60
    const h = (now.getHours() % 12) + m / 60
    minute.current.rotation.z = -(m / 60) * Math.PI * 2
    hour.current.rotation.z = -(h / 12) * Math.PI * 2
  })
  if (!a.ok) return null
  return (
    <group position={a.p} quaternion={a.q}>
      <group ref={hour}>
        <mesh position={[0, 0.26, 0]}>
          <boxGeometry args={[0.1, 0.56, 0.04]} />
          <meshStandardMaterial color="#1c1d22" />
        </mesh>
      </group>
      <group ref={minute} position={[0, 0, 0.03]}>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[0.07, 0.84, 0.04]} />
          <meshStandardMaterial color="#1c1d22" />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.04, 10]} />
        <meshStandardMaterial color="#D6AD69" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  )
}

function Flag() {
  const a = useAnchor('post.flag')
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.8, 1.1, 16, 6)
    g.translate(0.9, 0, 0)
    return g
  }, [])
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    const pos = geo.attributes.position as THREE.BufferAttribute
    const reduce = useVillage.getState().reducedMotion
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3]
      const y = base[i * 3 + 1]
      const k = x / 1.8
      const wave = reduce ? 0 : Math.sin(x * 3.2 - t * 3.4 + y * 0.6) * 0.16 * k * (0.6 + env.wind)
      pos.setZ(i, wave)
      pos.setY(i, y - k * k * 0.12)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })
  if (!a.ok) return null
  return (
    <group position={a.p} quaternion={a.q}>
      <mesh geometry={geo} position={[0.06, 6.3, 0]} castShadow>
        <meshStandardMaterial color="#702E32" side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  )
}

function AnimatedProps() {
  return (
    <>
      <Gear />
      {[0, 1, 2, 3].map((i) => (
        <ClockHands key={i} name={`church.clock${i}`} />
      ))}
      <Flag />
    </>
  )
}
