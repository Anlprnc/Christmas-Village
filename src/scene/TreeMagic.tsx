import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { env } from './env'
import { TREE_HEIGHT } from './ChristmasTree'

const vertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixel;
  uniform float uHeight;
  varying float vA;
  varying float vSeed;
  void main() {
    // golden motes spiralling up around the tree
    float life = 6.0 + aSeed * 4.0;
    float t = mod(uTime + aSeed * life, life) / life;
    float y = t * (uHeight + 4.0);
    float rad = (4.8 * (1.0 - y / (uHeight + 5.0)) + 0.8) * (1.0 + 0.25 * sin(aSeed * 40.0));
    float ang = aSeed * 6.2831 * 7.0 + uTime * (0.4 + aSeed * 0.5) + t * 4.0;
    vec3 p = vec3(cos(ang) * rad, y, sin(ang) * rad);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (0.12 + aSeed * 0.16) * uPixel / -mv.z;
    vA = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.7, 1.0, t));
    vSeed = aSeed;
    gl_Position = projectionMatrix * mv;
  }
`
const fragment = /* glsl */ `
  uniform float uStrength;
  varying float vA;
  varying float vSeed;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, r);
    a = a * a * vA * uStrength;
    if (a < 0.01) discard;
    vec3 gold = mix(vec3(1.0, 0.78, 0.45), vec3(1.0, 0.93, 0.8), vSeed);
    gl_FragColor = vec4(gold * 3.0, a);
  }
`

/** The magical particle swirl that plays while the tree moment is active. */
export function TreeMagic() {
  const geo = useMemo(() => {
    const n = 900
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) seed[i] = Math.random()
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [])
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uPixel: { value: 600 }, uHeight: { value: TREE_HEIGHT }, uStrength: { value: 0 } }),
    [],
  )
  const pts = useRef<THREE.Points>(null!)
  useFrame((state, dt) => {
    uniforms.uTime.value += dt
    const cam = state.camera as THREE.PerspectiveCamera
    uniforms.uPixel.value = (state.gl.getPixelRatio() * state.size.height * 0.5) / Math.tan(((cam.fov ?? 45) * Math.PI) / 360)
    uniforms.uStrength.value = env.treeMoment
    pts.current.visible = env.treeMoment > 0.01
  })
  return (
    <points ref={pts} geometry={geo} frustumCulled={false} raycast={() => null}>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}
