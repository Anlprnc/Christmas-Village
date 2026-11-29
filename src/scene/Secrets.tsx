import { useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useVillage } from '../store/useVillage'
import { LOCATION_MAP, locationRotation, polar, faceCentre } from '../data/locations'
import type { SecretId } from '../data/secrets'
import { buildVillage } from './architecture/village'
import { groundY } from './Forest'
import { audio } from '../audio/AudioEngine'
import { env } from './env'

const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
const std = (color: string, roughness = 0.8, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra })

/** Pointer handlers for a hidden thing: no label, just a pointer cursor for the curious. */
export function useSecretHit(onHit: () => void) {
  const canInteract = () => {
    const s = useVillage.getState()
    return s.phase === 'explore' && !s.inside
  }
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      if (!canInteract()) return
      e.stopPropagation()
      document.body.style.cursor = 'pointer'
    },
    onPointerOut: () => {
      document.body.style.cursor = ''
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (!canInteract() || e.delta > 6) return
      e.stopPropagation()
      onHit()
    },
  }
}

const find = (id: SecretId) => useVillage.getState().findSecret(id)

/* ------------------------------------------------------------------ */
/* 1. The shy snowman, hiding behind a house at the forest's edge       */
/* ------------------------------------------------------------------ */

function Snowman() {
  const [x, , z] = polar(286, 35)
  const ry = faceCentre(x, z) + 0.4
  const hat = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!)
  const armR = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const st = useRef({ poke: -10 })
  const snow = useMemo(() => std('#f4f1e9', 0.95), [])
  const hit = useSecretHit(() => {
    st.current.poke = performance.now() / 1000
    audio.note(79, 0.04, 1)
    window.setTimeout(() => audio.note(86, 0.04, 1.4), 140)
    find('snowman')
  })
  useFrame((state) => {
    const t = state.clock.elapsedTime
    const since = performance.now() / 1000 - st.current.poke
    const excited = since < 2.6
    // an occasional, shy wave; an enthusiastic one when found
    const wavePhase = (t % 9) / 9
    const wave = excited ? Math.sin(since * 14) * 0.5 : wavePhase > 0.85 ? Math.sin(t * 10) * 0.35 : 0
    armR.current.rotation.z = -0.9 + wave
    armL.current.rotation.z = 0.9 - (excited ? Math.sin(since * 14 + 1) * 0.5 : 0)
    head.current.rotation.z = Math.sin(t * 0.6) * 0.06 + (excited ? Math.sin(since * 8) * 0.12 : 0)
    // the hat hops and spins
    const hop = excited ? Math.max(0, Math.sin(Math.min(since, 0.9) * Math.PI / 0.9)) : 0
    hat.current.position.y = 0.26 + hop * 0.55
    hat.current.rotation.y = excited ? Math.min(since, 0.9) * Math.PI * 4 : 0
  })
  return (
    <group position={[x, 0, z]} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.6, 0]} material={snow} castShadow>
        <sphereGeometry args={[0.72, 20, 14]} />
      </mesh>
      <mesh position={[0, 1.45, 0]} material={snow} castShadow>
        <sphereGeometry args={[0.52, 20, 14]} />
      </mesh>
      {[1.3, 1.5, 1.7].map((y) => (
        <mesh key={y} position={[0, y, 0.5 - (y - 1.45) * 0.3]} material={std('#1c1d22')}>
          <sphereGeometry args={[0.05, 8, 6]} />
        </mesh>
      ))}
      <mesh position={[0, 1.88, 0]} rotation={[Math.PI / 2, 0, 0]} material={std('#702E32')}>
        <torusGeometry args={[0.34, 0.09, 8, 20]} />
      </mesh>
      <mesh position={[0.22, 1.65, 0.3]} rotation={[0.3, 0, 0.2]} material={std('#702E32')}>
        <boxGeometry args={[0.16, 0.5, 0.06]} />
      </mesh>
      <group ref={head} position={[0, 2.18, 0]}>
        <mesh material={snow} castShadow>
          <sphereGeometry args={[0.37, 20, 14]} />
        </mesh>
        {[-0.12, 0.12].map((ex) => (
          <mesh key={ex} position={[ex, 0.08, 0.33]} material={std('#1c1d22')}>
            <sphereGeometry args={[0.04, 8, 6]} />
          </mesh>
        ))}
        <mesh position={[0, -0.02, 0.48]} rotation={[Math.PI / 2, 0, 0]} material={std('#d9752e')}>
          <coneGeometry args={[0.055, 0.3, 10]} />
        </mesh>
        {[-0.14, -0.07, 0, 0.07, 0.14].map((mx) => (
          <mesh key={mx} position={[mx, -0.16 + Math.abs(mx) * 0.4, 0.33]} material={std('#1c1d22')}>
            <sphereGeometry args={[0.022, 6, 5]} />
          </mesh>
        ))}
        <group ref={hat} position={[0, 0.26, 0]}>
          <mesh position={[0, 0, 0]} material={std('#1c1d22', 0.6)}>
            <cylinderGeometry args={[0.36, 0.36, 0.04, 20]} />
          </mesh>
          <mesh position={[0, 0.2, 0]} material={std('#1c1d22', 0.6)}>
            <cylinderGeometry args={[0.22, 0.24, 0.4, 20]} />
          </mesh>
          <mesh position={[0, 0.06, 0]} material={std('#702E32')}>
            <cylinderGeometry args={[0.245, 0.245, 0.07, 20]} />
          </mesh>
        </group>
      </group>
      {[armL, armR].map((ref, i) => (
        <group key={i} ref={ref} position={[(i ? 1 : -1) * 0.45, 1.55, 0]} rotation={[0, 0, (i ? -1 : 1) * 0.9]}>
          <mesh position={[0, 0.4, 0]} material={std('#4a3424')}>
            <cylinderGeometry args={[0.025, 0.035, 0.8, 6]} />
          </mesh>
          <mesh position={[0.08 * (i ? 1 : -1), 0.68, 0]} rotation={[0, 0, (i ? -1 : 1) * 0.7]} material={std('#4a3424')}>
            <cylinderGeometry args={[0.015, 0.02, 0.25, 5]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.2, 0]} material={hitMat} {...hit}>
        <boxGeometry args={[1.6, 2.8, 1.6]} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 2. Biscuit, asleep on a crate under the café's warm window          */
/* ------------------------------------------------------------------ */

function Cat() {
  const cafe = LOCATION_MAP.cafe
  const body = useRef<THREE.Mesh>(null!)
  const headRef = useRef<THREE.Group>(null!)
  const tail = useRef<THREE.Group>(null!)
  const earL = useRef<THREE.Mesh>(null!)
  const st = useRef({ poke: -10 })
  const fur = useMemo(() => std('#c47a3a', 0.9), [])
  const hit = useSecretHit(() => {
    st.current.poke = performance.now() / 1000
    audio.purr()
    find('cat')
  })
  useFrame((state) => {
    const t = state.clock.elapsedTime
    const since = performance.now() / 1000 - st.current.poke
    const awake = since < 3
    body.current.scale.set(1, 1 + Math.sin(t * 1.7) * 0.05, 1)
    headRef.current.rotation.x = awake ? -0.5 * Math.min(1, since * 3) * Math.min(1, (3 - since) * 2) : 0
    tail.current.rotation.y = Math.sin(t * (awake ? 5 : 0.8)) * (awake ? 0.35 : 0.08)
    earL.current.rotation.z = 0.25 + (Math.sin(t * 0.3) > 0.97 || awake ? Math.sin(t * 30) * 0.2 : 0)
  })
  return (
    <group position={cafe.position} rotation={[0, locationRotation(cafe), 0]}>
      <group position={[2.75, 0, 3.75]} rotation={[0, -0.3, 0]}>
        {/* the crate */}
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow material={std('#7a5a43')}>
          <boxGeometry args={[0.9, 0.6, 0.55]} />
        </mesh>
        <mesh position={[0, 0.61, 0]} material={std('#f4f1e9', 0.95)}>
          <boxGeometry args={[0.92, 0.04, 0.57]} />
        </mesh>
        {/* a folded blanket */}
        <mesh position={[0.05, 0.64, 0]} material={std('#702E32')}>
          <boxGeometry args={[0.6, 0.05, 0.42]} />
        </mesh>
        {/* the cat, curled */}
        <group position={[0.05, 0.72, 0]}>
          <mesh ref={body} material={fur} castShadow>
            <sphereGeometry args={[0.2, 18, 12]} />
          </mesh>
          <mesh position={[0, -0.02, 0]} scale={[1.35, 0.55, 1]} material={fur}>
            <sphereGeometry args={[0.2, 18, 12]} />
          </mesh>
          <group ref={headRef} position={[0.2, 0.0, 0.08]}>
            <mesh material={fur}>
              <sphereGeometry args={[0.1, 14, 10]} />
            </mesh>
            <mesh ref={earL} position={[0.02, 0.09, 0.05]} rotation={[0, 0, 0.25]} material={fur}>
              <coneGeometry args={[0.035, 0.07, 4]} />
            </mesh>
            <mesh position={[0.02, 0.09, -0.05]} rotation={[0, 0, 0.25]} material={fur}>
              <coneGeometry args={[0.035, 0.07, 4]} />
            </mesh>
            <mesh position={[0.08, -0.01, 0]} material={std('#e9dcc4')}>
              <sphereGeometry args={[0.045, 10, 8]} />
            </mesh>
          </group>
          <group ref={tail} position={[-0.2, -0.06, 0]}>
            <mesh position={[0.05, 0, 0.2]} rotation={[0, 0.6, Math.PI / 2]} material={fur}>
              <capsuleGeometry args={[0.04, 0.32, 4, 8]} />
            </mesh>
            <mesh position={[0.2, 0, 0.3]} material={std('#e9dcc4')}>
              <sphereGeometry args={[0.045, 8, 6]} />
            </mesh>
          </group>
          {/* stripes */}
          {[-0.08, 0, 0.08].map((sx) => (
            <mesh key={sx} position={[sx, 0.1, 0]} rotation={[0, 0, sx * 2]} material={std('#9a5a2a')}>
              <boxGeometry args={[0.03, 0.02, 0.3]} />
            </mesh>
          ))}
        </group>
        <mesh position={[0.05, 0.75, 0]} material={hitMat} {...hit}>
          <boxGeometry args={[0.8, 0.4, 0.6]} />
        </mesh>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 3. The little fox patrolling the forest edge                          */
/* ------------------------------------------------------------------ */

function Fox() {
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const tail = useRef<THREE.Group>(null!)
  const legs = useRef<THREE.Group>(null!)
  const st = useRef({ angle: 40, target: 60, pause: 0, speed: 0.012, sit: 0, startled: 0, radius: 39 })
  const orange = useMemo(() => std('#c8642a', 0.85), [])
  const white = useMemo(() => std('#efe6d8', 0.9), [])
  const dark = useMemo(() => std('#2a1a14', 0.8), [])
  const hit = useSecretHit(() => {
    const s = st.current
    s.startled = 2.5
    s.pause = 0
    s.target = s.angle + (Math.random() > 0.5 ? 25 : -25)
    audio.rustle()
    find('fox')
  })
  useFrame((state, dt) => {
    const s = st.current
    const t = state.clock.elapsedTime
    if (useVillage.getState().reducedMotion) dt *= 0.4
    s.startled = Math.max(0, s.startled - dt)
    const moving = s.pause <= 0
    if (moving) {
      const dir = Math.sign(s.target - s.angle)
      const sp = (s.startled > 0 ? 0.06 : 0.016) * 60 * dt
      s.angle += dir * Math.min(Math.abs(s.target - s.angle), sp)
      s.sit = Math.max(0, s.sit - dt * 3)
      if (Math.abs(s.target - s.angle) < 0.01) {
        s.pause = 3 + Math.random() * 4
        s.target = 15 + Math.random() * 70
        s.radius = 38 + Math.random() * 4
      }
    } else {
      s.pause -= dt
      s.sit = Math.min(1, s.sit + dt * 2)
    }
    const [x, , z] = polar(s.angle, s.radius)
    root.current.position.set(x, groundY(x, z), z)
    // face the direction of travel along the arc (shortest turn)
    const [ax, , az] = polar(s.angle + (s.target >= s.angle ? 1 : -1), s.radius)
    const heading = Math.atan2(ax - x, az - z)
    const cur = root.current.rotation.y
    root.current.rotation.y = cur + Math.atan2(Math.sin(heading - cur), Math.cos(heading - cur)) * Math.min(1, dt * 4)
    const gait = moving ? Math.sin(t * (s.startled > 0 ? 22 : 11)) : 0
    legs.current.children.forEach((l, i) => (l.rotation.x = gait * 0.6 * (i % 2 ? 1 : -1) * (i < 2 ? 1 : -1)))
    body.current.rotation.x = -s.sit * 0.45
    body.current.position.y = 0.38 - s.sit * 0.08
    head.current.rotation.y = !moving ? Math.sin(t * 0.7) * 0.6 : 0
    tail.current.rotation.y = Math.sin(t * (s.startled > 0 ? 9 : 2)) * 0.35
  })
  return (
    <group ref={root} scale={1.1}>
      <group ref={body} position={[0, 0.38, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={orange} castShadow>
          <capsuleGeometry args={[0.13, 0.42, 6, 10]} />
        </mesh>
        <mesh position={[0, -0.04, 0.22]} material={white}>
          <sphereGeometry args={[0.11, 12, 8]} />
        </mesh>
        <group ref={head} position={[0, 0.14, 0.36]}>
          <mesh material={orange}>
            <sphereGeometry args={[0.12, 14, 10]} />
          </mesh>
          <mesh position={[0, -0.03, 0.13]} rotation={[Math.PI / 2, 0, 0]} material={white}>
            <coneGeometry args={[0.06, 0.16, 10]} />
          </mesh>
          <mesh position={[0, -0.02, 0.22]} material={dark}>
            <sphereGeometry args={[0.022, 8, 6]} />
          </mesh>
          {[-0.06, 0.06].map((ex) => (
            <mesh key={ex} position={[ex, 0.13, -0.01]} material={orange}>
              <coneGeometry args={[0.04, 0.12, 4]} />
            </mesh>
          ))}
          {[-0.05, 0.05].map((ex) => (
            <mesh key={ex} position={[ex, 0.03, 0.1]} material={dark}>
              <sphereGeometry args={[0.016, 6, 5]} />
            </mesh>
          ))}
        </group>
        <group ref={tail} position={[0, 0.02, -0.3]}>
          <mesh position={[0, 0.06, -0.2]} rotation={[-1.1, 0, 0]} material={orange}>
            <capsuleGeometry args={[0.08, 0.32, 6, 10]} />
          </mesh>
          <mesh position={[0, 0.14, -0.38]} material={white}>
            <sphereGeometry args={[0.075, 10, 8]} />
          </mesh>
        </group>
      </group>
      <group ref={legs}>
        {[[-0.07, 0.2], [0.07, 0.2], [-0.07, -0.2], [0.07, -0.2]].map(([lx, lz], i) => (
          <group key={i} position={[lx, 0.3, lz]}>
            <mesh position={[0, -0.15, 0]} material={dark}>
              <cylinderGeometry args={[0.025, 0.02, 0.3, 6]} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[0, 0.4, 0]} material={hitMat} {...hit}>
        <boxGeometry args={[1.2, 1.0, 1.6]} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 4. A glowing present, deep in the southern woods                      */
/* ------------------------------------------------------------------ */

const burstVertex = /* glsl */ `
  attribute vec3 aDir;
  uniform float uT;
  uniform float uPixel;
  varying float vA;
  void main() {
    vec3 p = aDir * uT * 3.0 + vec3(0.0, uT * 1.5 - uT * uT * 0.6, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = 0.12 * uPixel / -mv.z;
    vA = 1.0 - smoothstep(0.4, 2.2, uT);
    gl_Position = projectionMatrix * mv;
  }
`
const burstFragment = /* glsl */ `
  varying float vA;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, r) * vA;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(3.0, 2.3, 1.2), a);
  }
`

function GlowingPresent() {
  const [x, , z] = polar(198, 50)
  const y = groundY(x, z)
  const box = useMemo(() => std('#702E32', 0.5, { emissive: new THREE.Color('#D6AD69'), emissiveIntensity: 0.3 }), [])
  const ribbon = useMemo(() => std('#D6AD69', 0.3, { metalness: 0.8, emissive: new THREE.Color('#ffcf8a'), emissiveIntensity: 1 }), [])
  const lid = useRef<THREE.Group>(null!)
  const light = useRef<THREE.PointLight>(null!)
  const burst = useRef<THREE.Points>(null!)
  const st = useRef({ open: -10 })
  const burstGeo = useMemo(() => {
    const n = 140
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const d = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(0.4 + Math.random())
      d.set([v.x, v.y, v.z], i * 3)
    }
    g.setAttribute('aDir', new THREE.BufferAttribute(d, 3))
    return g
  }, [])
  const uniforms = useMemo(() => ({ uT: { value: 10 }, uPixel: { value: 600 } }), [])
  const hit = useSecretHit(() => {
    st.current.open = performance.now() / 1000
    ;[74, 81, 86, 90, 93].forEach((n, i) => window.setTimeout(() => audio.note(n, 0.04, 2), i * 90))
    find('present')
  })
  useFrame((state) => {
    const t = state.clock.elapsedTime
    const since = performance.now() / 1000 - st.current.open
    const pulse = 0.6 + Math.sin(t * 1.4) * 0.4
    ;(ribbon as THREE.MeshStandardMaterial).emissiveIntensity = 0.8 + pulse * 1.6
    box.emissiveIntensity = 0.15 + pulse * 0.25
    light.current.intensity = (3 + pulse * 4) * (since < 3 ? 3 : 1)
    const opening = since < 5 ? Math.min(1, since * 2.5) * Math.min(1, (5 - since) * 1.5) : 0
    lid.current.position.y = 0.62 + opening * 0.9
    lid.current.rotation.y = opening * Math.PI * 1.2
    lid.current.rotation.z = opening * 0.4
    uniforms.uT.value = since
    const cam = state.camera as THREE.PerspectiveCamera
    uniforms.uPixel.value = (state.gl.getPixelRatio() * state.size.height * 0.5) / Math.tan(((cam.fov ?? 45) * Math.PI) / 360)
    burst.current.visible = since < 2.5
  })
  return (
    <group position={[x, y, z]} rotation={[0, 0.5, 0]}>
      <mesh position={[0, 0.3, 0]} material={box} castShadow>
        <boxGeometry args={[0.6, 0.6, 0.6]} />
      </mesh>
      <mesh position={[0, 0.3, 0]} material={ribbon}>
        <boxGeometry args={[0.62, 0.62, 0.1]} />
      </mesh>
      <mesh position={[0, 0.3, 0]} material={ribbon}>
        <boxGeometry args={[0.1, 0.62, 0.62]} />
      </mesh>
      <group ref={lid} position={[0, 0.62, 0]}>
        <mesh material={box}>
          <boxGeometry args={[0.66, 0.1, 0.66]} />
        </mesh>
        <mesh material={ribbon}>
          <boxGeometry args={[0.67, 0.11, 0.1]} />
        </mesh>
        <mesh material={ribbon}>
          <boxGeometry args={[0.1, 0.11, 0.67]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.1, 0.1, 0]} rotation={[0, Math.PI / 2, s * 0.6]} material={ribbon}>
            <torusGeometry args={[0.09, 0.025, 6, 14]} />
          </mesh>
        ))}
      </group>
      <pointLight ref={light} position={[0, 0.9, 0]} color="#ffcf8a" distance={9} decay={1.6} intensity={5} />
      <points ref={burst} geometry={burstGeo} position={[0, 0.7, 0]} frustumCulled={false} raycast={() => null}>
        <shaderMaterial vertexShader={burstVertex} fragmentShader={burstFragment} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
      <mesh position={[0, 0.4, 0]} material={hitMat} {...hit}>
        <boxGeometry args={[1.4, 1.2, 1.4]} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 5. The bell, hanging in the chapel's belfry                           */
/* ------------------------------------------------------------------ */

function HiddenBell() {
  const anchor = useMemo(() => buildVillage().anchors['church.bell'], [])
  const { p, q } = useMemo(() => {
    const p = new THREE.Vector3()
    const q = new THREE.Quaternion()
    anchor?.decompose(p, q, new THREE.Vector3())
    return { p, q }
  }, [anchor])
  const geo = useMemo(() => {
    const pts = [
      [0.0, 0.0], [0.62, 0.0], [0.6, 0.08], [0.5, 0.25], [0.42, 0.6], [0.4, 0.95], [0.3, 1.1], [0.1, 1.15], [0.0, 1.15],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const g = new THREE.LatheGeometry(pts, 24)
    g.translate(0, -1.15, 0)
    return g
  }, [])
  const swing = useRef<THREE.Group>(null!)
  const st = useRef({ energy: 0, t: 0 })
  const hit = useSecretHit(() => {
    st.current.energy = 0.55
    st.current.t = 0
    audio.bells(2, true)
    find('bell')
  })
  useFrame((_, dt) => {
    const s = st.current
    s.t += dt
    s.energy *= Math.exp(-dt * 0.35)
    swing.current.rotation.x = Math.sin(s.t * 2.4) * s.energy
  })
  if (!anchor) return null
  return (
    <group position={p} quaternion={q}>
      <mesh position={[0, 0.75, 0]} rotation={[0, 0, Math.PI / 2]} material={std('#2a2a30')}>
        <cylinderGeometry args={[0.06, 0.06, 3.6, 8]} />
      </mesh>
      <group ref={swing} position={[0, 0.7, 0]}>
        <mesh geometry={geo} castShadow>
          <meshStandardMaterial color="#b8913f" metalness={0.9} roughness={0.28} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -1.0, 0]} material={std('#3a2e20', 0.5, { metalness: 0.7 })}>
          <sphereGeometry args={[0.1, 10, 8]} />
        </mesh>
      </group>
      <mesh position={[0, 0.1, 0]} material={hitMat} {...hit}>
        <boxGeometry args={[1.6, 1.8, 1.6]} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 6. The lamplighter: touch a lamp on the square                         */
/* ------------------------------------------------------------------ */

function LampRipple() {
  const clock = useThree((s) => s.clock)
  const lamps = useMemo(() => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => polar(a + 22.5, 11.2)), [])
  return (
    <group>
      {lamps.map((p, i) => (
        <LampHit
          key={i}
          p={p}
          onHit={() => {
            env.ripple.set(p[0], p[2], clock.elapsedTime, 1)
            ;[74, 78, 81, 86].forEach((n, k) => window.setTimeout(() => audio.note(n + 12, 0.025, 1.4), k * 110))
            find('lamplighter')
          }}
        />
      ))}
    </group>
  )
}

function LampHit({ p, onHit }: { p: [number, number, number]; onHit: () => void }) {
  const hit = useSecretHit(onHit)
  return (
    <mesh position={[p[0], 2.3, p[2]]} material={hitMat} {...hit}>
      <boxGeometry args={[0.7, 4.6, 0.7]} />
    </mesh>
  )
}

export function Secrets() {
  return (
    <>
      <Snowman />
      <Cat />
      <Fox />
      <GlowingPresent />
      <HiddenBell />
      <LampRipple />
    </>
  )
}
