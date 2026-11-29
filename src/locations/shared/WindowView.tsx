import { useMemo } from 'react'
import * as THREE from 'three'
import { Snowfall3D } from './Snowfall3D'

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uBottom;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec3 col = mix(uBottom, uTop, smoothstep(0.3, 1.0, vUv.y));
    // snowy ground and a dark treeline
    float ground = smoothstep(0.30, 0.29, vUv.y);
    float trees = smoothstep(0.42, 0.41, vUv.y - 0.03 * abs(sin(vUv.x * 90.0)) - 0.02 * sin(vUv.x * 23.0));
    col = mix(col, vec3(0.05, 0.08, 0.1), trees * (1.0 - ground));
    col = mix(col, vec3(0.42, 0.48, 0.6), ground);
    // a few distant warm windows
    vec2 cell = floor(vUv * vec2(60.0, 40.0));
    float w = step(0.985, hash(cell)) * step(0.3, vUv.y) * step(vUv.y, 0.4);
    col += vec3(1.6, 1.0, 0.45) * w;
    gl_FragColor = vec4(col, 1.0);
  }
`

/**
 * What you see through the windows: a painted night backdrop with distant lit
 * windows, and real snow falling between it and the glass.
 */
export function WindowView({ x, depth, height = 4, top = '#0b1626', bottom = '#2b3e5c' }: { x: number; depth: number; height?: number; top?: string; bottom?: string }) {
  const uniforms = useMemo(() => ({ uTop: { value: new THREE.Color(top) }, uBottom: { value: new THREE.Color(bottom) } }), [top, bottom])
  return (
    <group>
      <mesh position={[x - 3.2, height / 2 - 0.4, 0]} rotation={[0, Math.PI / 2, 0]} raycast={() => null}>
        <planeGeometry args={[depth + 8, height + 3]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
      </mesh>
      <Snowfall3D min={[x - 2.8, 0, -depth / 2]} size={[2.6, 4, depth]} count={500} />
      {/* cool moonlight spilling in */}
      <directionalLight position={[x - 4, 3.5, 1]} intensity={0.35} color="#7f9ad0" />
    </group>
  )
}
