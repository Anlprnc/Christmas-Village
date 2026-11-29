import { Builder, C, type V3 } from '../../scene/architecture/kit'
import { rng } from '../../utils/random'

export interface RoomOpts {
  w: number
  d: number
  h: number
  wall: string
  wainscot?: string
  floorA?: string
  floorB?: string
  ceiling?: string
  beam?: string
  /** z positions of window openings in the left wall (x = -w/2) */
  windowsLeft?: number[]
  windowW?: number
  sill?: number
  head?: number
  seed?: number
}

/**
 * Builds an interior shell: plank floor, wainscoting, plaster walls, a beamed
 * ceiling and real window openings in the left wall (so the snow outside shows).
 */
export function room(b: Builder, o: RoomOpts) {
  const r = rng(o.seed ?? 3)
  const hw = o.w / 2
  const hd = o.d / 2
  const t = 0.3
  const wain = o.wainscot ?? C.woodDark
  const ww = o.windowW ?? 1.5
  const sill = o.sill ?? 0.95
  const head = o.head ?? 2.75

  // floorboards
  const n = Math.ceil(o.w / 0.42)
  for (let i = 0; i < n; i++) {
    const x = -hw + 0.21 + i * 0.42
    let z = -hd
    while (z < hd - 0.01) {
      const len = Math.min(1.4 + r() * 2.2, hd - z)
      const shade = r()
      b.box([x, -0.05, z + len / 2], [0.41, 0.1, len - 0.015], shade > 0.5 ? o.floorA ?? C.woodLight : o.floorB ?? '#6a4c38')
      z += len
    }
  }
  // ceiling & beams
  b.box([0, o.h + 0.1, 0], [o.w, 0.2, o.d], o.ceiling ?? '#3a2a20')
  for (let z = -hd + 0.9; z < hd; z += 1.6) b.box([0, o.h - 0.12, z], [o.w, 0.24, 0.22], o.beam ?? C.woodDark)

  // back, right & front walls
  b.box([0, o.h / 2, -hd - t / 2], [o.w + t * 2, o.h, t], o.wall)
  b.box([hw + t / 2, o.h / 2, 0], [t, o.h, o.d], o.wall)
  b.box([0, o.h / 2, hd + t / 2], [o.w + t * 2, o.h, t], o.wall)

  // left wall with openings
  const xs = -hw - t / 2
  const wins = [...(o.windowsLeft ?? [])].sort((a, c) => a - c)
  b.box([xs, sill / 2, 0], [t, sill, o.d], o.wall)
  b.box([xs, (head + o.h) / 2, 0], [t, o.h - head, o.d], o.wall)
  let z0 = -hd
  for (const wz of [...wins, hd + ww / 2]) {
    const z1 = Math.min(wz - ww / 2, hd)
    if (z1 > z0) b.box([xs, (sill + head) / 2, (z0 + z1) / 2], [t, head - sill, z1 - z0], o.wall)
    z0 = wz + ww / 2
  }
  // window frames, muntins & deep sills
  for (const wz of wins) {
    b.box([-hw + 0.02, sill - 0.04, wz], [0.34, 0.08, ww + 0.3], C.woodDark)
    b.box([-hw + 0.02, head + 0.06, wz], [0.12, 0.12, ww + 0.3], C.woodDark)
    for (const s of [-1, 1]) b.box([-hw + 0.02, (sill + head) / 2, wz + s * (ww / 2 + 0.06)], [0.12, head - sill + 0.2, 0.12], C.woodDark)
    b.box([xs, (sill + head) / 2, wz], [0.06, head - sill, 0.06], C.woodDark)
    b.box([xs, sill + (head - sill) * 0.62, wz], [0.06, 0.06, ww], C.woodDark)
    // snow drifted against the outside of the glass
    b.add('half', 'snow', [xs - 0.25, sill, wz], [0.5, 0.35, ww * 0.9], C.snow)
  }

  // wainscoting on the solid walls
  const wainH = 1.05
  const panel = (p: V3, s: V3) => b.box(p, s, wain)
  panel([0, wainH / 2, -hd + 0.03], [o.w, wainH, 0.06])
  panel([hw - 0.03, wainH / 2, 0], [0.06, wainH, o.d])
  panel([0, wainH / 2, hd - 0.03], [o.w, wainH, 0.06])
  b.box([0, wainH, -hd + 0.06], [o.w, 0.06, 0.1], C.woodLight)
  b.box([hw - 0.06, wainH, 0], [0.1, 0.06, o.d], C.woodLight)
  // vertical panel battens
  for (let x = -hw + 0.6; x < hw; x += 0.6) b.box([x, wainH / 2, -hd + 0.07], [0.04, wainH - 0.1, 0.03], C.woodLight)
  for (let z = -hd + 0.6; z < hd; z += 0.6) b.box([hw - 0.07, wainH / 2, z], [0.03, wainH - 0.1, 0.04], C.woodLight)
  // skirting
  b.box([0, 0.07, -hd + 0.08], [o.w, 0.14, 0.04], C.woodDark)
}

/** A round café table with a pedestal. */
export function roundTable(b: Builder, p: V3, top = C.woodLight) {
  b.at(p, 0, () => {
    b.add('cyl', 'std', [0, 0.75, 0], [1.1, 0.05, 1.1], top)
    b.add('cyl', 'std', [0, 0.38, 0], [0.09, 0.74, 0.09], C.iron)
    b.add('cyl', 'std', [0, 0.02, 0], [0.55, 0.04, 0.55], C.iron)
  })
}

/** A bentwood chair facing local +Z. */
export function chair(b: Builder, p: V3, ry: number, seat = C.wood) {
  b.at(p, ry, () => {
    b.add('cyl', 'std', [0, 0.46, 0], [0.44, 0.05, 0.44], seat)
    for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) {
      b.add('cyl', 'std', [x, 0.23, z], [0.035, 0.46, 0.035], C.woodDark, [z * 0.4, 0, -x * 0.4])
    }
    // bentwood back: two curved posts and a rail
    for (const s of [-1, 1]) b.add('cyl', 'std', [s * 0.15, 0.7, -0.2], [0.035, 0.5, 0.035], C.woodDark, [-0.12, 0, s * 0.08])
    b.box([0, 0.93, -0.23], [0.4, 0.07, 0.05], C.woodDark, [-0.12, 0, 0])
    b.box([0, 0.74, -0.21], [0.32, 0.035, 0.03], C.woodDark, [-0.12, 0, 0])
  })
}

/** A mug with a handle; returns the rim position for steam. */
export function mug(b: Builder, p: V3, color: string = C.cream): V3 {
  b.at(p, 0, () => {
    b.add('cyl', 'std', [0, 0.055, 0], [0.09, 0.11, 0.09], color)
    b.add('cyl', 'std', [0, 0.1, 0], [0.075, 0.01, 0.075], '#4a2a1c')
    b.add('torus', 'std', [0.055, 0.055, 0], [0.06, 0.06, 0.12], color)
  })
  return [p[0], p[1] + 0.11, p[2]]
}
