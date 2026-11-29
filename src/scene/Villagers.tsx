import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { LOCATION_MAP, locationRotation, polar, type LocationId } from '../data/locations'
import { useVillage } from '../store/useVillage'

/* ------------------------------------------------------------------ */
/* Where people can walk                                                */
/* ------------------------------------------------------------------ */

/** Villagers stroll around the square on this ring, clear of the lamps and the shop fronts. */
const RING = 12.9

type P = [number, number]
interface Endpoint {
  /** the angle where this place meets the ring (degrees, clockwise from north) */
  deg: number
  /** from the ring out to the place (excluding the ring point itself) */
  spoke: P[]
  /** walking in through a door rather than out of town */
  door: boolean
}

const xz = (deg: number, r: number): P => {
  const [x, , z] = polar(deg, r)
  return [x, z]
}

const deg = (x: number, z: number) => ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360

/** A shop door, a step in front of its facade. */
function doorOf(id: LocationId, depth: number): Endpoint {
  const l = LOCATION_MAP[id]
  const ry = locationRotation(l)
  const out = depth / 2 + 0.7
  const p: P = [l.position[0] + Math.sin(ry) * out, l.position[2] + Math.cos(ry) * out]
  return { deg: deg(p[0], p[1]), spoke: [p], door: true }
}

/** A house out past the shops, reached through one of the gaps between buildings. */
function houseAt(angle: number, r: number): Endpoint {
  return { deg: angle, spoke: [xz(angle, r)], door: true }
}

const ENDPOINTS: Endpoint[] = [
  doorOf('cafe', 6.4),
  doorOf('post', 6.8),
  doorOf('workshop', 8.4),
  doorOf('giftshop', 6.4),
  doorOf('cinema', 8.4),
  { deg: 0, spoke: [[0, -17.6]], door: true }, // chapel
  houseAt(60, 26.6),
  houseAt(100, 27.2),
  houseAt(255, 27.4),
  houseAt(300, 26.2),
  houseAt(335, 26.4),
  // into the market lane
  { deg: 130, spoke: [xz(130, 18.6)], door: true },
  // down to the skating deck by the lake
  { deg: 195, spoke: [xz(195, 19), [-10.6, 22.4]], door: false },
  // south over the bridge and away into the woods
  { deg: 180, spoke: [[1.6, 22], [4.5, 30.2], [4.5, 38.8], [6.4, 52]], door: false },
]

const ringPoint = (a: number): P => xz(a, RING)

/** Build a route: out of one place, round the square, into another. */
function route(from: Endpoint, to: Endpoint): THREE.Vector2[] {
  const pts: P[] = [...from.spoke].reverse()
  pts.push(ringPoint(from.deg))
  let d = to.deg - from.deg
  if (d > 180) d -= 360
  if (d < -180) d += 360
  const steps = Math.max(1, Math.round(Math.abs(d) / 8))
  for (let i = 1; i < steps; i++) pts.push(ringPoint(from.deg + (d * i) / steps))
  pts.push(ringPoint(to.deg))
  pts.push(...to.spoke)
  return pts.map(([x, z]) => new THREE.Vector2(x, z))
}

/** The footbridge arches over the frozen stream: walk up and over it. */
function groundAt(x: number, z: number) {
  if (Math.abs(x - 4.5) < 1.4 && z > 30.5 && z < 38.5) {
    const t = (z - 30.5) / 8
    return 0.25 + Math.sin(Math.PI * t) * 1.0 + 0.06
  }
  return 0
}

/* ------------------------------------------------------------------ */
/* A villager                                                           */
/* ------------------------------------------------------------------ */

/** dev-only fast-forward for checking routes */
const dev = { speed: 1 }

const COATS = ['#8c3a3e', '#3d5578', '#2b5a40', '#6b4a36', '#7a7480', '#a0683e', '#e9dcc4', '#702E32']
const SCARVES = ['#D6AD69', '#F4F1E9', '#702E32', '#c96a3a', '#2b4c3d']
const HATS = ['#1c1d22', '#702E32', '#14291F', '#e9dcc4', '#2b3e5c']

interface Walk {
  key: number
  path: THREE.Vector2[]
  lengths: number[]
  total: number
  speed: number
  scale: number
  coat: string
  scarf: string
  hat: string
  carry: 'none' | 'gift' | 'lantern' | 'bag'
  fadeOutAtEnd: boolean
}

function Villager({ walk, onDone }: { walk: Walk; onDone: (key: number) => void }) {
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const legs = useRef<THREE.Group[]>([])
  const arms = useRef<THREE.Group[]>([])
  const dist = useRef(0)
  const done = useRef(false)
  const mats = useMemo(
    () => ({
      coat: new THREE.MeshStandardMaterial({ color: walk.coat, roughness: 0.85, emissive: new THREE.Color(walk.coat), emissiveIntensity: 0.22 }),
      scarf: new THREE.MeshStandardMaterial({ color: walk.scarf, roughness: 0.9, emissive: new THREE.Color(walk.scarf), emissiveIntensity: 0.3 }),
      hat: new THREE.MeshStandardMaterial({ color: walk.hat, roughness: 0.85 }),
      skin: new THREE.MeshStandardMaterial({ color: '#e9c9a8', roughness: 0.8, emissive: new THREE.Color('#e9c9a8'), emissiveIntensity: 0.2 }),
      boots: new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 0.8 }),
      gift: new THREE.MeshStandardMaterial({ color: '#702E32', roughness: 0.6 }),
      ribbon: new THREE.MeshStandardMaterial({ color: '#D6AD69', roughness: 0.4, metalness: 0.6 }),
    }),
    [walk],
  )
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])

  useFrame((state, rawDt) => {
    if (done.current) return
    const dt = Math.min(rawDt, 0.1) * (useVillage.getState().reducedMotion ? 0.6 : 1) * dev.speed
    dist.current += walk.speed * dt
    const d = dist.current
    if (d >= walk.total) {
      done.current = true
      root.current.visible = false
      onDone(walk.key)
      return
    }
    // where along the path are we?
    let i = 0
    while (i < walk.lengths.length - 1 && d > walk.lengths[i + 1]) i++
    const a = walk.path[i]
    const b = walk.path[i + 1]
    const seg = walk.lengths[i + 1] - walk.lengths[i]
    const t = seg > 0 ? (d - walk.lengths[i]) / seg : 0
    const x = a.x + (b.x - a.x) * t
    const z = a.y + (b.y - a.y) * t
    root.current.position.set(x, groundAt(x, z), z)
    // turn smoothly towards the direction of travel
    const heading = Math.atan2(b.x - a.x, b.y - a.y)
    const cur = root.current.rotation.y
    root.current.rotation.y = cur + Math.atan2(Math.sin(heading - cur), Math.cos(heading - cur)) * Math.min(1, dt * 5)
    // step in and out of doorways (and fade into the distance on the way out of town)
    const fadeIn = Math.min(1, d / 1.2)
    const fadeOut = walk.fadeOutAtEnd ? Math.min(1, (walk.total - d) / 6) : Math.min(1, (walk.total - d) / 1.0)
    root.current.scale.setScalar(walk.scale * Math.max(0.001, Math.min(fadeIn, fadeOut)))
    // walking cycle
    const phase = state.clock.elapsedTime * walk.speed * 5.2 + walk.key
    const swing = Math.sin(phase)
    legs.current.forEach((l, k) => l && (l.rotation.x = swing * 0.55 * (k ? 1 : -1)))
    arms.current.forEach((l, k) => l && (l.rotation.x = swing * 0.45 * (k ? -1 : 1)))
    body.current.position.y = 0.85 + Math.abs(Math.cos(phase)) * 0.03
  })

  const { coat, scarf, hat, skin, boots } = mats
  return (
    <group ref={root} scale={0.001}>
      <group ref={body} position={[0, 0.85, 0]}>
        <mesh position={[0, 0.38, 0]} material={coat}>
          <capsuleGeometry args={[0.2, 0.48, 6, 12]} />
        </mesh>
        <mesh position={[0, 0.05, 0]} material={coat}>
          <cylinderGeometry args={[0.24, 0.3, 0.28, 12]} />
        </mesh>
        <mesh position={[0, 0.95, 0]} material={skin}>
          <sphereGeometry args={[0.155, 14, 10]} />
        </mesh>
        <mesh position={[0, 1.06, 0]} material={hat}>
          <sphereGeometry args={[0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, 1.22, 0]} material={scarf}>
          <sphereGeometry args={[0.05, 8, 6]} />
        </mesh>
        <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} material={scarf}>
          <torusGeometry args={[0.14, 0.05, 6, 16]} />
        </mesh>
        <mesh position={[0.06, 0.6, 0.17]} rotation={[0.15, 0, 0.1]} material={scarf}>
          <boxGeometry args={[0.09, 0.32, 0.03]} />
        </mesh>
        {[-1, 1].map((s, k) => (
          <group
            key={s}
            ref={(el) => {
              if (el) arms.current[k] = el
            }}
            position={[s * 0.25, 0.65, 0]}
          >
            <mesh position={[s * 0.02, -0.22, 0]} rotation={[0, 0, s * 0.12]} material={coat}>
              <capsuleGeometry args={[0.06, 0.36, 4, 8]} />
            </mesh>
            {/* what they're carrying, in the right hand */}
            {s === 1 && walk.carry === 'gift' && (
              <group position={[0.05, -0.48, 0.08]}>
                <mesh material={mats.gift}>
                  <boxGeometry args={[0.22, 0.2, 0.22]} />
                </mesh>
                <mesh material={mats.ribbon}>
                  <boxGeometry args={[0.23, 0.21, 0.04]} />
                </mesh>
              </group>
            )}
            {s === 1 && walk.carry === 'lantern' && (
              <group position={[0.05, -0.55, 0.05]}>
                <mesh>
                  <boxGeometry args={[0.1, 0.14, 0.1]} />
                  <meshBasicMaterial color={[2.4, 1.6, 0.8]} toneMapped={false} />
                </mesh>
                <mesh position={[0, 0.1, 0]} material={boots}>
                  <coneGeometry args={[0.08, 0.06, 4]} />
                </mesh>
              </group>
            )}
            {s === 1 && walk.carry === 'bag' && (
              <mesh position={[0.05, -0.5, 0]} material={mats.ribbon}>
                <boxGeometry args={[0.22, 0.26, 0.1]} />
              </mesh>
            )}
          </group>
        ))}
      </group>
      {[-1, 1].map((s, k) => (
        <group
          key={s}
          ref={(el) => {
            if (el) legs.current[k] = el
          }}
          position={[s * 0.1, 0.78, 0]}
        >
          <mesh position={[0, -0.36, 0]} material={coat}>
            <capsuleGeometry args={[0.07, 0.5, 4, 8]} />
          </mesh>
          <mesh position={[0, -0.74, 0.05]} material={boots}>
            <boxGeometry args={[0.12, 0.1, 0.24]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* The comings and goings                                               */
/* ------------------------------------------------------------------ */

function pick<T>(list: T[]) {
  return list[Math.floor(Math.random() * list.length)]
}

/**
 * A few villagers wander through town: out of a doorway, around the square and
 * off somewhere else. They appear at random and never more than a handful at once.
 */
export function Villagers() {
  const quality = useVillage((s) => s.quality)
  const max = quality === 'high' ? 3 : 2
  const [walks, setWalks] = useState<Walk[]>([])
  const walksRef = useRef<Walk[]>([])
  walksRef.current = walks
  const next = useRef(4 + Math.random() * 6)
  const keyRef = useRef(0)
  // dev-only: let the console send someone out right away
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __spawnVillager?: () => void; __villagers?: () => unknown }
    w.__spawnVillager = () => (next.current = 0)
    ;(window as unknown as { __villagerSpeed?: (k: number) => void }).__villagerSpeed = (k: number) => (dev.speed = k)
    w.__villagers = () => walksRef.current.map((x) => ({ key: x.key, total: Math.round(x.total), from: x.path[0].toArray(), to: x.path[x.path.length - 1].toArray() }))
    return () => {
      delete w.__spawnVillager
      delete w.__villagers
    }
  }, [])

  useFrame((state) => {
    const { phase, inside } = useVillage.getState()
    if (phase !== 'explore' || inside) return
    const t = state.clock.elapsedTime
    if (t < next.current) return
    next.current = t + 7 + Math.random() * 16
    if (walksRef.current.length >= max) return
    const from = pick(ENDPOINTS)
    let to = pick(ENDPOINTS)
    for (let g = 0; g < 6 && to === from; g++) to = pick(ENDPOINTS)
    if (to === from) return
    const path = route(from, to)
    const lengths = [0]
    for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + path[i].distanceTo(path[i - 1]))
    const child = Math.random() < 0.2
    const night = useVillage.getState().time !== 'morning'
    const r = Math.random()
    const walk: Walk = {
      key: ++keyRef.current,
      path,
      lengths,
      total: lengths[lengths.length - 1],
      speed: child ? 1.05 : 1.15 + Math.random() * 0.35,
      scale: child ? 0.72 : 1.0 + Math.random() * 0.1,
      coat: pick(COATS),
      scarf: pick(SCARVES),
      hat: pick(HATS),
      carry: r < 0.25 ? 'gift' : r < 0.45 && night ? 'lantern' : r < 0.6 ? 'bag' : 'none',
      fadeOutAtEnd: !to.door,
    }
    setWalks((w) => [...w, walk])
  })

  return (
    <group>
      {walks.map((w) => (
        <Villager key={w.key} walk={w} onDone={(k) => setWalks((list) => list.filter((x) => x.key !== k))} />
      ))}
    </group>
  )
}
