import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { audio } from '../../audio/AudioEngine'
import { Steam } from '../shared/Fire'

const brass = new THREE.MeshStandardMaterial({ color: '#c9a25e', metalness: 0.85, roughness: 0.32 })
const iron = new THREE.MeshStandardMaterial({ color: '#2a2a30', metalness: 0.6, roughness: 0.5 })
const red = new THREE.MeshStandardMaterial({ color: '#8c2a30', roughness: 0.45 })
const green = new THREE.MeshStandardMaterial({ color: '#1f3d2e', roughness: 0.5 })
const cream = new THREE.MeshStandardMaterial({ color: '#efe4cc', roughness: 0.6 })
const wood = new THREE.MeshStandardMaterial({ color: '#7a5a43', roughness: 0.75 })
const woodDark = new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: 0.8 })

export interface ToyHandle {
  poke: () => void
}

/* ------------------------------------------------------------------ */
/* Gears                                                               */
/* ------------------------------------------------------------------ */

function gearGeometry(radius: number, teeth: number, depth = 0.1) {
  const s = new THREE.Shape()
  const inner = radius * 0.86
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2
    const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2
    const r = i % 2 ? inner : radius
    if (i === 0) s.moveTo(Math.cos(a0) * r, Math.sin(a0) * r)
    else s.lineTo(Math.cos(a0) * r, Math.sin(a0) * r)
    s.lineTo(Math.cos(a1) * r, Math.sin(a1) * r)
  }
  s.closePath()
  // spokes: cut out windows
  const holes = 5
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * Math.PI * 2
    const h = new THREE.Path()
    const r0 = radius * 0.3
    const r1 = radius * 0.68
    h.moveTo(Math.cos(a + 0.18) * r0, Math.sin(a + 0.18) * r0)
    h.absarc(0, 0, r1, a + 0.12, a + (Math.PI * 2) / holes - 0.12, false)
    h.lineTo(Math.cos(a + (Math.PI * 2) / holes - 0.18) * r0, Math.sin(a + (Math.PI * 2) / holes - 0.18) * r0)
    h.closePath()
    s.holes.push(h)
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 6 })
  g.translate(0, 0, -depth / 2)
  return g
}

export function Gear({ position, radius, teeth, speed, speedRef }: { position: [number, number, number]; radius: number; teeth: number; speed: number; speedRef: { current: number } }) {
  const geo = useMemo(() => gearGeometry(radius, teeth), [radius, teeth])
  const ref = useRef<THREE.Mesh>(null!)
  useFrame((_, dt) => (ref.current.rotation.z += dt * speed * speedRef.current))
  return (
    <group position={position}>
      <mesh ref={ref} geometry={geo} material={brass} castShadow />
      <mesh rotation={[Math.PI / 2, 0, 0]} material={iron}>
        <cylinderGeometry args={[radius * 0.16, radius * 0.16, 0.2, 12]} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* The wrapping machine: conveyor, press, gears                         */
/* ------------------------------------------------------------------ */

const GIFT_COLORS = ['#8c2a30', '#1f3d2e', '#efe4cc', '#D6AD69', '#2b3e5c']

export const WrappingMachine = forwardRef<ToyHandle, { position: [number, number, number] }>(function WrappingMachine({ position }, ref) {
  const speed = useRef(1)
  const press = useRef<THREE.Group>(null!)
  const gifts = useRef<THREE.Group>(null!)
  const state = useRef({ t: 0, pressPhase: 0 })
  const slots = 6
  const span = 4.6
  useImperativeHandle(ref, () => ({
    poke: () => {
      speed.current = 3.2
      audio.windup(6)
    },
  }))
  useFrame((_, dt) => {
    speed.current += (1 - speed.current) * Math.min(1, dt * 0.35)
    const s = state.current
    s.t += dt * 0.32 * speed.current
    // gifts ride the belt, wrapped under the press as they pass the centre
    gifts.current.children.forEach((g, i) => {
      const u = (s.t + i / slots) % 1
      const x = -span / 2 + u * span
      g.position.x = x
      const wrapped = x > 0
      const box = g.children[0] as THREE.Mesh
      const ribbon = g.children[1] as THREE.Mesh
      ;(box.material as THREE.MeshStandardMaterial).color.set(wrapped ? GIFT_COLORS[i % GIFT_COLORS.length] : '#a88b6a')
      ribbon.visible = wrapped
      g.scale.setScalar(u < 0.05 ? u / 0.05 : u > 0.95 ? (1 - u) / 0.05 : 1)
    })
    // the press stamps each time a gift passes underneath
    const nearest = Math.min(...gifts.current.children.map((g) => Math.abs(g.position.x)))
    const down = THREE.MathUtils.smoothstep(0.35, 0.0, nearest)
    press.current.position.y = 1.95 - down * 0.5
    if (down > 0.98 && s.pressPhase === 0) {
      s.pressPhase = 1
      audio.windup(1)
    }
    if (down < 0.5) s.pressPhase = 0
  })

  const ribbonGeo = useMemo(() => new THREE.BoxGeometry(0.44, 0.44, 0.08), [])
  return (
    <group position={position}>
      {/* frame & belt */}
      <mesh position={[0, 0.5, 0]} material={woodDark} castShadow receiveShadow>
        <boxGeometry args={[span + 0.6, 1.0, 1.0]} />
      </mesh>
      <mesh position={[0, 1.03, 0]} material={iron}>
        <boxGeometry args={[span + 0.4, 0.06, 0.8]} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-span / 2 + i * (span / 13), 1.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={brass}>
          <cylinderGeometry args={[0.05, 0.05, 0.84, 8]} />
        </mesh>
      ))}
      <group ref={gifts} position={[0, 1.28, 0]}>
        {Array.from({ length: slots }, (_, i) => (
          <group key={i}>
            <mesh castShadow>
              <boxGeometry args={[0.42, 0.42, 0.42]} />
              <meshStandardMaterial color="#a88b6a" roughness={0.6} />
            </mesh>
            <mesh geometry={ribbonGeo} material={brass} />
          </group>
        ))}
      </group>
      {/* the press */}
      <group ref={press} position={[0, 1.95, 0]}>
        <mesh material={red} castShadow>
          <boxGeometry args={[0.8, 0.3, 0.8]} />
        </mesh>
        <mesh position={[0, 0.9, 0]} material={brass}>
          <cylinderGeometry args={[0.08, 0.08, 1.6, 10]} />
        </mesh>
      </group>
      <mesh position={[0, 3.0, -0.1]} material={woodDark}>
        <boxGeometry args={[1.4, 0.4, 0.6]} />
      </mesh>
      {/* hopper of unwrapped boxes & a chute */}
      <mesh position={[-span / 2 - 0.1, 2.0, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.55, 0.9, 16, 1, true]} />
        <meshStandardMaterial color="#c9a25e" metalness={0.8} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      {/* pipes with a puff of steam */}
      <mesh position={[span / 2 - 0.3, 2.3, -0.3]} material={brass}>
        <cylinderGeometry args={[0.09, 0.09, 2.6, 10]} />
      </mesh>
      <Steam position={[span / 2 - 0.3, 3.6, -0.3]} />
      <Gear position={[-1.6, 3.0, -0.35]} radius={0.75} teeth={14} speed={0.8} speedRef={speed} />
      <Gear position={[-0.55, 3.45, -0.3]} radius={0.42} teeth={9} speed={-1.45} speedRef={speed} />
      <Gear position={[1.3, 2.9, -0.35]} radius={0.6} teeth={12} speed={-0.95} speedRef={speed} />
      <Gear position={[2.2, 3.55, -0.3]} radius={0.35} teeth={8} speed={1.7} speedRef={speed} />
      {/* the lever */}
      <group position={[span / 2 + 0.6, 1.0, 0.3]}>
        <mesh material={iron}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
        </mesh>
        <mesh position={[0, 0.45, 0]} rotation={[0, 0, -0.35]} material={iron}>
          <cylinderGeometry args={[0.03, 0.03, 0.9, 8]} />
        </mesh>
        <mesh position={[0.16, 0.88, 0]} material={red}>
          <sphereGeometry args={[0.09, 12, 8]} />
        </mesh>
      </group>
    </group>
  )
})

/* ------------------------------------------------------------------ */
/* Toy train on a round track                                           */
/* ------------------------------------------------------------------ */

export const ToyTrain = forwardRef<ToyHandle, { position: [number, number, number]; radius?: number }>(function ToyTrain({ position, radius = 1.25 }, ref) {
  const train = useRef<THREE.Group>(null!)
  const speed = useRef(0.4)
  const angle = useRef(0)
  useImperativeHandle(ref, () => ({
    poke: () => {
      speed.current = 1.6
      audio.toot()
    },
  }))
  useFrame((_, dt) => {
    speed.current += (0.4 - speed.current) * Math.min(1, dt * 0.4)
    angle.current += dt * speed.current
    train.current.children.forEach((car, i) => {
      const a = angle.current - i * 0.42
      car.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius)
      car.rotation.y = -a
    })
  })
  const ties = useMemo(() => Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2), [])
  return (
    <group position={position}>
      {[radius - 0.09, radius + 0.09].map((r) => (
        <mesh key={r} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} material={iron}>
          <torusGeometry args={[r, 0.015, 6, 64]} />
        </mesh>
      ))}
      {ties.map((a) => (
        <mesh key={a} position={[Math.cos(a) * radius, 0.01, Math.sin(a) * radius]} rotation={[0, -a, 0]} material={woodDark}>
          <boxGeometry args={[0.32, 0.02, 0.06]} />
        </mesh>
      ))}
      <group ref={train}>
        {/* engine */}
        <group>
          <group position={[0, 0.12, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 0.06, 0]} material={red} castShadow>
              <boxGeometry args={[0.24, 0.1, 0.42]} />
            </mesh>
            <mesh position={[0, 0.16, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={red}>
              <cylinderGeometry args={[0.09, 0.09, 0.3, 14]} />
            </mesh>
            <mesh position={[0, 0.2, -0.14]} material={green}>
              <boxGeometry args={[0.22, 0.22, 0.14]} />
            </mesh>
            <mesh position={[0, 0.3, 0.14]} material={iron}>
              <cylinderGeometry args={[0.035, 0.05, 0.14, 10]} />
            </mesh>
            <mesh position={[0, 0.16, 0.21]} rotation={[Math.PI / 2, 0, 0]} material={brass}>
              <cylinderGeometry args={[0.06, 0.06, 0.02, 12]} />
            </mesh>
            {[-0.13, 0.0, 0.13].map((z) =>
              [-0.12, 0.12].map((x) => (
                <mesh key={`${x}${z}`} position={[x, 0.01, z]} rotation={[0, 0, Math.PI / 2]} material={brass}>
                  <cylinderGeometry args={[0.05, 0.05, 0.03, 12]} />
                </mesh>
              )),
            )}
          </group>
          <Steam position={[0, 0.5, 0]} />
        </group>
        {/* two carriages: one with logs, one with presents */}
        {[0, 1].map((i) => (
          <group key={i}>
            <group position={[0, 0.12, 0]} rotation={[0, Math.PI / 2, 0]}>
              <mesh position={[0, 0.07, 0]} material={i ? green : wood} castShadow>
                <boxGeometry args={[0.24, 0.12, 0.34]} />
              </mesh>
              <mesh position={[0, 0.18, 0]} material={i ? red : cream}>
                <boxGeometry args={[0.13, 0.12, 0.13]} />
              </mesh>
              <mesh position={[0, 0.18, 0]} material={brass}>
                <boxGeometry args={[0.14, 0.13, 0.025]} />
              </mesh>
              {[-0.1, 0.1].map((z) =>
                [-0.12, 0.12].map((x) => (
                  <mesh key={`${x}${z}`} position={[x, 0.01, z]} rotation={[0, 0, Math.PI / 2]} material={brass}>
                    <cylinderGeometry args={[0.045, 0.045, 0.03, 12]} />
                  </mesh>
                )),
              )}
            </group>
          </group>
        ))}
      </group>
    </group>
  )
})

/* ------------------------------------------------------------------ */
/* Bench toys                                                           */
/* ------------------------------------------------------------------ */

export const SpinningTop = forwardRef<ToyHandle, { position: [number, number, number] }>(function SpinningTop({ position }, ref) {
  const top = useRef<THREE.Group>(null!)
  const spin = useRef(0)
  useImperativeHandle(ref, () => ({
    poke: () => {
      spin.current = 30
      audio.windup(3)
    },
  }))
  useFrame((state, dt) => {
    spin.current *= Math.exp(-dt * 0.25)
    const s = spin.current
    top.current.rotation.y += dt * s
    // wobble grows as it slows down, then it rests tipped over
    const wob = s > 1 ? Math.min(0.35, 1.8 / s) : 0.5
    const t = state.clock.elapsedTime
    top.current.rotation.x = s > 1 ? Math.sin(t * 3) * wob * 0.4 : 0.55
    top.current.rotation.z = s > 1 ? Math.cos(t * 3) * wob * 0.4 : 0
    top.current.position.x = s > 1 ? Math.sin(t * 0.9) * 0.15 : 0
  })
  return (
    <group position={position}>
      <group ref={top} rotation={[0.55, 0, 0]}>
        <mesh position={[0, 0.1, 0]} rotation={[Math.PI, 0, 0]} material={red} castShadow>
          <coneGeometry args={[0.13, 0.18, 20]} />
        </mesh>
        <mesh position={[0, 0.2, 0]} material={cream}>
          <cylinderGeometry args={[0.13, 0.13, 0.05, 20]} />
        </mesh>
        <mesh position={[0, 0.2, 0]} material={brass}>
          <torusGeometry args={[0.13, 0.012, 6, 24]} />
        </mesh>
        <mesh position={[0, 0.3, 0]} material={woodDark}>
          <cylinderGeometry args={[0.018, 0.018, 0.16, 8]} />
        </mesh>
      </group>
    </group>
  )
})

export const JackInTheBox = forwardRef<ToyHandle, { position: [number, number, number] }>(function JackInTheBox({ position }, ref) {
  const lid = useRef<THREE.Group>(null!)
  const jack = useRef<THREE.Group>(null!)
  const st = useRef({ open: 0, target: 0, t: 0 })
  useImperativeHandle(ref, () => ({
    poke: () => {
      const s = st.current
      s.target = s.target ? 0 : 1
      s.t = 0
      if (s.target) audio.boing()
      else audio.windup(4)
    },
  }))
  useFrame((_, dt) => {
    const s = st.current
    s.t += dt
    s.open += (s.target - s.open) * Math.min(1, dt * (s.target ? 14 : 4))
    lid.current.rotation.x = -s.open * 2.1
    // springy overshoot when it pops
    const bounce = s.target ? 1 + Math.sin(s.t * 18) * Math.exp(-s.t * 4) * 0.35 : 1
    jack.current.position.y = 0.08 + s.open * 0.42 * bounce
    jack.current.rotation.z = s.target ? Math.sin(s.t * 9) * Math.exp(-s.t * 2.5) * 0.4 : 0
  })
  return (
    <group position={position}>
      <mesh position={[0, 0.16, 0]} material={green} castShadow>
        <boxGeometry args={[0.34, 0.32, 0.34]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.16, s * 0.172]} material={brass}>
          <boxGeometry args={[0.36, 0.05, 0.01]} />
        </mesh>
      ))}
      <mesh position={[0.18, 0.18, 0]} rotation={[0, 0, Math.PI / 2]} material={brass}>
        <cylinderGeometry args={[0.012, 0.012, 0.1, 6]} />
      </mesh>
      <group ref={jack} position={[0, 0.08, 0]}>
        <mesh position={[0, 0.15, 0]} material={iron}>
          <cylinderGeometry args={[0.05, 0.05, 0.22, 8, 6, true]} />
        </mesh>
        <mesh position={[0, 0.32, 0]} material={cream}>
          <sphereGeometry args={[0.1, 16, 12]} />
        </mesh>
        <mesh position={[0, 0.33, 0.095]} material={red}>
          <sphereGeometry args={[0.022, 10, 8]} />
        </mesh>
        <mesh position={[0, 0.45, 0]} material={red}>
          <coneGeometry args={[0.08, 0.16, 12]} />
        </mesh>
        <mesh position={[0, 0.54, 0]} material={brass}>
          <sphereGeometry args={[0.025, 8, 6]} />
        </mesh>
      </group>
      <group ref={lid} position={[0, 0.32, -0.17]}>
        <mesh position={[0, 0.015, 0.17]} material={red}>
          <boxGeometry args={[0.36, 0.03, 0.36]} />
        </mesh>
      </group>
    </group>
  )
})

const TUNE = [74, 78, 81, 78, 76, 74, 71, 74, 76, 73, 69, 0, 74, 78, 81, 86, 85, 81, 83, 78, 76, 74]

export const MusicBox = forwardRef<ToyHandle, { position: [number, number, number] }>(function MusicBox({ position }, ref) {
  const lid = useRef<THREE.Group>(null!)
  const figure = useRef<THREE.Group>(null!)
  const st = useRef({ playing: false, i: 0, next: 0, open: 0 })
  useImperativeHandle(ref, () => ({
    poke: () => {
      const s = st.current
      s.playing = !s.playing
      s.i = 0
      s.next = 0
      if (s.playing) audio.windup(4)
    },
  }))
  useFrame((state, dt) => {
    const s = st.current
    s.open += ((s.playing ? 1 : 0) - s.open) * Math.min(1, dt * 3)
    lid.current.rotation.x = -s.open * 1.7
    figure.current.position.y = 0.12 + s.open * 0.12
    if (s.playing) {
      figure.current.rotation.y += dt * 1.6
      const t = state.clock.elapsedTime
      if (t > s.next) {
        const n = TUNE[s.i % TUNE.length]
        if (n) audio.note(n + 12, 0.04, 2.2)
        s.i++
        s.next = t + 0.42
        if (s.i >= TUNE.length) s.playing = false
      }
    }
  })
  return (
    <group position={position}>
      <mesh position={[0, 0.1, 0]} material={wood} castShadow>
        <boxGeometry args={[0.42, 0.2, 0.3]} />
      </mesh>
      <mesh position={[0, 0.1, 0.152]} material={brass}>
        <boxGeometry args={[0.3, 0.1, 0.005]} />
      </mesh>
      <group ref={figure} position={[0, 0.12, 0]}>
        <mesh position={[0, 0.08, 0]} material={green}>
          <coneGeometry args={[0.07, 0.16, 12]} />
        </mesh>
        <mesh position={[0, 0.18, 0]} material={brass}>
          <sphereGeometry args={[0.018, 8, 6]} />
        </mesh>
      </group>
      <group ref={lid} position={[0, 0.2, -0.15]}>
        <mesh position={[0, 0.015, 0.15]} material={woodDark}>
          <boxGeometry args={[0.44, 0.03, 0.31]} />
        </mesh>
        <mesh position={[0, 0.032, 0.15]} material={brass}>
          <boxGeometry args={[0.2, 0.005, 0.12]} />
        </mesh>
      </group>
    </group>
  )
})

export const RockingHorse = forwardRef<ToyHandle, { position: [number, number, number]; rotation?: number }>(function RockingHorse({ position, rotation = 0 }, ref) {
  const horse = useRef<THREE.Group>(null!)
  const energy = useRef(0)
  useImperativeHandle(ref, () => ({
    poke: () => {
      energy.current = 0.32
      audio.windup(2)
    },
  }))
  useFrame((state, dt) => {
    energy.current *= Math.exp(-dt * 0.45)
    horse.current.rotation.z = Math.sin(state.clock.elapsedTime * 3.2) * energy.current
  })
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <group ref={horse}>
        {[-0.22, 0.22].map((z) => (
          <mesh key={z} position={[0, 0.58, z]} rotation={[0, 0, -0.775 * Math.PI]} material={red}>
            <torusGeometry args={[0.55, 0.035, 6, 32, Math.PI * 0.55]} />
          </mesh>
        ))}
        <group rotation={[0, 0, 0]}>
          <mesh position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 2]} material={cream} castShadow>
            <capsuleGeometry args={[0.16, 0.45, 6, 12]} />
          </mesh>
          <mesh position={[0.36, 0.86, 0]} rotation={[0, 0, -0.6]} material={cream}>
            <capsuleGeometry args={[0.09, 0.25, 6, 10]} />
          </mesh>
          <mesh position={[0.48, 1.0, 0]} rotation={[0, 0, -1.3]} material={cream}>
            <capsuleGeometry args={[0.08, 0.18, 6, 10]} />
          </mesh>
          <mesh position={[0.3, 0.98, 0]} rotation={[0, 0, -0.6]} material={red}>
            <boxGeometry args={[0.06, 0.32, 0.05]} />
          </mesh>
          <mesh position={[0, 0.8, 0]} material={red}>
            <boxGeometry args={[0.26, 0.04, 0.36]} />
          </mesh>
          <mesh position={[-0.4, 0.62, 0]} rotation={[0, 0, 0.9]} material={woodDark}>
            <coneGeometry args={[0.06, 0.32, 8]} />
          </mesh>
          {[[-0.2, -0.12], [-0.2, 0.12], [0.2, -0.12], [0.2, 0.12]].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, 0.38, z]} rotation={[0, 0, x * -0.6]} material={cream}>
              <cylinderGeometry args={[0.045, 0.04, 0.4, 8]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
})
