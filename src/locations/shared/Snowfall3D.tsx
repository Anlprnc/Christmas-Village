import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aSpeed;
  uniform float uTime;
  uniform vec3 uMin;
  uniform vec3 uSize;
  uniform float uPixel;
  void main() {
    vec3 p = position;
    p.y = uMin.y + mod(p.y - uMin.y - uTime * aSpeed, uSize.y);
    p.x += sin(uTime * 0.7 + aSpeed * 20.0) * 0.08;
    p.z += cos(uTime * 0.5 + aSpeed * 13.0) * 0.08;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * uPixel / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`
const fragment = /* glsl */ `
  uniform vec3 uColor;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, r) * 0.85;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor, a);
  }
`

/** Snow falling inside a box — used for the view through interior windows. */
export function Snowfall3D({ min, size, count = 400, color = '#dfe7f5' }: { min: [number, number, number]; size: [number, number, number]; count?: number; color?: string }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const s = new Float32Array(count)
    const v = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = min[0] + Math.random() * size[0]
      pos[i * 3 + 1] = min[1] + Math.random() * size[1]
      pos[i * 3 + 2] = min[2] + Math.random() * size[2]
      s[i] = 0.02 + Math.random() * 0.035
      v[i] = 0.25 + Math.random() * 0.4
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(s, 1))
    g.setAttribute('aSpeed', new THREE.BufferAttribute(v, 1))
    return g
  }, [count, min, size])
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMin: { value: new THREE.Vector3(...min) },
      uSize: { value: new THREE.Vector3(...size) },
      uPixel: { value: 600 },
      uColor: { value: new THREE.Color(color) },
    }),
    [min, size, color],
  )
  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime
    const cam = state.camera as THREE.PerspectiveCamera
    uniforms.uPixel.value = (state.gl.getPixelRatio() * state.size.height * 0.5) / Math.tan(((cam.fov ?? 45) * Math.PI) / 360)
  })
  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  )
}
