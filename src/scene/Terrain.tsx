import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { cobbleTexture, pathTexture, snowBumpTexture } from './textures'
import { LOCATION_MAP, polar } from '../data/locations'
import { env } from './env'
import { rng } from '../utils/random'

/** Inject a glitter term into a standard material: tiny facets catching the light. */
function sparkle(mat: THREE.MeshStandardMaterial, density = 0.9935) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSparkle = sparkleUniform
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSparkleWorld;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvSparkleWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSparkleWorld;
         uniform float uSparkle;
         float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`,
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
         {
           vec2 cell = floor(vSparkleWorld.xz * 18.0);
           float h = sHash(cell);
           if (h > ${density.toFixed(4)}) {
             vec3 facet = normalize(vec3(sHash(cell + 1.3) - 0.5, 1.0, sHash(cell + 7.1) - 0.5));
             vec3 viewDir = normalize(cameraPosition - vSparkleWorld);
             float glint = pow(max(dot(reflect(-viewDir, facet), normalize(vec3(0.2, 1.0, 0.1))), 0.0), 40.0);
             float fade = 1.0 - smoothstep(20.0, 55.0, length(cameraPosition - vSparkleWorld));
             gl_FragColor.rgb += vec3(0.9, 0.95, 1.1) * glint * fade * uSparkle * 2.5;
           }
         }`,
      )
  }
}
const sparkleUniform = { value: 1 }

export function Terrain() {
  const snowMat = useMemo(() => {
    const bump = snowBumpTexture()
    const m = new THREE.MeshStandardMaterial({
      color: '#eef0f4',
      roughness: 0.88,
      metalness: 0,
      bumpMap: bump,
      bumpScale: 1.2,
      roughnessMap: bump,
    })
    sparkle(m)
    return m
  }, [])

  // ground with soft rolling drifts away from the village
  const groundGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(520, 520, 160, 160)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position as THREE.BufferAttribute
    const [lx, , lz] = LOCATION_MAP.lake.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const d = Math.hypot(x, z)
      const rise = THREE.MathUtils.smoothstep(d, 48, 160)
      let y = rise * (6 + Math.sin(x * 0.04) * 4 + Math.cos(z * 0.05) * 4) + Math.sin(x * 0.11 + z * 0.07) * 0.25 * rise
      // the lake basin
      const ld = Math.hypot((x - lx) / 1.15, (z - lz) / 0.88)
      if (ld < 13) y -= (1 - THREE.MathUtils.smoothstep(ld, 9.5, 13)) * 0.35
      pos.setY(i, y)
    }
    g.computeVertexNormals()
    return g
  }, [])

  useFrame(() => {
    sparkleUniform.value = 0.35 + env.lamps * 0.4 + (1 - env.stars) * 0.6
  })

  return (
    <group>
      <mesh geometry={groundGeo} material={snowMat} receiveShadow raycast={() => null} />
      <Plaza />
      <Paths />
      <FrozenLake />
      <Mountains />
    </group>
  )
}

function Plaza() {
  const tex = useMemo(() => cobbleTexture(), [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow raycast={() => null}>
        <circleGeometry args={[12.5, 64]} />
        <meshStandardMaterial map={tex} roughness={0.75} color="#d8d4d2" />
      </mesh>
      {/* stone kerb ring around the square */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow raycast={() => null}>
        <ringGeometry args={[12.5, 13.1, 64]} />
        <meshStandardMaterial color="#7f7a77" roughness={0.9} />
      </mesh>
      {/* snow piled at the edge of the square */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]} raycast={() => null}>
        <ringGeometry args={[13.1, 14.2, 64]} />
        <meshStandardMaterial color="#f1f2f6" roughness={0.95} />
      </mesh>
    </group>
  )
}

function Paths() {
  const tex = useMemo(() => pathTexture(), [])
  // trodden lanes leading out of the square
  const lanes = useMemo(() => {
    const out: { p: [number, number, number]; r: number; l: number; w: number }[] = []
    const add = (a: [number, number], b: [number, number], w = 3.2) => {
      const dx = b[0] - a[0]
      const dz = b[1] - a[1]
      out.push({ p: [(a[0] + b[0]) / 2, 0.03, (a[1] + b[1]) / 2], r: Math.atan2(dx, dz), l: Math.hypot(dx, dz), w })
    }
    add([0, 12], [1.6, 22])
    add([1.6, 22], [4.5, 31])
    add([4.5, 38], [7, 60])
    add([0, -12], [0, -21])
    // lanes out through the gaps between buildings, to the houses beyond (the routes villagers walk)
    const xz = (deg: number, r: number): [number, number] => {
      const [x, , z] = polar(deg, r)
      return [x, z]
    }
    for (const [deg, r] of [[60, 26.6], [100, 27.2], [255, 27.4], [300, 26.2], [335, 26.4]]) add(xz(deg, 13.6), xz(deg, r), 2.4)
    // down to the skating deck
    add(xz(195, 13.6), xz(195, 19), 2.6)
    add(xz(195, 19), [-10.6, 22.4], 2.6)
    return out
  }, [])
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#b9b7bd', roughness: 0.95, alphaMap: tex, transparent: true, depthWrite: false }),
    [tex],
  )
  return (
    <group>
      {lanes.map((l, i) => (
        <mesh key={i} position={l.p} rotation={[-Math.PI / 2, 0, l.r]} material={mat} receiveShadow raycast={() => null}>
          <planeGeometry args={[l.w, l.l + 1.5]} />
        </mesh>
      ))}
    </group>
  )
}

function FrozenLake() {
  const [lx, , lz] = LOCATION_MAP.lake.position
  const iceMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#8fa9c4',
        roughness: 0.12,
        metalness: 0.15,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.94,
      }),
    [],
  )
  // skate scratches & cracks drawn into the ice
  const scratchTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, 512, 512)
    const r = rng(3)
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    for (let i = 0; i < 60; i++) {
      ctx.lineWidth = 0.5 + r() * 1.2
      ctx.beginPath()
      const cx = 256 + (r() - 0.5) * 300
      const cy = 256 + (r() - 0.5) * 300
      const rad = 30 + r() * 150
      const a0 = r() * Math.PI * 2
      ctx.arc(cx, cy, rad, a0, a0 + 0.6 + r() * 1.6)
      ctx.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    return t
  }, [])
  iceMat.emissiveMap = scratchTex
  iceMat.emissive = new THREE.Color('#5d6f86')
  iceMat.emissiveIntensity = 0.25

  const creekGeo = useMemo(() => {
    // a meandering frozen stream leaving the lake towards the east
    const pts: THREE.Vector2[] = []
    for (let i = 0; i <= 30; i++) {
      const t = i / 30
      // shape space y = -world z (the shape is laid flat with rotateX(-PI/2))
      pts.push(new THREE.Vector2(-3 + t * 75, -(34.5 + Math.sin(t * 6) * 1.6 + t * 6)))
    }
    const shape = new THREE.Shape()
    pts.forEach((p, i) => (i === 0 ? shape.moveTo(p.x, p.y - 1.6) : shape.lineTo(p.x, p.y - 1.6 - (i / 30) * 0.8)))
    for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(pts[i].x, pts[i].y + 1.6 + (i / 30) * 0.8)
    const g = new THREE.ShapeGeometry(shape)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])

  return (
    <group>
      <mesh position={[lx, -0.05, lz]} scale={[1.15, 1, 0.88]} rotation={[-Math.PI / 2, 0, 0]} material={iceMat} receiveShadow raycast={() => null}>
        <circleGeometry args={[10.6, 64]} />
      </mesh>
      {/* snowy rim */}
      <mesh position={[lx, 0.02, lz]} scale={[1.15, 1, 0.88]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <ringGeometry args={[10.4, 11.6, 64]} />
        <meshStandardMaterial color="#eef0f5" roughness={0.95} transparent opacity={0.85} />
      </mesh>
      <mesh geometry={creekGeo} position={[0, 0.01, 0]} material={iceMat} receiveShadow raycast={() => null} />
    </group>
  )
}

function Mountains() {
  const geo = useMemo(() => {
    const r = rng(77)
    const parts: THREE.BufferGeometry[] = []
    const snowLine = new THREE.Color('#f2f4f8')
    const rock = new THREE.Color('#3c4a5e')
    const rockDark = new THREE.Color('#283344')
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + r() * 0.2
      const dist = 170 + r() * 70
      const h = 45 + r() * 70
      const rad = 45 + r() * 40
      const g = new THREE.ConeGeometry(rad, h, 9, 6)
      const pos = g.attributes.position as THREE.BufferAttribute
      const col = new Float32Array(pos.count * 3)
      const v = new THREE.Vector3()
      const c = new THREE.Color()
      for (let k = 0; k < pos.count; k++) {
        v.fromBufferAttribute(pos, k)
        const t = (v.y + h / 2) / h
        const n = (Math.sin(v.x * 0.15 + i) + Math.cos(v.z * 0.13 + i * 2)) * 0.5
        if (t < 0.98) {
          v.x *= 1 + n * 0.18
          v.z *= 1 + n * 0.18
          v.y += n * h * 0.05
        }
        pos.setXYZ(k, v.x, v.y, v.z)
        const snowy = t + n * 0.12 > 0.52
        c.copy(snowy ? snowLine : t < 0.2 ? rockDark : rock)
        col.set([c.r, c.g, c.b], k * 3)
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3))
      g.translate(Math.cos(a) * dist, h / 2 - 6, Math.sin(a) * dist)
      parts.push(g.toNonIndexed())
    }
    // merge manually (all non-indexed, same attributes)
    const total = parts.reduce((s, p) => s + p.attributes.position.count, 0)
    const pos = new Float32Array(total * 3)
    const col = new Float32Array(total * 3)
    let off = 0
    for (const p of parts) {
      pos.set(p.attributes.position.array as Float32Array, off * 3)
      col.set(p.attributes.color.array as Float32Array, off * 3)
      off += p.attributes.position.count
      p.dispose()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  }, [])
  return (
    <mesh geometry={geo} raycast={() => null}>
      <meshStandardMaterial vertexColors flatShading roughness={0.95} />
    </mesh>
  )
}
