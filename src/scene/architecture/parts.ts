import { Builder, C, type V3 } from './kit'
import { rng } from '../../utils/random'

export const WARM_LIGHTS = ['#ffd69a', '#ffc47a', '#ffe2b0', '#ffcf8a']
export const FESTIVE_LIGHTS = ['#ffd69a', '#ff9a7a', '#ffd69a', '#9fd0a0', '#ffe8c0', '#e8a0a0']

const WINDOW_TINTS = ['#ffd69a', '#ffc983', '#ffdcaa', '#ffbe70', '#ffe2b8']

/**
 * Gable roof whose ridge runs along local Z. Includes the snow layer, a ridge cap
 * and optional icicles along the eaves.
 */
export function gableRoof(
  b: Builder,
  w: number,
  d: number,
  baseY: number,
  roofH: number,
  color: string,
  opts: { overhang?: number; thick?: number; icicles?: boolean; seed?: number; snow?: boolean } = {},
) {
  const o = opts.overhang ?? 0.5
  const t = opts.thick ?? 0.2
  const hw = w / 2
  const a = Math.atan2(roofH, hw)
  const L = Math.hypot(hw, roofH) + o
  const dz = d + o * 2
  const ridgeY = baseY + roofH
  const r = rng(opts.seed ?? 1)
  for (const side of [1, -1]) {
    const dirX = Math.cos(a) * side
    const dirY = -Math.sin(a)
    const nX = Math.sin(a) * side
    const nY = Math.cos(a)
    const cx = dirX * (L / 2)
    const cy = ridgeY + dirY * (L / 2)
    b.box([cx + nX * (t / 2), cy + nY * (t / 2), 0], [L, t, dz], color, [0, 0, -a * side])
    if (opts.snow !== false) {
      const st = 0.16 + r() * 0.06
      b.snow([cx + nX * (t + st / 2 - 0.01), cy + nY * (t + st / 2 - 0.01), 0], [L - 0.06, st, dz - 0.08], [0, 0, -a * side])
    }
    if (opts.icicles) {
      const eaveX = dirX * L + nX * 0.02
      const eaveY = ridgeY + dirY * L
      const n = Math.floor(dz / 0.32)
      for (let i = 0; i < n; i++) {
        if (r() < 0.35) continue
        const len = 0.18 + r() * r() * 0.7
        b.add('cone', 'snow', [eaveX, eaveY - len / 2, -dz / 2 + 0.2 + i * 0.32], [0.09, len, 0.09], '#e6eefa', [Math.PI, 0, 0])
      }
    }
  }
  // ridge cap
  b.box([0, ridgeY + t * 0.9, 0], [0.32, 0.22, dz + 0.02], C.woodDark)
  if (opts.snow !== false) b.snow([0, ridgeY + t * 1.15, 0], [0.42, 0.16, dz], [0, 0, 0])
}

export interface WindowOpts {
  w?: number
  h?: number
  trim?: string
  shutters?: string
  flowerBox?: boolean
  seed: number
  dark?: boolean
  arch?: boolean
  tint?: string
}

/** A window on a facade plane at z=0 (facing +Z), centred at (x, y). */
export function windowAt(b: Builder, x: number, y: number, o: WindowOpts) {
  const r = rng(o.seed)
  const ww = o.w ?? 0.78
  const wh = o.h ?? 1.08
  const trim = o.trim ?? C.cream
  const tint = o.tint ?? WINDOW_TINTS[Math.floor(r() * WINDOW_TINTS.length)]
  // a few windows are darker (curtains drawn) — the village feels lived in
  const k = o.dark ? 0.16 : r() < 0.14 ? 0.35 : 0.75 + r() * 0.35
  b.box([x, y, 0.035], [ww + 0.2, wh + 0.2, 0.07], trim)
  b.add('box', 'window', [x, y, 0.07], [ww, wh, 0.05], scaleColor(tint, k))
  if (o.arch) {
    b.add('cyl', 'window', [x, y + wh / 2, 0.07], [ww, 0.05, ww], scaleColor(tint, k), [Math.PI / 2, 0, 0])
    b.add('cyl', 'std', [x, y + wh / 2, 0.035], [ww + 0.2, 0.06, ww + 0.2], trim, [Math.PI / 2, 0, 0])
  }
  b.box([x, y, 0.1], [0.06, wh, 0.03], trim)
  b.box([x, y + wh * 0.12, 0.1], [ww, 0.06, 0.03], trim)
  // sill + snow on sill
  b.box([x, y - wh / 2 - 0.08, 0.1], [ww + 0.36, 0.08, 0.22], trim)
  b.snow([x, y - wh / 2 - 0.02, 0.12], [ww + 0.32, 0.07, 0.2])
  if (o.shutters) {
    for (const s of [-1, 1]) {
      b.box([x + s * (ww / 2 + 0.1 + ww * 0.26), y, 0.05], [ww * 0.5, wh + 0.12, 0.05], o.shutters)
      b.box([x + s * (ww / 2 + 0.1 + ww * 0.26), y, 0.08], [ww * 0.36, 0.05, 0.02], C.woodDark)
    }
  }
  if (o.flowerBox) {
    b.box([x, y - wh / 2 - 0.28, 0.2], [ww + 0.2, 0.26, 0.26], C.wood)
    b.box([x, y - wh / 2 - 0.1, 0.2], [ww + 0.1, 0.14, 0.2], C.pineLight)
    b.snow([x, y - wh / 2 - 0.01, 0.2], [ww + 0.14, 0.06, 0.22])
  }
}

function scaleColor(hex: string, k: number) {
  const c = parseInt(hex.slice(1), 16)
  const rr = ((c >> 16) & 255) / 255
  const gg = ((c >> 8) & 255) / 255
  const bb = (c & 255) / 255
  return `rgb(${Math.round(rr * k * 255)},${Math.round(gg * k * 255)},${Math.round(bb * k * 255)})`
}

export interface HouseOpts {
  w: number
  d: number
  h: number
  roofH: number
  wall: string
  roof: string
  trim?: string
  shutters?: string
  timber?: boolean
  chalet?: boolean
  chimney?: number | false
  door?: boolean
  doorColor?: string
  shop?: boolean
  wreath?: boolean
  icicles?: boolean
  flowerBoxes?: boolean
  gableWindow?: boolean
  seed: number
}

/**
 * A complete gabled house in local space: footprint centred on the origin,
 * front facade facing +Z. Returns useful heights for decorating.
 */
export function house(b: Builder, o: HouseOpts) {
  const r = rng(o.seed)
  const base = 0.38
  const top = base + o.h
  const trim = o.trim ?? C.cream
  const floors = Math.max(1, Math.round(o.h / 2.7))
  const floorH = o.h / floors

  // foundation & walls
  b.box([0, base / 2, 0], [o.w + 0.28, base, o.d + 0.28], C.stoneDark)
  if (o.chalet) {
    b.box([0, base + floorH / 2, 0], [o.w, floorH, o.d], C.stone)
    b.box([0, base + floorH + (o.h - floorH) / 2, 0], [o.w, o.h - floorH, o.d], C.wood)
  } else {
    b.box([0, top - o.h / 2, 0], [o.w, o.h, o.d], o.wall)
  }
  // gable ends
  b.add('prism', 'std', [0, top, 0], [o.w, o.roofH, o.d - 0.02], o.chalet ? C.wood : o.wall)
  // eave trim boards
  b.box([0, top - 0.08, o.d / 2 + 0.02], [o.w + 0.05, 0.16, 0.06], trim)
  b.box([0, top - 0.08, -o.d / 2 - 0.02], [o.w + 0.05, 0.16, 0.06], trim)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box([sx * (o.w / 2 + 0.01), top - o.h / 2, sz * (o.d / 2 + 0.01)], [0.14, o.h, 0.14], o.chalet ? C.woodDark : trim)
  }

  gableRoof(b, o.w, o.d, top, o.roofH, o.roof, {
    overhang: o.chalet ? 0.85 : 0.5,
    icicles: o.icicles ?? true,
    seed: o.seed + 3,
  })

  // four facades
  const faces: { ry: number; off: number; width: number; front: boolean }[] = [
    { ry: 0, off: o.d / 2, width: o.w, front: true },
    { ry: Math.PI, off: o.d / 2, width: o.w, front: false },
    { ry: Math.PI / 2, off: o.w / 2, width: o.d, front: false },
    { ry: -Math.PI / 2, off: o.w / 2, width: o.d, front: false },
  ]
  faces.forEach((f, fi) => {
    b.at([Math.sin(f.ry) * f.off, 0, Math.cos(f.ry) * f.off], f.ry, () => {
      const side = fi >= 2
      for (let fl = 0; fl < floors; fl++) {
        const y = base + fl * floorH + floorH * 0.55
        const shopFloor = o.shop && f.front && fl === 0
        const ww = shopFloor ? 1.7 : 0.78
        const wh = shopFloor ? 1.6 : 1.08
        const n = Math.max(1, Math.floor((f.width - 0.6) / (shopFloor ? 2.7 : 1.75)))
        const spacing = f.width / n
        for (let k = 0; k < n; k++) {
          const x = -f.width / 2 + spacing * (k + 0.5)
          if (f.front && fl === 0 && o.door !== false && Math.abs(x) < (shopFloor ? 1.6 : 1.0)) continue
          if (side && r() < 0.25) continue
          windowAt(b, x, shopFloor ? base + 1.55 : y, {
            w: ww,
            h: wh,
            trim,
            shutters: shopFloor ? undefined : o.shutters,
            flowerBox: !shopFloor && fl > 0 && o.flowerBoxes,
            seed: o.seed * 31 + fi * 7 + fl * 3 + k,
          })
        }
        if (o.timber && !side && fl > 0) {
          // floor beam
          b.box([0, base + fl * floorH, 0.04], [f.width, 0.18, 0.07], C.woodDark)
        }
      }
      if (o.timber && !side) {
        const spacing = f.width / Math.max(1, Math.floor((f.width - 0.6) / 1.75))
        for (let x = -f.width / 2; x <= f.width / 2 + 0.01; x += spacing) {
          b.box([x, top - o.h / 2, 0.04], [0.16, o.h, 0.07], C.woodDark)
        }
        for (let fl = 1; fl < floors; fl++) {
          for (const s of [-1, 1]) {
            b.box([s * (f.width / 2 - 0.45), base + fl * floorH + floorH * 0.5, 0.045], [0.12, floorH * 1.05, 0.06], C.woodDark, [0, 0, s * 0.55])
          }
        }
        b.box([0, top - 0.1, 0.045], [f.width, 0.18, 0.07], C.woodDark)
      }
      if (o.chalet && !side && floors > 1) {
        // carved wooden balcony across the upper floor
        const by = base + floorH
        b.box([0, by, 0.5], [f.width + 0.3, 0.14, 1.0], C.woodDark)
        b.snow([0, by + 0.08, 0.95], [f.width + 0.3, 0.06, 0.12])
        for (let x = -f.width / 2 - 0.1; x <= f.width / 2 + 0.11; x += 0.32) {
          b.box([x, by + 0.48, 0.98], [0.08, 0.8, 0.05], C.woodLight)
        }
        b.box([0, by + 0.9, 0.98], [f.width + 0.3, 0.1, 0.1], C.woodDark)
        b.snow([0, by + 0.98, 0.98], [f.width + 0.28, 0.07, 0.14])
      }
      if (f.front && o.door !== false) door(b, base, o, r())
      if (f.front && o.gableWindow !== false) {
        const gy = top + o.roofH * 0.36
        b.add('cyl', 'window', [0, gy, 0.05], [0.7, 0.06, 0.7], WINDOW_TINTS[1], [Math.PI / 2, 0, 0])
        b.add('torus', 'std', [0, gy, 0.08], [0.82, 0.82, 0.5], trim)
      }
    })
  })

  // chimney
  if (o.chimney !== false) {
    const cx = (o.chimney ?? 0.45) * (o.w / 2)
    const roofYAt = top + o.roofH * (1 - Math.abs(cx) / (o.w / 2))
    const cTop = top + o.roofH + 0.8
    const hgt = cTop - roofYAt + 0.3
    const cz = -o.d * 0.2
    b.box([cx, cTop - hgt / 2, cz], [0.72, hgt, 0.72], '#6a3a30')
    b.box([cx, cTop + 0.06, cz], [0.88, 0.14, 0.88], C.stoneDark)
    b.snow([cx, cTop + 0.18, cz], [0.84, 0.12, 0.84])
    b.emitSmoke([cx, cTop + 0.3, cz])
  }

  // soft snow drifts against the walls
  for (let i = 0; i < 3; i++) {
    const side = Math.floor(r() * 4)
    const along = (r() - 0.5) * 0.8
    const p: V3 =
      side === 0 ? [along * o.w, 0, o.d / 2 + 0.25] :
      side === 1 ? [along * o.w, 0, -o.d / 2 - 0.25] :
      side === 2 ? [o.w / 2 + 0.25, 0, along * o.d] : [-o.w / 2 - 0.25, 0, along * o.d]
    if (side === 0 && Math.abs(p[0]) < 1.4) continue
    b.add('half', 'snow', p, [1.6 + r() * 1.6, 0.5 + r() * 0.5, 1.0 + r() * 0.6], C.snow, [0, r() * 3, 0])
  }
  return { base, top, floorH }
}

function door(b: Builder, base: number, o: HouseOpts, rand: number) {
  const color = o.doorColor ?? (rand > 0.5 ? C.burgundy : C.pine)
  const trim = o.trim ?? C.cream
  const dh = 2.15
  b.box([0, base + dh / 2 + 0.05, 0.05], [1.38, dh + 0.22, 0.1], trim)
  b.box([0, base + dh / 2, 0.1], [1.1, dh, 0.1], color)
  b.box([0, base + dh * 0.72, 0.16], [0.5, 0.42, 0.04], C.woodDark)
  b.add('box', 'window', [0, base + dh * 0.72, 0.18], [0.4, 0.32, 0.02], '#d9a066')
  b.add('sphere', 'metal', [0.38, base + dh * 0.45, 0.18], [0.08, 0.08, 0.08], C.gold)
  // step
  b.box([0, 0.14, 0.45], [1.7, 0.28, 0.6], C.stoneDark)
  b.snow([0.25, 0.31, 0.48], [1.0, 0.06, 0.5])
  // door canopy
  b.at([0, base + dh + 0.42, 0.45], 0, () => {
    b.box([0.85, -0.3, 0], [0.08, 0.6, 0.08], C.woodDark, [0.6, 0, 0])
    b.box([-0.85, -0.3, 0], [0.08, 0.6, 0.08], C.woodDark, [0.6, 0, 0])
    b.box([0, 0, 0], [2.0, 0.12, 1.0], C.woodDark, [0.25, 0, 0])
    b.snow([0, 0.11, 0.02], [1.96, 0.12, 0.96], [0.25, 0, 0])
  })
  // lantern beside the door
  b.box([0.95, base + dh * 0.85, 0.15], [0.06, 0.06, 0.25], C.iron)
  b.add('box', 'glow', [0.95, base + dh * 0.85 - 0.12, 0.3], [0.2, 0.28, 0.2], '#ffcf8a')
  b.add('cone4', 'std', [0.95, base + dh * 0.85 + 0.08, 0.3], [0.28, 0.16, 0.28], C.iron)
  b.light([0.95, base + dh * 0.8, 0.6], 0.5)
  if (o.wreath !== false) {
    b.add('torus', 'std', [0, base + dh * 0.72, 0.24], [0.62, 0.62, 0.9], C.pineLight)
    b.add('sphere', 'std', [0, base + dh * 0.72 - 0.3, 0.3], [0.16, 0.12, 0.1], C.burgundy)
  }
}

/** Wrought-iron street lamp; registers a warm light source. */
export function lampPost(b: Builder, p: V3, ry = 0, height = 3.6) {
  b.at(p, ry, () => {
    b.add('cyl', 'std', [0, 0.25, 0], [0.42, 0.5, 0.42], C.iron)
    b.add('cyl', 'std', [0, height / 2, 0], [0.12, height, 0.12], C.iron)
    b.add('sphere', 'metal', [0, height * 0.55, 0], [0.18, 0.18, 0.18], C.gold)
    b.add('cone4', 'std', [0, height + 0.05, 0], [0.42, 0.18, 0.42], C.iron)
    b.add('box', 'glow', [0, height + 0.38, 0], [0.3, 0.46, 0.3], '#ffc77e')
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.box([sx * 0.16, height + 0.38, sz * 0.16], [0.04, 0.5, 0.04], C.iron)
    }
    b.add('cone4', 'std', [0, height + 0.78, 0], [0.5, 0.32, 0.5], C.iron)
    b.add('cone4', 'snow', [0, height + 0.82, 0], [0.44, 0.24, 0.44], C.snow)
    b.add('sphere', 'metal', [0, height + 1.0, 0], [0.1, 0.1, 0.1], C.gold)
    b.light([0, height + 0.35, 0], 1)
  })
}

export function bench(b: Builder, p: V3, ry: number) {
  b.at(p, ry, () => {
    for (const s of [-1, 1]) {
      b.box([s * 0.8, 0.22, 0], [0.08, 0.44, 0.5], C.iron)
      b.box([s * 0.8, 0.7, -0.24], [0.08, 0.6, 0.06], C.iron)
    }
    for (let i = 0; i < 3; i++) b.box([0, 0.46, -0.18 + i * 0.16], [1.8, 0.05, 0.13], C.woodLight)
    for (let i = 0; i < 2; i++) b.box([0, 0.72 + i * 0.2, -0.26], [1.8, 0.12, 0.04], C.woodLight, [-0.12, 0, 0])
    b.snow([0, 0.52, -0.02], [1.7, 0.07, 0.4])
    b.snow([0, 1.03, -0.27], [1.7, 0.05, 0.08])
  })
}

export function fence(b: Builder, a: V3, c: V3, color: string = C.woodLight) {
  const dx = c[0] - a[0]
  const dz = c[2] - a[2]
  const len = Math.hypot(dx, dz)
  const ry = Math.atan2(dx, dz)
  b.at(a, ry, () => {
    const n = Math.max(2, Math.round(len / 0.45))
    for (let i = 0; i <= n; i++) {
      const z = (i / n) * len
      b.box([0, 0.45, z], [0.09, 0.9, 0.06], color)
      b.snow([0, 0.93, z], [0.11, 0.06, 0.09])
    }
    for (const y of [0.3, 0.68]) b.box([0, y, len / 2], [0.05, 0.08, len], color)
    b.snow([0, 0.74, len / 2], [0.08, 0.05, len])
  })
}

export function giftBox(b: Builder, p: V3, s: number, color: string, ribbon: string = C.gold, ry = 0) {
  b.at(p, ry, () => {
    b.box([0, s / 2, 0], [s, s, s], color)
    b.add('box', 'metal', [0, s / 2, 0], [s + 0.02, s + 0.02, s * 0.14], ribbon)
    b.add('box', 'metal', [0, s / 2, 0], [s * 0.14, s + 0.02, s + 0.02], ribbon)
    b.add('torus', 'metal', [s * 0.12, s + 0.04, 0], [s * 0.3, s * 0.3, s * 0.3], ribbon, [0, Math.PI / 2, 0.5])
    b.add('torus', 'metal', [-s * 0.12, s + 0.04, 0], [s * 0.3, s * 0.3, s * 0.3], ribbon, [0, Math.PI / 2, -0.5])
  })
}

export function pineSmall(b: Builder, p: V3, h: number) {
  b.at(p, 0, () => {
    b.add('cyl', 'std', [0, h * 0.08, 0], [h * 0.08, h * 0.16, h * 0.08], C.wood)
    for (let i = 0; i < 3; i++) {
      const y = h * (0.15 + i * 0.25)
      const s = h * (0.62 - i * 0.16)
      b.add('cone', 'std', [0, y + s * 0.45, 0], [s, s * 0.9, s], C.pine)
      b.add('cone', 'snow', [0, y + s * 0.62, 0], [s * 0.7, s * 0.5, s * 0.7], C.snow)
    }
  })
}
