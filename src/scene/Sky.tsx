import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { env } from './env'
import { useVillage } from '../store/useVillage'
import { useSecretHit } from './Secrets'
import { audio } from '../audio/AudioEngine'

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww;
  }
`

const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uDisc;
  uniform float uGlow;
  uniform float uDim;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.22, h));
    col = mix(col, uTop, smoothstep(0.2, 0.85, h));
    // warm band along the horizon toward the sun / moon
    float s = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(s, 8.0) * 0.35 * uGlow;
    col += uSunColor * pow(s, 64.0) * 0.6 * uGlow;
    // the disc itself
    float disc = smoothstep(uDisc, uDisc + 0.0004, s);
    col = mix(col, uSunColor * 1.6, disc);
    // below the horizon fade into fog
    col = mix(col, uHorizon * 0.9, smoothstep(0.0, -0.15, h));
    col *= uDim;
    // gentle dithering to avoid banding in the dark gradient
    float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    col += (n - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`

function SkyDome() {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3() },
      uSunColor: { value: new THREE.Color() },
      uDisc: { value: 0.999 },
      uGlow: { value: 0.5 },
      uDim: { value: 1 },
    }),
    [],
  )
  useFrame(() => {
    uniforms.uTop.value.copy(env.skyTop)
    uniforms.uMid.value.copy(env.skyMid)
    uniforms.uHorizon.value.copy(env.horizon)
    uniforms.uSunDir.value.copy(env.celestialDir)
    uniforms.uSunColor.value.copy(env.celestialColor)
    uniforms.uDisc.value = env.discSize
    uniforms.uGlow.value = env.discGlow
    uniforms.uDim.value = 1 - env.treeMoment * 0.35
  })
  return (
    <mesh scale={480} frustumCulled={false} renderOrder={-10} raycast={() => null}>
      <sphereGeometry args={[1, 32, 16]} />
      <shaderMaterial
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  )
}

const starVertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  varying float vT;
  void main() {
    vT = 0.6 + 0.4 * sin(uTime * (0.6 + aPhase * 1.8) + aPhase * 50.0);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize;
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w * 0.9999;
  }
`
const starFragment = /* glsl */ `
  uniform float uOpacity;
  varying float vT;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, r);
    a *= a * vT * uOpacity;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.92, 0.95, 1.0) * 1.4, a);
  }
`

function Stars() {
  const geo = useMemo(() => {
    const n = 2600
    const pos = new Float32Array(n * 3)
    const size = new Float32Array(n)
    const phase = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const u = Math.random()
      const v = Math.random() * 0.92 + 0.08 // keep stars above the horizon haze
      const theta = u * Math.PI * 2
      const y = v
      const r = Math.sqrt(1 - y * y)
      pos.set([Math.cos(theta) * r * 400, y * 400, Math.sin(theta) * r * 400], i * 3)
      const big = Math.random()
      size[i] = (big > 0.985 ? 4.2 : big > 0.9 ? 2.8 : 1.6) * Math.min(window.devicePixelRatio, 2)
      phase[i] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    return g
  }, [])
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uOpacity: { value: 1 } }), [])
  useFrame((s) => {
    uniforms.uTime.value = s.clock.elapsedTime
    uniforms.uOpacity.value = env.stars
  })
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={-9} raycast={() => null}>
      <shaderMaterial
        vertexShader={starVertex}
        fragmentShader={starFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        fog={false}
      />
    </points>
  )
}

/** A streak that crosses the sky every so often. */
function ShootingStar() {
  const ref = useRef<THREE.Mesh>(null!)
  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  const state = useRef({ next: 6 + Math.random() * 8, t: -1, from: new THREE.Vector3(), dir: new THREE.Vector3() })
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1)
    // fade the trail from head to tail with vertex colours
    const c = new Float32Array([1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0])
    g.setAttribute('color', new THREE.BufferAttribute(c, 3))
    g.translate(-0.5, 0, 0)
    return g
  }, [])

  useFrame((s, dt) => {
    const st = state.current
    const m = ref.current
    if (useVillage.getState().reducedMotion || env.stars < 0.2) {
      m.visible = false
      return
    }
    const time = s.clock.elapsedTime
    if (st.t < 0 && time > st.next) {
      st.t = 0
      const a = Math.random() * Math.PI * 2
      st.from.set(Math.cos(a) * 260, 150 + Math.random() * 90, Math.sin(a) * 260)
      st.dir.set(-Math.cos(a) * 0.6 + (Math.random() - 0.5), -0.35, -Math.sin(a) * 0.6 + (Math.random() - 0.5)).normalize()
    }
    if (st.t >= 0) {
      st.t += dt
      const life = 1.4
      const k = st.t / life
      m.visible = true
      m.position.copy(st.from).addScaledVector(st.dir, k * 160)
      m.lookAt(s.camera.position)
      // orient the streak along its travel direction in screen space
      const ahead = m.position.clone().add(st.dir)
      const p0 = m.position.clone().project(s.camera)
      const p1 = ahead.project(s.camera)
      m.rotateZ(Math.atan2(p1.y - p0.y, p1.x - p0.x))
      m.scale.set(26, 0.5, 1)
      mat.current.opacity = Math.sin(Math.min(k, 1) * Math.PI) * env.stars
      if (k >= 1) {
        st.t = -1
        st.next = time + 10 + Math.random() * 18
        m.visible = false
      }
    } else m.visible = false
  })

  // a generous, invisible catch area travelling with the star
  const hit = useSecretHit(() => {
    if (state.current.t < 0) return
    ;[86, 93, 98].forEach((n, i) => window.setTimeout(() => audio.note(n, 0.035, 2.4), i * 100))
    useVillage.getState().findSecret('star')
  })
  const catchMat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), [])

  return (
    <mesh ref={ref} geometry={geo} visible={false} raycast={() => null}>
      <mesh scale={[1.2, 22, 1]} position={[-0.5, 0, 0]} material={catchMat} {...hit}
        onPointerOver={(e) => state.current.t >= 0 && hit.onPointerOver(e)}
        onClick={(e) => state.current.t >= 0 && hit.onClick(e)}
      >
        <planeGeometry args={[1, 1]} />
      </mesh>
      <meshBasicMaterial
        ref={mat}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        fog={false}
        toneMapped={false}
        color={[2, 2, 2.2]}
      />
    </mesh>
  )
}

export function Sky() {
  return (
    <>
      <SkyDome />
      <Stars />
      <ShootingStar />
    </>
  )
}
