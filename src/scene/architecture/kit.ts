import * as THREE from 'three'

/**
 * The architecture kit.
 *
 * Every building, stall, fence, lamp post and bridge plank in the village is
 * described as a list of primitive "parts" (box, gable prism, cylinder…).
 * The Builder collects all parts of the whole village and they are rendered as a
 * handful of InstancedMeshes, one per (geometry × material) pair. That keeps the
 * entire village at roughly a dozen draw calls while still allowing hundreds of
 * hand-placed details.
 */

export type Geom = 'box' | 'prism' | 'cyl' | 'cone4' | 'cone' | 'sphere' | 'torus' | 'half'
export type Mat = 'std' | 'window' | 'glow' | 'metal' | 'snow'

export type V3 = [number, number, number]

export interface Part {
  g: Geom
  m: Mat
  matrix: THREE.Matrix4
  color: THREE.Color
}

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()

export class Builder {
  parts: Part[] = []
  smoke: THREE.Vector3[] = []
  /** warm light sources: { position, strength } — used for street light pools */
  lights: { p: THREE.Vector3; k: number }[] = []
  /** fairy-light bulbs: position, colour, mode (0 twinkle, 1 chase), phase */
  fairy: { p: THREE.Vector3; c: THREE.Color; mode: number; phase: number }[] = []
  /** named anchor frames for animated props rendered outside the batches */
  anchors: Record<string, THREE.Matrix4> = {}
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()]

  get top() {
    return this.stack[this.stack.length - 1]
  }

  /** Enter a local frame translated by p and rotated by ry around Y (and optional rx/rz). */
  push(p: V3, ry = 0, rx = 0, rz = 0) {
    _e.set(rx, ry, rz)
    _q.setFromEuler(_e)
    _m.compose(_p.set(...p), _q, _s.set(1, 1, 1))
    this.stack.push(this.top.clone().multiply(_m))
    return this
  }

  pop() {
    if (this.stack.length > 1) this.stack.pop()
    return this
  }

  /** Run fn inside a local frame. */
  at(p: V3, ry: number, fn: () => void, rx = 0, rz = 0) {
    this.push(p, ry, rx, rz)
    fn()
    this.pop()
  }

  add(g: Geom, m: Mat, p: V3, s: V3, color: THREE.ColorRepresentation, r: V3 = [0, 0, 0]) {
    _e.set(r[0], r[1], r[2])
    _q.setFromEuler(_e)
    const local = new THREE.Matrix4().compose(_p.set(...p), _q, _s.set(...s))
    this.parts.push({ g, m, matrix: this.top.clone().multiply(local), color: new THREE.Color(color) })
    return this
  }

  box(p: V3, s: V3, color: THREE.ColorRepresentation, r?: V3) {
    return this.add('box', 'std', p, s, color, r)
  }

  snow(p: V3, s: V3, r?: V3, g: Geom = 'box') {
    return this.add(g, 'snow', p, s, '#f4f1e9', r)
  }

  /** world-space position of a local point in the current frame */
  world(p: V3) {
    return new THREE.Vector3(...p).applyMatrix4(this.top)
  }

  emitSmoke(p: V3) {
    this.smoke.push(this.world(p))
  }

  light(p: V3, k = 1) {
    this.lights.push({ p: this.world(p), k })
  }

  anchor(name: string, p: V3 = [0, 0, 0], ry = 0) {
    this.push(p, ry)
    this.anchors[name] = this.top.clone()
    this.pop()
  }

  /** A sagging string of fairy lights between two local points. */
  string(a: V3, b: V3, n: number, sag: number, palette: string[], mode = 0) {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1)
      const p: V3 = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag,
        a[2] + (b[2] - a[2]) * t,
      ]
      this.fairy.push({
        p: this.world(p),
        c: new THREE.Color(palette[i % palette.length]),
        mode,
        phase: mode === 1 ? i / n : (i * 0.618) % 1,
      })
    }
  }
}

/* ------------------------------------------------------------------ */
/* Unit geometries                                                     */
/* ------------------------------------------------------------------ */

function prismGeometry() {
  // triangular gable: base 1 wide at y=0, apex at y=1, depth 1 centred on z
  const shape = new THREE.Shape()
  shape.moveTo(-0.5, 0)
  shape.lineTo(0.5, 0)
  shape.lineTo(0, 1)
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
  g.translate(0, 0, -0.5)
  g.computeVertexNormals()
  return g
}

function cone4Geometry() {
  const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1)
  g.rotateY(Math.PI / 4)
  return g
}

let geoms: Record<Geom, THREE.BufferGeometry> | null = null
export function getGeometries() {
  if (geoms) return geoms
  geoms = {
    box: new THREE.BoxGeometry(1, 1, 1),
    prism: prismGeometry(),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
    cone4: cone4Geometry(),
    cone: new THREE.ConeGeometry(0.5, 1, 16),
    sphere: new THREE.SphereGeometry(0.5, 14, 10),
    torus: new THREE.TorusGeometry(0.5, 0.16, 8, 20),
    half: new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  }
  return geoms
}

/* ------------------------------------------------------------------ */
/* Shared materials                                                    */
/* ------------------------------------------------------------------ */

let mats: Record<Mat, THREE.Material> | null = null
export function getMaterials() {
  if (mats) return mats
  mats = {
    std: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0.02 }),
    metal: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.32, metalness: 0.85 }),
    snow: new THREE.MeshStandardMaterial({ color: '#f4f1e9', roughness: 0.92, metalness: 0 }),
    // windows & glowing bits: unlit, HDR values so bloom catches them
    window: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.6, 2.6), toneMapped: false }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 2, 2), toneMapped: false }),
  }
  return mats
}

/* ------------------------------------------------------------------ */
/* Palette                                                             */
/* ------------------------------------------------------------------ */

export const C = {
  pine: '#14291F',
  pineLight: '#1f3d2e',
  burgundy: '#702E32',
  burgundyDark: '#4e1f23',
  gold: '#D6AD69',
  snow: '#F4F1E9',
  midnight: '#172536',
  windowWarm: '#FFD69A',
  wood: '#49372C',
  woodDark: '#2f231c',
  woodLight: '#7a5a43',
  stone: '#8d8a88',
  stoneDark: '#5f5b5a',
  cream: '#e9dcc4',
  ochre: '#c59a5b',
  plaster: '#d9cdb8',
  slate: '#3a3f4a',
  roofRed: '#5a2a26',
  roofDark: '#2c2a2e',
  iron: '#1c1d22',
}
