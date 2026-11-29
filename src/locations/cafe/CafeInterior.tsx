import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { Builder, C, type V3 } from '../../scene/architecture/kit'
import { PartsBatches } from '../../scene/architecture/PartsBatches'
import { FairyLights } from '../../scene/FairyLights'
import { WARM_LIGHTS } from '../../scene/architecture/parts'
import { chair, mug, room, roundTable } from '../shared/room'
import { CandleFlame, Fire, Steam } from '../shared/Fire'
import { WindowView } from '../shared/WindowView'
import { Hotspot } from '../shared/Hotspot'
import { rng } from '../../utils/random'
import { useVillage } from '../../store/useVillage'

const W = 12
const D = 9
const H = 4.2

/** The gramophone stands on a little cabinet beside the fireplace, in view from the door. */
export const GRAMOPHONE: [number, number, number] = [-2.75, 0, -3.95]

/** Where each café interaction lives (for turning the view towards it on phones). */
export const CAFE_SPOTS = {
  fire: [0, 1.0, -3.9] as [number, number, number],
  menu: [5.7, 3.3, -0.9] as [number, number, number],
  gramophone: [GRAMOPHONE[0], 1.2, GRAMOPHONE[2]] as [number, number, number],
  note: [-2.6, 0.85, -1.0] as [number, number, number],
}

/* ------------------------------------------------------------------ */
/* Seats you can take                                                   */
/* ------------------------------------------------------------------ */

export type SeatId = 'armchair-left' | 'armchair-right' | 'window' | 'fireside' | 'counter' | 'centre'

export interface Seat {
  id: SeatId
  name: string
  /** what you see once seated */
  line: string
  /** floor position of the seat */
  pos: [number, number]
  /** direction the seat faces (radians about Y; local +Z is "forward") */
  ry: number
  /** eye height when seated */
  eye: number
  /** look at this point instead of straight ahead */
  look?: [number, number, number]
}

const FIRE: [number, number, number] = [0, 1.15, -4.0]

/** Both armchairs by the hearth, and one chair at each of the four tables. */
export const SEATS: Seat[] = [
  { id: 'armchair-left', name: 'Armchair by the fire', line: 'You sink into the old velvet armchair. The fire is close enough to warm your knees.', pos: [-1.8, -2.25], ry: 2.3, eye: 1.1, look: FIRE },
  { id: 'armchair-right', name: 'The other armchair', line: 'The armchair creaks a welcome. Someone has left a blanket folded on the arm.', pos: [1.8, -2.25], ry: -2.3, eye: 1.1, look: FIRE },
  { id: 'window', name: 'Window table', line: 'A seat by the window, where you can watch the snow drift past the glass.', pos: [-3.5, 1.35], ry: -2.1, eye: 1.12 },
  { id: 'fireside', name: 'Table by the fire', line: 'A little table with the best view of the fireplace.', pos: [-3.3, -0.65], ry: 2.1, eye: 1.12 },
  { id: 'counter', name: 'Table by the counter', line: 'Close enough to the counter to smell the cakes. Greta waves from behind the cups.', pos: [1.3, -0.25], ry: 2.1, eye: 1.12 },
  { id: 'centre', name: 'Your table', line: 'The table where your drinks are served. Pull your cup a little closer.', pos: [-0.5, 2.05], ry: -2.1, eye: 1.12 },
]

export const SEAT_MAP = Object.fromEntries(SEATS.map((s) => [s.id, s])) as Record<SeatId, Seat>

function seatPose(seat: Seat) {
  const f = new THREE.Vector3(Math.sin(seat.ry), 0, Math.cos(seat.ry))
  const eye = new THREE.Vector3(seat.pos[0], seat.eye, seat.pos[1]).addScaledVector(f, -0.18)
  const dir = seat.look ? new THREE.Vector3(...seat.look).sub(eye).normalize() : f.clone().add(new THREE.Vector3(0, -0.22, 0)).normalize()
  // the orbit pivot sits just in front of your eyes, so dragging turns your head
  const target = eye.clone().addScaledVector(dir, 0.15)
  return { eye, target, dir }
}

/**
 * Moves the camera into (and back out of) a seat. While seated, dragging looks
 * around from where you sit; zoom is off and the view is limited to what a
 * seated person could comfortably turn to see.
 */
function SeatCamera({ seat }: { seat: Seat | null }) {
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const camera = useThree((s) => s.camera)
  const saved = useRef<null | { pos: THREE.Vector3; target: THREE.Vector3; limits: number[]; fov: number }>(null)
  const anim = useRef<null | { fromP: THREE.Vector3; fromT: THREE.Vector3; toP: THREE.Vector3; toT: THREE.Vector3; fromF: number; toF: number; t: number; done: () => void }>(null)
  const cam = camera as THREE.PerspectiveCamera

  useEffect(() => {
    const c = controls
    if (!c) return
    const limits = () => [c.minDistance, c.maxDistance, c.minAzimuthAngle, c.maxAzimuthAngle, c.minPolarAngle, c.maxPolarAngle]
    const setLimits = (l: number[]) => {
      ;[c.minDistance, c.maxDistance, c.minAzimuthAngle, c.maxAzimuthAngle, c.minPolarAngle, c.maxPolarAngle] = l
    }
    const free = () => setLimits([0.01, 100, -Infinity, Infinity, 0, Math.PI])
    if (seat) {
      if (!saved.current) saved.current = { pos: camera.position.clone(), target: c.target.clone(), limits: limits(), fov: cam.fov }
      const { eye, target, dir } = seatPose(seat)
      free()
      anim.current = {
        fromP: camera.position.clone(),
        fromT: c.target.clone(),
        toP: eye,
        toT: target,
        fromF: cam.fov,
        // a seated person takes in more of the room
        toF: Math.max(saved.current.fov, 64),
        t: 0,
        done: () => {
          const az = Math.atan2(-dir.x, -dir.z)
          setLimits([0.15, 0.15, az - 1.35, az + 1.35, 0.95, 2.1])
        },
      }
    } else if (saved.current) {
      const back = saved.current
      saved.current = null
      free()
      anim.current = { fromP: camera.position.clone(), fromT: c.target.clone(), toP: back.pos, toT: back.target, fromF: cam.fov, toF: back.fov, t: 0, done: () => setLimits(back.limits) }
    }
  }, [seat, controls, camera, cam])

  useFrame((_, dt) => {
    const a = anim.current
    if (!a || !controls) return
    a.t = Math.min(1, a.t + dt / (useVillage.getState().reducedMotion ? 0.35 : 1.3))
    const k = a.t < 0.5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2
    controls.enabled = false
    camera.position.lerpVectors(a.fromP, a.toP, k)
    controls.target.lerpVectors(a.fromT, a.toT, k)
    cam.fov = a.fromF + (a.toF - a.fromF) * k
    cam.updateProjectionMatrix()
    camera.lookAt(controls.target)
    if (a.t >= 1) {
      anim.current = null
      a.done()
      controls.enabled = true
      controls.update()
    }
  })
  return null
}

export const CAFE_VIEW = {
  position: [0.6, 1.85, 3.5] as [number, number, number],
  target: [0, 1.45, -0.6] as [number, number, number],
  maxDistance: 4.6,
  azimuth: 1.25,
}

interface Built {
  b: Builder
  steam: V3[]
  candles: V3[]
  lamps: V3[]
}

function buildCafe(): Built {
  const b = new Builder()
  const steam: V3[] = []
  const candles: V3[] = []
  const lamps: V3[] = []
  const r = rng(11)
  room(b, { w: W, d: D, h: H, wall: '#d8c6a6', wainscot: '#4a3226', windowsLeft: [-2.6, 0, 2.6], seed: 5 })

  // --- fireplace on the back wall --------------------------------------
  const fz = -D / 2
  for (const s of [-1, 1]) b.box([s * 1.275, 1.15, fz + 0.27], [0.85, 2.3, 0.55], '#8a7f76')
  b.box([0, 1.78, fz + 0.27], [1.7, 1.04, 0.55], '#8a7f76')
  b.box([0, 0.65, fz + 0.04], [1.7, 1.3, 0.08], '#1a120e')
  for (const s of [-1, 1]) b.box([s * 0.82, 0.65, fz + 0.27], [0.06, 1.3, 0.5], '#24170f')
  b.box([0, 0.06, fz + 0.75], [3.8, 0.12, 1.0], '#5f5752')
  b.box([0, 2.38, fz + 0.36], [3.9, 0.16, 0.66], C.woodDark)
  b.box([0, 3.3, fz + 0.2], [2.8, 1.84, 0.4], '#cdb898')
  // stones picked out on the surround
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1
    b.box([side * (0.95 + r() * 0.65), 0.2 + r() * 2.0, fz + 0.55], [0.22 + r() * 0.2, 0.14 + r() * 0.1, 0.03], r() > 0.5 ? '#9a8f85' : '#7a706a')
  }
  // logs
  b.add('cyl', 'std', [-0.2, 0.2, fz + 0.4], [0.18, 1.0, 0.18], '#3b2a1e', [0, 0.2, Math.PI / 2])
  b.add('cyl', 'std', [0.25, 0.2, fz + 0.5], [0.16, 0.9, 0.16], '#4a3424', [0, -0.3, Math.PI / 2])
  b.add('cyl', 'std', [0, 0.36, fz + 0.45], [0.15, 0.8, 0.15], '#3b2a1e', [0, 0.8, Math.PI / 2])
  // firewood stack beside the hearth
  for (let i = 0; i < 9; i++) b.add('cyl', 'std', [2.2 + (i % 3) * 0.2, 0.12 + Math.floor(i / 3) * 0.19, fz + 0.5], [0.18, 0.7, 0.18], i % 2 ? '#5a3f2b' : '#4a3424', [Math.PI / 2, 0, 0])
  // mantel: garland, berries, candles, stockings, clock & wreath
  for (let i = 0; i < 26; i++) {
    const x = -1.85 + i * 0.148
    const y = 2.44 - Math.sin((i / 25) * Math.PI * 3) * 0.06
    b.add('sphere', 'std', [x, y, fz + 0.72], [0.2, 0.17, 0.2], i % 3 ? '#1d3a2a' : '#234a33')
    if (i % 4 === 1) b.add('sphere', 'std', [x + 0.04, y - 0.05, fz + 0.8], [0.05, 0.05, 0.05], '#a0262c')
  }
  for (const [x, h] of [[-1.5, 0.32], [-1.3, 0.22], [1.3, 0.26], [1.52, 0.36]] as [number, number][]) {
    b.add('cyl', 'std', [x, 2.46 + h / 2, fz + 0.4], [0.07, h, 0.07], '#efe6d2')
    candles.push([x, 2.46 + h + 0.03, fz + 0.4])
  }
  ;[-0.9, 0, 0.9].forEach((x, i) => {
    const col = [C.burgundy, C.cream, C.pine][i]
    b.box([x, 2.0, fz + 0.72], [0.3, 0.55, 0.08], col)
    b.box([x + 0.1, 1.74, fz + 0.72], [0.42, 0.18, 0.09], col)
    b.box([x, 2.28, fz + 0.73], [0.36, 0.14, 0.1], '#f2efe8')
  })
  b.add('cyl', 'metal', [0, 3.15, fz + 0.42], [0.62, 0.06, 0.62], C.gold, [Math.PI / 2, 0, 0])
  b.add('cyl', 'std', [0, 3.15, fz + 0.45], [0.52, 0.03, 0.52], '#f1e7d2', [Math.PI / 2, 0, 0])
  b.box([0, 3.22, fz + 0.48], [0.03, 0.18, 0.01], C.iron)
  b.box([0.06, 3.15, fz + 0.48], [0.13, 0.025, 0.01], C.iron)
  b.add('torus', 'std', [0, 3.75, fz + 0.42], [0.7, 0.7, 1.3], '#1d3a2a')
  b.add('box', 'std', [0, 3.47, fz + 0.48], [0.16, 0.12, 0.05], C.burgundy)

  // rug & armchairs by the fire
  b.box([0, 0.012, fz + 2.1], [3.4, 0.02, 2.0], '#5c2328')
  b.box([0, 0.014, fz + 2.1], [3.1, 0.02, 1.7], '#7a3036')
  b.box([0, 0.016, fz + 2.1], [2.7, 0.02, 1.3], '#5c2328')
  for (const s of [-1, 1]) {
    // angled in towards the hearth, a little apart, so both seats face the fire
    b.at([s * 1.8, 0, fz + 2.25], -s * 2.3, () => {
      b.box([0, 0.3, 0], [0.9, 0.36, 0.85], '#6b2a2f')
      b.box([0, 0.52, -0.05], [0.74, 0.12, 0.7], '#7d3238')
      b.box([0, 0.9, -0.38], [0.9, 0.9, 0.18], '#6b2a2f')
      for (const a of [-1, 1]) b.box([a * 0.42, 0.62, 0], [0.14, 0.3, 0.85], '#5e252a')
      for (const a of [-1, 1]) for (const z of [-1, 1]) b.add('cyl', 'std', [a * 0.38, 0.06, z * 0.36], [0.06, 0.12, 0.06], C.woodDark)
      b.box([0.05, 0.62, -0.18], [0.36, 0.3, 0.12], '#d8c6a6', [0.2, 0, 0.1])
    })
  }

  // --- tables -----------------------------------------------------------
  const tables: [number, number][] = [[-2.6, -1.0], [2.0, -0.6], [-1.2, 1.7], [-4.2, 1.0]]
  tables.forEach(([x, z], i) => {
    roundTable(b, [x, 0, z])
    chair(b, [x, 0, z - 0.75], 0)
    chair(b, [x + 0.7, 0, z + 0.35], -2.1)
    if (i !== 2) chair(b, [x - 0.7, 0, z + 0.35], 2.1)
    b.add('cyl', 'std', [x + 0.15, 0.8, z - 0.1], [0.08, 0.1, 0.08], '#e9dcc4')
    candles.push([x + 0.15, 0.89, z - 0.1])
    if (i !== 2) steam.push(mug(b, [x - 0.22, 0.775, z + 0.12], [C.cream, C.burgundy, C.pine][i % 3]))
    // a small sprig of fir on every table
    b.add('sphere', 'std', [x + 0.25, 0.8, z + 0.2], [0.18, 0.06, 0.12], '#1d3a2a')
  })

  // --- counter & shelves on the right wall ------------------------------
  const cx = W / 2 - 1.0
  b.box([cx, 0.52, -0.9], [0.8, 1.04, 5.2], C.wood)
  for (let z = -3.2; z <= 1.4; z += 0.65) b.box([cx - 0.41, 0.52, z], [0.02, 0.8, 0.5], '#5a4031')
  b.box([cx, 1.07, -0.9], [0.95, 0.07, 5.35], '#2e211a')
  b.add('box', 'metal', [cx - 0.47, 1.03, -0.9], [0.02, 0.03, 5.35], C.gold)
  // espresso machine & cake stands
  b.at([cx + 0.1, 1.1, -2.6], 0, () => {
    b.box([0, 0.28, 0], [0.5, 0.56, 0.6], '#9a5a36')
    b.add('half', 'metal', [0, 0.56, 0], [0.4, 0.3, 0.4], '#c77d4a')
    b.add('sphere', 'metal', [0, 0.78, 0], [0.12, 0.12, 0.12], C.gold)
    b.add('cyl', 'metal', [-0.3, 0.3, 0.12], [0.06, 0.2, 0.06], '#c9c4bb', [0, 0, Math.PI / 2])
    b.add('cyl', 'metal', [-0.3, 0.3, -0.12], [0.06, 0.2, 0.06], '#c9c4bb', [0, 0, Math.PI / 2])
  })
  for (const [z, cake] of [[-1.5, '#5a2a1c'], [-0.7, '#efe2cc'], [0.2, '#7a2f35']] as [number, string][]) {
    b.add('cyl', 'metal', [cx, 1.2, z], [0.05, 0.18, 0.05], '#c9c4bb')
    b.add('cyl', 'std', [cx, 1.3, z], [0.5, 0.025, 0.5], '#f4f1e9')
    b.add('cyl', 'std', [cx, 1.39, z], [0.38, 0.16, 0.38], cake)
    b.add('cyl', 'std', [cx, 1.48, z], [0.39, 0.03, 0.39], '#f4f1e9')
    b.add('sphere', 'std', [cx, 1.52, z], [0.06, 0.06, 0.06], '#a0262c')
  }
  for (let i = 0; i < 5; i++) mug(b, [cx + 0.1, 1.105, 0.8 + i * 0.16], i % 2 ? C.cream : C.burgundy)
  // shelves of jars behind the counter
  const sx = W / 2 - 0.2
  for (const y of [1.55, 2.05, 2.55]) {
    b.box([sx, y, -0.9], [0.36, 0.05, 4.8], C.woodDark)
    for (let z = -3.1; z < 1.4; z += 0.32) {
      if (r() < 0.2) continue
      const h = 0.16 + r() * 0.16
      const jar = ['#b58a54', '#7a3a2a', '#d8c6a6', '#5a6e4a', '#a0262c', '#e3d6be'][Math.floor(r() * 6)]
      b.add('cyl', r() > 0.5 ? 'std' : 'metal', [sx, y + 0.025 + h / 2, z], [0.16, h, 0.16], jar)
      b.add('cyl', 'std', [sx, y + 0.03 + h, z], [0.13, 0.03, 0.13], C.woodDark)
    }
  }
  // chalkboard frame (the board itself is a textured mesh)
  b.box([W / 2 - 0.06, 3.3, -0.9], [0.06, 1.12, 2.86], C.woodDark)

  // --- gramophone on a cabinet beside the fireplace ----------------------
  b.at(GRAMOPHONE, 0.45, () => {
    b.box([0, 0.42, 0], [0.75, 0.84, 0.6], '#5a3d2b')
    b.box([0, 0.86, 0], [0.8, 0.04, 0.65], '#3a2a20')
    b.box([0, 0.97, 0], [0.55, 0.18, 0.45], '#6b4a34')
    b.add('cyl', 'std', [0, 1.07, 0], [0.4, 0.02, 0.4], '#141414')
    b.add('cyl', 'metal', [0.18, 1.2, -0.12], [0.03, 0.3, 0.03], C.gold)
    b.add('cone', 'metal', [0.05, 1.55, 0.0], [0.6, 0.75, 0.6], C.gold, [0.9, 0, -0.5])
  })

  // --- little Christmas tree in the corner -----------------------------
  b.at([-W / 2 + 1.0, 0, -D / 2 + 1.0], 0, () => {
    b.box([0, 0.18, 0], [0.45, 0.36, 0.45], C.burgundy)
    b.add('cyl', 'std', [0, 0.45, 0], [0.12, 0.3, 0.12], C.woodDark)
    for (let i = 0; i < 4; i++) {
      const s = 1.4 - i * 0.3
      b.add('cone', 'std', [0, 0.85 + i * 0.5, 0], [s, 0.95, s], i % 2 ? '#1a3626' : '#1f3d2e')
    }
    for (let i = 0; i < 18; i++) {
      const y = 0.6 + r() * 1.9
      const rad = (1.4 - ((y - 0.6) / 2.1) * 1.3) * 0.48
      const a = r() * Math.PI * 2
      b.add('sphere', 'metal', [Math.cos(a) * rad, y, Math.sin(a) * rad], [0.08, 0.08, 0.08], [C.gold, C.burgundy, '#d8e2ee'][i % 3])
    }
    for (let i = 0; i < 40; i++) {
      const t = i / 40
      const y = 0.55 + t * 2.0
      const rad = (1.4 - ((y - 0.6) / 2.1) * 1.3) * 0.5
      const a = t * Math.PI * 12
      b.fairy.push({ p: b.world([Math.cos(a) * rad, y, Math.sin(a) * rad]), c: new THREE.Color(WARM_LIGHTS[i % 4]), mode: 0, phase: r() })
    }
  })

  // --- pendant lamps & a garland along the beams -------------------------
  for (const [x, z] of [[-2.6, -1.0], [2.0, -0.6], [-1.2, 1.7]] as [number, number][]) {
    b.add('cyl', 'std', [x, (H + 2.9) / 2, z], [0.015, H - 2.9, 0.015], C.iron)
    b.add('cone', 'metal', [x, 2.82, z], [0.55, 0.32, 0.55], '#b8873e')
    lamps.push([x, 2.62, z])
  }
  b.string([-W / 2 + 0.2, H - 0.3, -D / 2 + 0.9], [W / 2 - 0.2, H - 0.3, -D / 2 + 0.9], 34, 0.35, WARM_LIGHTS)
  b.string([-W / 2 + 0.2, H - 0.3, -D / 2 + 4.1], [W / 2 - 0.2, H - 0.3, -D / 2 + 4.1], 34, 0.35, WARM_LIGHTS)
  // candle on every window sill, wreath in every window
  for (const z of [-2.6, 0, 2.6]) {
    b.add('cyl', 'std', [-W / 2 + 0.1, 1.05, z + 0.4], [0.08, 0.2, 0.08], '#efe6d2')
    candles.push([-W / 2 + 0.1, 1.18, z + 0.4])
    b.add('torus', 'std', [-W / 2 - 0.05, 2.1, z], [0.6, 0.6, 1.2], '#1d3a2a', [0, Math.PI / 2, 0])
    b.add('box', 'std', [-W / 2 + 0.0, 1.8, z], [0.04, 0.12, 0.16], C.burgundy)
  }
  return { b, steam, candles, lamps }
}

function chalkboardTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 400
  const ctx = c.getContext('2d')!
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const draw = () => {
    ctx.fillStyle = '#1d2422'
    ctx.fillRect(0, 0, 1024, 400)
    // chalk dust
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`
      ctx.fillRect(Math.random() * 1024, Math.random() * 400, 2, 2)
    }
    ctx.fillStyle = 'rgba(244,241,233,0.92)'
    ctx.textAlign = 'center'
    ctx.font = 'italic 500 76px "Cormorant Garamond", Georgia, serif'
    ctx.fillText('Chocolat Chaud', 512, 108)
    ctx.strokeStyle = 'rgba(214,173,105,0.8)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(380, 138)
    ctx.lineTo(644, 138)
    ctx.stroke()
    ctx.font = '500 34px "Cormorant Garamond", Georgia, serif'
    ;['Classic · Spiced Orange · Gingerbread', 'Snowfall White · Ember & Cocoa · Hazelnut'].forEach((l, i) =>
      ctx.fillText(l, 512, 206 + i * 52),
    )
    ctx.fillStyle = 'rgba(214,173,105,0.9)'
    ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif'
    ctx.fillText('~ ask for the menu ~', 512, 350)
    tex.needsUpdate = true
  }
  draw()
  void document.fonts?.load('italic 500 76px "Cormorant Garamond"').then(draw).catch(() => {})
  return tex
}

export function CafeInterior({
  fireBoost,
  orders,
  onMenu,
  onGramophone,
  onFire,
  onNote,
  gramophoneOn,
  seat,
  onSit,
}: {
  fireBoost: { current: number }
  orders: string[]
  onMenu: () => void
  onGramophone: () => void
  onFire: () => void
  onNote: () => void
  gramophoneOn: boolean
  seat: SeatId | null
  onSit: (id: SeatId) => void
}) {
  const built = useMemo(buildCafe, [])
  const board = useMemo(chalkboardTexture, [])
  useEffect(() => () => board.dispose(), [board])
  const disc = useRef<THREE.Mesh>(null!)
  useFrame((_, dt) => {
    fireBoost.current += (1 - fireBoost.current) * Math.min(1, dt * 0.8)
    if (gramophoneOn && disc.current) disc.current.rotation.y -= dt * 3.5
  })
  // drinks you ordered arrive on the table by the window
  const served = orders.slice(-3)

  return (
    <>
      <hemisphereLight args={['#ffd9a8', '#3a2418', 0.55]} />
      <ambientLight intensity={0.12} color="#ffcf9a" />
      <PartsBatches parts={built.b.parts} />
      <FairyLights bulbs={built.b.fairy} size={0.06} boost={() => 1.3} />
      <Fire position={[0, 0.12, -D / 2 + 0.45]} boost={fireBoost} />
      {built.candles.map((p, i) => (
        <CandleFlame key={i} position={p} />
      ))}
      {built.lamps.map((p, i) => (
        <group key={i} position={p}>
          <mesh raycast={() => null}>
            <sphereGeometry args={[0.07, 12, 8]} />
            <meshBasicMaterial color={[3, 2.2, 1.2]} toneMapped={false} />
          </mesh>
          <pointLight color="#ffc98a" intensity={5} distance={6} decay={1.6} />
        </group>
      ))}
      {built.steam.map((p, i) => (
        <Steam key={i} position={p} />
      ))}
      {served.map((cup, i) => {
        const p: [number, number, number] = [-1.45 + i * 0.28, 0.775, 1.45 + (i % 2) * 0.12]
        return (
          <group key={`${cup}-${i}`} position={p}>
            <mesh raycast={() => null}>
              <cylinderGeometry args={[0.05, 0.045, 0.11, 16]} />
              <meshStandardMaterial color={cup} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.052, 0]} raycast={() => null}>
              <cylinderGeometry args={[0.043, 0.043, 0.01, 16]} />
              <meshStandardMaterial color="#4a2a1c" roughness={0.3} />
            </mesh>
            <Steam position={[0, 0.06, 0]} />
          </group>
        )
      })}
      <SeatCamera seat={seat ? SEAT_MAP[seat] : null} />
      {SEATS.filter((st) => st.id !== seat).map((st) => (
        <Hotspot
          key={st.id}
          quiet
          position={[st.pos[0], 0.6, st.pos[1]]}
          size={st.id.startsWith('armchair') ? [1.0, 1.2, 1.0] : [0.55, 1.0, 0.55]}
          label={st.name}
          hint="Sit here"
          labelOffset={0.25}
          onSelect={() => onSit(st.id)}
        />
      ))}

      {/* chalkboard */}
      <mesh position={[W / 2 - 0.1, 3.3, -0.9]} rotation={[0, -Math.PI / 2, 0]} raycast={() => null}>
        <planeGeometry args={[2.7, 1.0]} />
        <meshStandardMaterial map={board} roughness={0.95} />
      </mesh>
      {/* the gramophone record spins while it plays */}
      <mesh ref={disc} position={[GRAMOPHONE[0], 1.085, GRAMOPHONE[2]]} raycast={() => null}>
        <cylinderGeometry args={[0.19, 0.19, 0.012, 32]} />
        <meshStandardMaterial color="#111" roughness={0.3} metalness={0.4} />
      </mesh>
      <WindowView x={-W / 2} depth={D} />

      <Hotspot position={[0, 0.9, -D / 2 + 0.7]} size={[1.9, 1.4, 0.9]} label="The fireplace" hint="Stoke the fire" onSelect={onFire} />
      <Hotspot position={[W / 2 - 0.3, 3.3, -0.9]} size={[0.4, 1.1, 2.8]} label="Hot chocolate menu" hint="Open" onSelect={onMenu} labelOffset={0.15} />
      <Hotspot position={[GRAMOPHONE[0], 1.2, GRAMOPHONE[2]]} size={[0.9, 1.0, 0.9]} label="Gramophone" hint={gramophoneOn ? 'Lift the needle' : 'Play a record'} onSelect={onGramophone} />
      <Hotspot position={[-2.6, 0.85, -1.0]} size={[0.6, 0.2, 0.6]} label="A folded note" hint="Read" onSelect={onNote} labelOffset={0.25}>
        <mesh position={[0.18, -0.07, 0.18]} rotation={[-Math.PI / 2, 0, 0.5]} raycast={() => null}>
          <planeGeometry args={[0.24, 0.17]} />
          <meshStandardMaterial color="#f1e7d2" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.18, -0.065, 0.18]} raycast={() => null}>
          <cylinderGeometry args={[0.025, 0.025, 0.01, 12]} />
          <meshStandardMaterial color="#7a1f26" roughness={0.5} />
        </mesh>
      </Hotspot>
    </>
  )
}
