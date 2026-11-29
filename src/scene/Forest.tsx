import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { env } from './env'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useVillage } from '../store/useVillage'
import { LOCATION_MAP } from '../data/locations'
import { rng } from '../utils/random'

/** Heights of the rolling ground (must match Terrain's displacement). */
export function groundY(x: number, z: number) {
  const d = Math.hypot(x, z)
  const rise = THREE.MathUtils.smoothstep(d, 48, 160)
  return rise * (6 + Math.sin(x * 0.04) * 4 + Math.cos(z * 0.05) * 4) + Math.sin(x * 0.11 + z * 0.07) * 0.25 * rise
}

function pineGeometries() {
  const foliage: THREE.BufferGeometry[] = []
  const snow: THREE.BufferGeometry[] = []
  const tiers = 4
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers
    const r = 1.55 * (1 - t * 0.72)
    const h = 1.9 - t * 0.5
    const y = 1.1 + t * 3.6
    const f = new THREE.ConeGeometry(r, h, 8, 1)
    // droop the rim a little
    const pos = f.attributes.position as THREE.BufferAttribute
    for (let k = 0; k < pos.count; k++) if (pos.getY(k) < 0) pos.setY(k, pos.getY(k) - (k % 2) * 0.18)
    f.translate(0, y + h / 2, 0)
    foliage.push(f.toNonIndexed())
    const s = new THREE.ConeGeometry(r * 0.78, h * 0.5, 8, 1)
    s.translate(0, y + h * 0.78, 0)
    snow.push(s.toNonIndexed())
  }
  const trunk = new THREE.CylinderGeometry(0.16, 0.24, 1.4, 6)
  trunk.translate(0, 0.7, 0)
  foliage.push(trunk.toNonIndexed())
  const fg = mergeGeometries(foliage)!
  fg.computeVertexNormals()
  const sg = mergeGeometries(snow)!
  sg.computeVertexNormals()
  return { fg, sg }
}

function isClear(x: number, z: number) {
  const d = Math.hypot(x, z)
  if (d < 37) return false
  const [lx, , lz] = LOCATION_MAP.lake.position
  if (Math.hypot((x - lx) / 1.15, (z - lz) / 0.88) < 14) return false
  // the stream & the lane south past the bridge
  if (x > -5 && z > 28 && z < 46 && Math.abs(z - (34.5 + (x + 3) * 0.08 + 1)) < 4.5) return false
  if (Math.abs(x - 6) < 4 && z > 36 && z < 70) return false
  return true
}

const sway = { uTime: { value: 0 }, uWind: { value: 0.3 } }

/** Pines bend gently in the gusts: tops move, trunks stay put. Done in the vertex shader. */
function swayMaterial(params: THREE.MeshStandardMaterialParameters) {
  const m = new THREE.MeshStandardMaterial(params)
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sway.uTime
    shader.uniforms.uWind = sway.uWind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float seed = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.21;
          float bend = pow(max(position.y, 0.0) / 5.5, 2.0) * (0.12 + uWind * 0.35);
          transformed.x += sin(uTime * 0.9 + seed) * bend + uWind * bend * 0.6;
          transformed.z += cos(uTime * 0.7 + seed * 1.3) * bend * 0.5;
        #endif`,
      )
  }
  return m
}

/** Hundreds of snow-laden pines, instanced: two draw calls for the whole forest. */
export function Forest() {
  const quality = useVillage((s) => s.quality)
  const { fg, sg } = useMemo(pineGeometries, [])
  const foliageMat = useMemo(() => swayMaterial({ flatShading: true, roughness: 0.9 }), [])
  const snowMat = useMemo(() => swayMaterial({ color: '#eef1f6', flatShading: true, roughness: 0.95 }), [])
  useFrame((state) => {
    const reduce = useVillage.getState().reducedMotion
    sway.uTime.value = reduce ? 0 : state.clock.elapsedTime
    sway.uWind.value = reduce ? 0 : env.wind
  })
  const trees = useMemo(() => {
    const r = rng(1234)
    const n = quality === 'high' ? 1100 : 450
    const out: { x: number; z: number; s: number; ry: number; tint: number }[] = []
    let guard = 0
    while (out.length < n && guard++ < n * 20) {
      // denser near the village edge, thinning towards the mountains
      const a = r() * Math.PI * 2
      const d = 37 + Math.pow(r(), 1.6) * 110
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      if (!isClear(x, z)) continue
      out.push({ x, z, s: 0.9 + r() * 1.3 + (d > 80 ? 0.6 : 0), ry: r() * Math.PI * 2, tint: r() })
    }
    // a few trees clustered on the lake shore
    for (let i = 0; i < 18; i++) {
      const [lx, , lz] = LOCATION_MAP.lake.position
      const a = Math.PI * 0.35 + r() * Math.PI * 1.1
      const rad = 14.5 + r() * 5
      out.push({ x: lx + Math.cos(a) * rad * 1.15, z: lz + Math.sin(a) * rad * 0.88, s: 0.9 + r() * 0.8, ry: r() * 6, tint: r() })
    }
    return out
  }, [quality])

  const fRef = useRef<THREE.InstancedMesh>(null!)
  const sRef = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const c = new THREE.Color()
    const dark = new THREE.Color('#0f2219')
    const light = new THREE.Color('#1f3b2b')
    trees.forEach((t, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.ry)
      m.compose(new THREE.Vector3(t.x, groundY(t.x, t.z) - 0.1, t.z), q, new THREE.Vector3(t.s, t.s * (0.95 + t.tint * 0.3), t.s))
      fRef.current.setMatrixAt(i, m)
      sRef.current.setMatrixAt(i, m)
      fRef.current.setColorAt(i, c.copy(dark).lerp(light, t.tint))
    })
    fRef.current.instanceMatrix.needsUpdate = true
    sRef.current.instanceMatrix.needsUpdate = true
    if (fRef.current.instanceColor) fRef.current.instanceColor.needsUpdate = true
    fRef.current.computeBoundingSphere()
    sRef.current.computeBoundingSphere()
  }, [trees])

  const shadows = quality === 'high'
  return (
    <group>
      <instancedMesh ref={fRef} args={[fg, foliageMat, trees.length]} castShadow={shadows} receiveShadow={shadows} raycast={() => null} />
      <instancedMesh ref={sRef} args={[sg, snowMat, trees.length]} receiveShadow={shadows} raycast={() => null} />
    </group>
  )
}
