import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const flameVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const flameFragment = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  uniform float uSeed;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 uv = vUv;
    float t = uTime * (1.0 + 0.4 * (uBoost - 1.0));
    float n = fbm(vec2(uv.x * 3.2 + uSeed, uv.y * 2.4 - t * 2.3));
    // a teardrop that narrows and flickers as it rises
    float x = (uv.x - 0.5 + (n - 0.5) * 0.35 * uv.y) * (1.3 + uv.y * 2.6 / uBoost);
    float body = smoothstep(0.5, 0.05, abs(x)) * (1.0 - smoothstep(0.25, 0.95 * min(uBoost, 1.4), uv.y));
    float f = clamp(body * (0.55 + n * 0.9), 0.0, 1.0);
    f = smoothstep(0.12, 0.85, f);
    vec3 col = mix(vec3(0.9, 0.18, 0.02), vec3(1.0, 0.62, 0.2), f);
    col = mix(col, vec3(1.0, 0.92, 0.7), smoothstep(0.7, 1.0, f));
    gl_FragColor = vec4(col * (1.2 + f * 2.2) * uBoost, f);
  }
`

/**
 * A fire made of crossed flame planes with an fbm shader, a flickering light and
 * drifting embers. `boost` (a ref) lets the caller stoke it.
 */
export function Fire({
  position,
  scale = 1,
  boost,
  light = true,
}: {
  position: [number, number, number]
  scale?: number
  boost?: { current: number }
  light?: boolean
}) {
  const mats = useMemo(
    () =>
      [0, 1, 2, 3].map(
        (i) =>
          new THREE.ShaderMaterial({
            vertexShader: flameVertex,
            fragmentShader: flameFragment,
            uniforms: { uTime: { value: 0 }, uBoost: { value: 1 }, uSeed: { value: i * 3.7 } },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            toneMapped: false,
          }),
      ),
    [],
  )
  const lightRef = useRef<THREE.PointLight>(null!)
  const embers = useRef<THREE.Points>(null!)
  const emberGeo = useMemo(() => {
    const n = 40
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 0.6, Math.random() * 2, (Math.random() - 0.5) * 0.3], i * 3)
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const b = boost?.current ?? 1
    mats.forEach((m) => {
      m.uniforms.uTime.value = t
      m.uniforms.uBoost.value = b
    })
    if (lightRef.current) {
      const flick = 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23.7) * 0.06 + (Math.random() - 0.5) * 0.08
      lightRef.current.intensity = 9 * flick * b * scale
    }
    const pos = emberGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + dt * (0.5 + (i % 5) * 0.12) * b
      let x = pos.getX(i) + Math.sin(t * 2 + i) * dt * 0.15
      if (y > 1.6) {
        y = 0
        x = (Math.random() - 0.5) * 0.6
      }
      pos.setXY(i, x, y)
    }
    pos.needsUpdate = true
  })

  return (
    <group position={position} scale={scale}>
      {mats.map((m, i) => (
        <mesh key={i} material={m} position={[0, 0.62, 0]} rotation={[0, (i / mats.length) * Math.PI, 0]} raycast={() => null}>
          <planeGeometry args={[i === 0 ? 1.25 : 0.95, 1.3]} />
        </mesh>
      ))}
      {/* glowing coals */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <circleGeometry args={[0.55, 20]} />
        <meshBasicMaterial color={[2.2, 0.6, 0.12]} toneMapped={false} />
      </mesh>
      <points ref={embers} geometry={emberGeo} raycast={() => null}>
        <pointsMaterial size={0.035} color={[3, 1.3, 0.3]} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
      {light && <pointLight ref={lightRef} position={[0, 0.7, 0.6]} color="#ff9a4a" distance={12} decay={1.5} intensity={9} />}
    </group>
  )
}

/** A candle flame: a soft HDR teardrop that wavers. */
export function CandleFlame({ position, size = 1 }: { position: [number, number, number]; size?: number }) {
  const ref = useRef<THREE.Mesh>(null!)
  const seed = useMemo(() => Math.random() * 10, [])
  useFrame((state) => {
    const t = state.clock.elapsedTime + seed
    ref.current.scale.set(size * (1 + Math.sin(t * 13) * 0.08), size * (1 + Math.sin(t * 9.3) * 0.15), size)
    ref.current.rotation.z = Math.sin(t * 3.1) * 0.12
  })
  return (
    <mesh ref={ref} position={position} raycast={() => null}>
      <sphereGeometry args={[0.025, 10, 8]} />
      <meshBasicMaterial color={[3.2, 2.0, 0.8]} toneMapped={false} />
      <mesh position={[0, 0.012, 0]} scale={[1, 1.9, 1]}>
        <sphereGeometry args={[0.022, 10, 8]} />
        <meshBasicMaterial color={[3.6, 2.6, 1.3]} toneMapped={false} />
      </mesh>
    </mesh>
  )
}

const steamVertex = /* glsl */ `
  attribute float aOffset;
  uniform float uTime;
  uniform float uPixel;
  varying float vA;
  void main() {
    float age = fract(uTime * 0.28 + aOffset);
    vec3 p = position;
    p.y += age * 0.45;
    p.x += sin(age * 6.0 + aOffset * 20.0) * 0.04 * age;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (0.04 + age * 0.12) * uPixel / -mv.z;
    vA = smoothstep(0.0, 0.2, age) * (1.0 - age);
    gl_Position = projectionMatrix * mv;
  }
`
const steamFragment = /* glsl */ `
  varying float vA;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, r);
    a = a * a * vA * 0.28;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vec3(1.0, 0.97, 0.92), a);
  }
`

/** Wisps of steam rising from a hot drink. */
export function Steam({ position }: { position: [number, number, number] }) {
  const geo = useMemo(() => {
    const n = 18
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const o = new Float32Array(n)
    for (let i = 0; i < n; i++) o[i] = i / n
    g.setAttribute('aOffset', new THREE.BufferAttribute(o, 1))
    return g
  }, [])
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPixel: { value: 600 } }), [])
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime
    const cam = state.camera as THREE.PerspectiveCamera
    uniforms.uPixel.value = (state.gl.getPixelRatio() * state.size.height * 0.5) / Math.tan(((cam.fov ?? 45) * Math.PI) / 360)
  })
  return (
    <points geometry={geo} position={position} frustumCulled={false} raycast={() => null}>
      <shaderMaterial vertexShader={steamVertex} fragmentShader={steamFragment} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  )
}
