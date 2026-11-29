import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LOCATION_MAP } from '../data/locations'
import { useVillage } from '../store/useVillage'

interface SkaterLook {
  coat: string
  scarf: string
  hat: string
  scale: number
}

function Skater({ look, path, speed, phase, visible = true }: { look: SkaterLook; path: (t: number) => THREE.Vector3; speed: number; phase: number; visible?: boolean | (() => boolean) }) {
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const legL = useRef<THREE.Group>(null!)
  const legR = useRef<THREE.Group>(null!)
  const scarf = useRef<THREE.Mesh>(null!)
  const t = useRef(phase)
  const prev = useMemo(() => new THREE.Vector3(), [])
  const appear = useRef(0)

  useFrame((state, dt) => {
    const show = typeof visible === 'function' ? visible() : visible
    appear.current += ((show ? 1 : 0) - appear.current) * Math.min(1, dt * 2)
    root.current.visible = appear.current > 0.01
    if (!root.current.visible) return
    root.current.scale.setScalar(look.scale * appear.current)
    const reduce = useVillage.getState().reducedMotion
    t.current += dt * speed * (reduce ? 0.4 : 1)
    const p = path(t.current)
    const ahead = path(t.current + 0.02)
    prev.copy(root.current.position)
    root.current.position.copy(p)
    const dir = ahead.clone().sub(p)
    root.current.rotation.y = Math.atan2(dir.x, dir.z)
    // lean into the curve
    const turn = path(t.current + 0.04).sub(ahead).normalize().cross(dir.normalize()).y
    body.current.rotation.z = THREE.MathUtils.clamp(-turn * 6, -0.35, 0.35)
    // gliding strides
    const stride = Math.sin(state.clock.elapsedTime * 2.6 + phase * 10)
    legL.current.rotation.x = stride * 0.45
    legR.current.rotation.x = -stride * 0.45
    body.current.rotation.x = 0.18
    scarf.current.rotation.x = 0.9 + Math.sin(state.clock.elapsedTime * 7 + phase) * 0.15
  })

  const mat = (c: string) => <meshStandardMaterial color={c} roughness={0.8} />
  return (
    <group ref={root}>
      <group ref={body} position={[0, 0.85, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.5, 6, 12]} />
          {mat(look.coat)}
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow>
          <sphereGeometry args={[0.16, 14, 10]} />
          {mat('#e9c9a8')}
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <sphereGeometry args={[0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          {mat(look.hat)}
        </mesh>
        <mesh position={[0, 1.27, 0]}>
          <sphereGeometry args={[0.06, 10, 8]} />
          {mat('#F4F1E9')}
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <torusGeometry args={[0.15, 0.05, 6, 16]} />
          {mat(look.scarf)}
        </mesh>
        <mesh ref={scarf} position={[0.05, 0.78, -0.16]} rotation={[0.9, 0, 0]}>
          <boxGeometry args={[0.1, 0.4, 0.03]} />
          {mat(look.scarf)}
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.27, 0.45, 0]} rotation={[0, 0, s * 0.5]} castShadow>
            <capsuleGeometry args={[0.065, 0.42, 4, 8]} />
            {mat(look.coat)}
          </mesh>
        ))}
      </group>
      {[legL, legR].map((ref, i) => (
        <group key={i} ref={ref} position={[(i ? 1 : -1) * 0.1, 0.85, 0]}>
          <mesh position={[0, -0.4, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.6, 4, 8]} />
            {mat('#2a2a30')}
          </mesh>
          <mesh position={[0, -0.8, 0.04]}>
            <boxGeometry args={[0.12, 0.12, 0.26]} />
            {mat('#F4F1E9')}
          </mesh>
          <mesh position={[0, -0.88, 0.04]}>
            <boxGeometry args={[0.02, 0.04, 0.36]} />
            <meshStandardMaterial color="#c9c4bb" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Villagers skating figure-eights on the frozen lake (and you, if you join them). */
export function Skaters() {
  const [lx, , lz] = LOCATION_MAP.lake.position
  const paths = useMemo(() => {
    const fig8 = (ax: number, az: number, cx = 0, cz = 0) => (t: number) => new THREE.Vector3(lx + cx + Math.sin(t) * ax, 0.0, lz + cz + Math.sin(t * 2) * az)
    const loop = (rx: number, rz: number) => (t: number) => new THREE.Vector3(lx + Math.cos(t) * rx, 0.0, lz + Math.sin(t) * rz)
    return { a: fig8(7, 3.2), b: loop(5.5, 4.2), c: fig8(5, 2.4, 1, 1), you: loop(8.2, 5.6) }
  }, [lx, lz])
  return (
    <group>
      <Skater look={{ coat: '#702E32', scarf: '#F4F1E9', hat: '#14291F', scale: 1 }} path={paths.a} speed={0.32} phase={0} />
      <Skater look={{ coat: '#2b3e5c', scarf: '#D6AD69', hat: '#702E32', scale: 0.95 }} path={paths.b} speed={-0.36} phase={2} />
      <Skater look={{ coat: '#e9dcc4', scarf: '#702E32', hat: '#2b4c3d', scale: 0.7 }} path={paths.c} speed={0.45} phase={4} />
      <Skater look={{ coat: '#14291F', scarf: '#D6AD69', hat: '#D6AD69', scale: 1 }} path={paths.you} speed={0.3} phase={1} visible={() => useVillage.getState().skating} />
    </group>
  )
}
