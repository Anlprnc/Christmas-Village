import { Builder, C, type V3 } from './kit'
import {
  bench,
  fence,
  FESTIVE_LIGHTS,
  gableRoof,
  giftBox,
  house,
  lampPost,
  pineSmall,
  WARM_LIGHTS,
  windowAt,
  type HouseOpts,
} from './parts'
import { LOCATION_MAP, faceCentre, locationRotation, polar } from '../../data/locations'
import { rng } from '../../utils/random'

/* ------------------------------------------------------------------ */
/* Signature buildings                                                 */
/* ------------------------------------------------------------------ */

function cafe(b: Builder) {
  const w = 8.4
  const d = 6.4
  const { base, top } = house(b, {
    w, d, h: 4.6, roofH: 3.2, wall: C.plaster, roof: C.burgundyDark, trim: C.wood,
    shop: true, timber: true, chimney: -0.5, doorColor: C.pine, seed: 101, flowerBoxes: true,
  })
  b.at([0, 0, d / 2], 0, () => {
    // striped awnings over the big windows
    for (const sx of [-1, 1]) {
      const cx = sx * 2.75
      for (let i = 0; i < 8; i++) {
        const x = cx - 1.05 + i * 0.3
        b.box([x, base + 2.7, 0.55], [0.3, 0.06, 1.15], i % 2 ? C.cream : C.burgundy, [0.42, 0, 0])
      }
      b.snow([cx, base + 2.78, 0.58], [2.35, 0.08, 1.05], [0.42, 0, 0])
      for (let i = 0; i < 8; i++) b.box([cx - 1.05 + i * 0.3, base + 2.42, 1.06], [0.3, 0.22, 0.03], i % 2 ? C.cream : C.burgundy)
    }
    // hanging sign with a golden cup
    b.box([w / 2 - 0.1, base + 3.5, 0.55], [0.06, 0.06, 1.1], C.iron)
    b.box([w / 2 - 0.1, base + 3.05, 0.85], [0.06, 0.75, 0.75], C.wood)
    b.add('cyl', 'metal', [w / 2 - 0.05, base + 3.05, 0.85], [0.42, 0.08, 0.42], C.gold, [0, 0, Math.PI / 2])
    // terrace
    for (const tx of [-2.6, 2.6]) {
      b.add('cyl', 'std', [tx, 0.55, 2.4], [0.1, 1.1, 0.1], C.iron)
      b.add('cyl', 'std', [tx, 1.12, 2.4], [0.95, 0.06, 0.95], C.woodLight)
      b.add('cyl', 'snow', [tx, 1.18, 2.4], [0.9, 0.06, 0.9], C.snow)
      b.add('cyl', 'glow', [tx, 1.26, 2.4], [0.1, 0.14, 0.1], '#ffc47a')
      for (const cz of [-0.85, 0.85]) {
        b.box([tx, 0.45, 2.4 + cz], [0.45, 0.06, 0.45], C.woodLight)
        b.box([tx, 0.22, 2.4 + cz], [0.38, 0.44, 0.38], C.iron)
        b.box([tx, 0.75, 2.4 + cz * 1.22], [0.45, 0.6, 0.05], C.woodLight)
        b.snow([tx, 0.5, 2.4 + cz], [0.4, 0.04, 0.4])
      }
    }
    b.string([-w / 2, top - 0.1, 0.25], [w / 2, top - 0.1, 0.25], 22, 0.25, WARM_LIGHTS)
  })
}

function postOffice(b: Builder) {
  const w = 9
  const d = 6.8
  const { base, top } = house(b, {
    w, d, h: 5.4, roofH: 3.3, wall: C.burgundy, roof: C.slate, trim: C.cream,
    chimney: 0.55, doorColor: C.pine, seed: 202, wreath: true, gableWindow: false,
  })
  b.at([0, 0, d / 2], 0, () => {
    // classical portico
    for (const sx of [-1, 1]) {
      b.add('cyl', 'std', [sx * 1.05, base + 1.4, 0.75], [0.3, 2.8, 0.3], C.cream)
      b.box([sx * 1.05, base + 0.08, 0.75], [0.45, 0.16, 0.45], C.cream)
      b.box([sx * 1.05, base + 2.86, 0.75], [0.45, 0.14, 0.45], C.cream)
    }
    b.box([0, base + 3.0, 0.55], [2.9, 0.22, 1.2], C.cream)
    b.add('prism', 'std', [0, base + 3.1, 0.55], [3.0, 0.75, 1.2], C.cream)
    gableRoof(b, 3.0, 1.2, base + 3.1, 0.75, C.slate, { overhang: 0.12, thick: 0.1, seed: 9 })
    // golden post horn emblem
    b.add('torus', 'metal', [0, top + 1.1, 0.12], [0.9, 0.9, 0.8], C.gold)
    b.add('cone', 'metal', [0.55, top + 1.1, 0.12], [0.3, 0.6, 0.3], C.gold, [0, 0, -Math.PI / 2])
    // gilded band
    b.add('box', 'metal', [0, top - 0.32, 0.05], [w, 0.12, 0.04], C.gold)
    // pillar post box
    b.at([3.3, 0, 1.6], 0, () => {
      b.add('cyl', 'std', [0, 0.65, 0], [0.62, 1.3, 0.62], '#8c1f24')
      b.add('half', 'std', [0, 1.3, 0], [0.66, 0.4, 0.66], '#8c1f24')
      b.add('cyl', 'std', [0, 1.33, 0], [0.7, 0.06, 0.7], '#8c1f24')
      b.add('box', 'metal', [0, 1.05, 0.31], [0.34, 0.05, 0.04], C.gold)
      b.add('half', 'snow', [0, 1.38, 0], [0.62, 0.22, 0.62], C.snow)
      b.add('cyl', 'std', [0, 0.06, 0], [0.75, 0.12, 0.75], C.iron)
    })
    // wall of wooden mailboxes
    for (let i = 0; i < 6; i++) {
      const x = -3.4 + (i % 3) * 0.55
      const y = base + 1.2 + Math.floor(i / 3) * 0.55
      b.box([x, y, 0.15], [0.45, 0.42, 0.25], C.woodLight)
      b.add('box', 'metal', [x, y + 0.08, 0.28], [0.26, 0.04, 0.02], C.gold)
    }
    b.string([-w / 2, top - 0.05, 0.25], [w / 2, top - 0.05, 0.25], 24, 0.3, WARM_LIGHTS)
  })
  b.anchor('post.flag', [w / 2 + 0.8, 0, d / 2 - 1])
  // flag pole (flag cloth is animated separately)
  b.add('cyl', 'std', [w / 2 + 0.8, 3.5, d / 2 - 1], [0.08, 7, 0.08], C.cream)
  b.add('sphere', 'metal', [w / 2 + 0.8, 7.05, d / 2 - 1], [0.16, 0.16, 0.16], C.gold)
}

function workshop(b: Builder) {
  const w = 10.4
  const d = 8.4
  const { top } = house(b, {
    w, d, h: 5.2, roofH: 4.2, wall: '#d9c29b', roof: C.roofRed, trim: C.woodDark,
    timber: true, shop: true, chimney: 0.5, doorColor: C.burgundy, seed: 303, flowerBoxes: true, gableWindow: false,
  })
  // second chimney with a cheerful plume
  const cx = -w * 0.28
  const roofY = top + 4.2 * (1 - Math.abs(cx) / (w / 2))
  b.box([cx, roofY + 0.5, d * 0.15], [0.6, 1.6, 0.6], '#6a3a30')
  b.snow([cx, roofY + 1.35, d * 0.15], [0.7, 0.12, 0.7])
  b.emitSmoke([cx, roofY + 1.45, d * 0.15])
  b.at([0, 0, d / 2], 0, () => {
    // the great gear on the gable (rotation animated separately)
    b.anchor('workshop.gear', [0, top + 1.55, 0.18])
    b.add('cyl', 'std', [0, top + 1.55, 0.06], [2.4, 0.1, 2.4], C.woodDark, [Math.PI / 2, 0, 0])
    // toy soldiers guarding the door
    for (const sx of [-1, 1]) {
      b.at([sx * 1.45, 0, 0.75], 0, () => {
        b.add('cyl', 'std', [0, 0.45, 0], [0.38, 0.9, 0.38], C.midnight)
        b.add('cyl', 'std', [0, 1.25, 0], [0.46, 0.75, 0.46], '#9a2a2e')
        b.add('box', 'metal', [0, 1.25, 0.22], [0.08, 0.6, 0.04], C.gold)
        b.add('sphere', 'std', [0, 1.85, 0], [0.42, 0.42, 0.42], '#e9c9a8')
        b.add('sphere', 'std', [0.07, 1.9, 0.19], [0.06, 0.06, 0.06], C.iron)
        b.add('sphere', 'std', [-0.07, 1.9, 0.19], [0.06, 0.06, 0.06], C.iron)
        b.add('sphere', 'std', [0, 1.8, 0.21], [0.08, 0.08, 0.08], '#d47a6a')
        b.add('cyl', 'std', [0, 2.38, 0], [0.44, 0.7, 0.44], C.iron)
        b.add('cyl', 'snow', [0, 2.75, 0], [0.42, 0.05, 0.42], C.snow)
        b.add('cyl', 'std', [0, 0.04, 0], [0.6, 0.08, 0.6], C.woodLight)
      })
    }
    // crates & parcels by the workshop
    giftBox(b, [3.6, 0, 1.0], 0.75, C.burgundy, C.gold, 0.3)
    giftBox(b, [4.3, 0, 1.3], 0.55, C.pine, C.gold, -0.2)
    giftBox(b, [3.8, 0.75, 1.05], 0.45, C.cream, C.burgundy, 0.8)
    b.box([-3.8, 0.4, 1.1], [1.1, 0.8, 0.8], C.woodLight)
    b.snow([-3.8, 0.83, 1.1], [1.1, 0.07, 0.8])
    giftBox(b, [-3.8, 0.8, 1.1], 0.5, C.gold, C.burgundy, 0.4)
    b.string([-w / 2, top - 0.1, 0.25], [w / 2, top - 0.1, 0.25], 26, 0.3, FESTIVE_LIGHTS)
  })
  b.anchor('workshop.secret', [-w / 2 - 0.02, 0, -1.6], -Math.PI / 2)
}

function giftShop(b: Builder) {
  const w = 7.4
  const d = 6.4
  const { base, top } = house(b, {
    w, d, h: 4.6, roofH: 3.4, wall: '#2b4c3d', roof: C.roofDark, trim: C.gold,
    shop: true, chimney: 0.4, doorColor: C.burgundy, seed: 404,
  })
  b.at([0, 0, d / 2], 0, () => {
    // a giant ribbon bow across the facade
    b.add('box', 'std', [0, top - 1.2, 0.14], [w, 0.28, 0.05], C.burgundy)
    b.add('box', 'std', [0, (base + 2.75 + top) / 2, 0.14], [0.28, top - base - 2.75, 0.05], C.burgundy)
    b.add('torus', 'std', [-0.42, top - 1.2, 0.18], [0.8, 0.55, 0.6], C.burgundy, [0, 0, 0.4])
    b.add('torus', 'std', [0.42, top - 1.2, 0.18], [0.8, 0.55, 0.6], C.burgundy, [0, 0, -0.4])
    b.add('sphere', 'metal', [0, top - 1.2, 0.2], [0.3, 0.3, 0.2], C.gold)
    // display bench of parcels
    for (const sx of [-1, 1]) {
      b.box([sx * 2.4, 0.4, 0.75], [2.0, 0.08, 0.7], C.woodLight)
      b.box([sx * 2.4, 0.2, 0.75], [1.9, 0.4, 0.06], C.woodDark)
      const r = rng(sx + 50)
      for (let i = 0; i < 4; i++) {
        const s = 0.28 + r() * 0.22
        giftBox(b, [sx * 2.4 - 0.7 + i * 0.47, 0.44, 0.75], s, [C.burgundy, C.gold, C.cream, C.pineLight][i], [C.gold, C.burgundy, C.burgundy, C.gold][i], r())
      }
    }
    b.string([-w / 2, top - 0.05, 0.25], [w / 2, top - 0.05, 0.25], 20, 0.2, FESTIVE_LIGHTS)
  })
}

function cinema(b: Builder) {
  const w = 9.4
  const d = 7.4
  const h = 5.6
  const { base, top } = house(b, {
    w, d, h, roofH: 2.2, wall: '#5a2529', roof: C.slate, trim: C.gold,
    door: false, chimney: false, seed: 505, gableWindow: false, icicles: false,
  })
  b.at([0, 0, d / 2], 0, () => {
    // stepped false-front facade
    b.box([0, (top + 2.4) / 2, 0.25], [w + 0.5, top + 2.4, 0.5], '#62282d')
    b.box([0, top + 2.4 + 0.5, 0.25], [w * 0.55, 1.0, 0.5], '#62282d')
    b.box([0, top + 3.4 + 0.35, 0.25], [w * 0.25, 0.7, 0.5], '#62282d')
    b.snow([0, top + 2.46, 0.25], [w + 0.5, 0.1, 0.56])
    b.snow([0, top + 3.45, 0.25], [w * 0.55, 0.1, 0.56])
    b.snow([0, top + 4.12, 0.25], [w * 0.25, 0.1, 0.56])
    b.add('box', 'metal', [0, top + 2.2, 0.52], [w + 0.5, 0.12, 0.04], C.gold)
    b.add('box', 'metal', [0, base + 0.05, 0.52], [w + 0.5, 0.1, 0.04], C.gold)
    // golden star on top
    b.add('sphere', 'metal', [0, top + 4.5, 0.25], [0.36, 0.36, 0.36], C.gold)
    // marquee canopy
    b.box([0, base + 3.2, 1.3], [w * 0.75, 0.75, 1.8], C.iron)
    b.snow([0, base + 3.62, 1.3], [w * 0.75, 0.1, 1.8])
    b.add('box', 'window', [0, base + 3.2, 2.21], [w * 0.62, 0.42, 0.03], '#f2e2c0')
    // light-bulb frame around the marquee (chasing lights)
    b.string([-w * 0.375, base + 2.85, 2.24], [w * 0.375, base + 2.85, 2.24], 26, 0, ['#ffe2b0'], 1)
    b.string([-w * 0.375, base + 3.56, 2.24], [w * 0.375, base + 3.56, 2.24], 26, 0, ['#ffe2b0'], 1)
    // posters (lit display cases)
    for (const sx of [-1, 1]) {
      b.box([sx * 3.2, base + 1.5, 0.55], [1.3, 1.9, 0.12], C.gold)
      b.add('box', 'window', [sx * 3.2, base + 1.5, 0.62], [1.1, 1.7, 0.03], sx < 0 ? '#c9704a' : '#6d86b8')
      b.at([0, 0, 0.5], 0, () => windowAt(b, sx * 3.2, top + 0.9, { w: 1.0, h: 1.4, trim: C.gold, seed: 77 + sx, arch: true }))
    }
    // glazed doors and ticket window
    b.box([0, base + 1.2, 0.55], [2.6, 2.4, 0.12], C.gold)
    b.add('box', 'window', [-0.62, base + 1.15, 0.62], [1.1, 2.2, 0.03], '#ffcf8a')
    b.add('box', 'window', [0.62, base + 1.15, 0.62], [1.1, 2.2, 0.03], '#ffcf8a')
    b.box([0, base + 1.15, 0.65], [0.08, 2.2, 0.03], C.gold)
    b.box([0, 0.14, 1.0], [3.4, 0.28, 1.0], C.stoneDark)
    // velvet rope posts
    for (const sx of [-1.6, -0.6, 0.6, 1.6]) {
      b.add('cyl', 'metal', [sx, 0.5, 2.0], [0.08, 1.0, 0.08], C.gold)
      b.add('sphere', 'metal', [sx, 1.02, 2.0], [0.14, 0.14, 0.14], C.gold)
    }
    for (const sx of [-1.1, 1.1]) b.add('cyl', 'std', [sx, 0.82, 2.0], [0.07, 0.95, 0.07], C.burgundy, [0, 0, Math.PI / 2 + 0.12])
  })
}

function church(b: Builder) {
  const w = 8.4
  const d = 14
  const h = 7.6
  const roofH = 5.8
  const stone = '#b8b0a6'
  const base = 0.5
  const top = base + h
  b.box([0, base / 2, 0], [w + 0.5, base, d + 0.5], C.stoneDark)
  b.box([0, top - h / 2, 0], [w, h, d], stone)
  b.add('prism', 'std', [0, top, 0], [w, roofH, d - 0.02], stone)
  gableRoof(b, w, d, top, roofH, C.slate, { overhang: 0.45, icicles: true, seed: 66 })
  // buttresses & stained-glass windows along both sides
  for (const sx of [-1, 1]) {
    b.at([sx * (w / 2), 0, 0], sx * Math.PI / 2, () => {
      for (let i = 0; i < 4; i++) {
        const z = -d / 2 + 2 + i * 3.2
        b.box([-z * sx, base + 2.4, 0.3], [0.7, 4.8, 0.6], stone)
        b.box([-z * sx, base + 5.0, 0.15], [0.6, 0.8, 0.3], stone, [0.5, 0, 0])
        if (i < 3) windowAt(b, -(z + 1.6) * sx, base + 4.0, {
          w: 1.1, h: 3.0, trim: '#d8d0c4', seed: 400 + i, arch: true,
          tint: ['#e0a65a', '#c7544e', '#6a8ad0'][i],
        })
      }
    })
  }
  // rose window at the back
  b.at([0, 0, -d / 2], Math.PI, () => {
    b.add('cyl', 'window', [0, top + 1.4, 0.05], [2.2, 0.06, 2.2], '#d68e5a', [Math.PI / 2, 0, 0])
    b.add('torus', 'std', [0, top + 1.4, 0.1], [2.4, 2.4, 1], '#d8d0c4')
    windowAt(b, 0, base + 3.2, { w: 1.2, h: 3.0, trim: '#d8d0c4', seed: 9, arch: true, tint: '#e0a65a' })
  })

  // the clock tower
  const tw = 4
  const th = 15.5
  const tz = d / 2 + 1.4
  b.at([0, 0, tz], 0, () => {
    b.box([0, base + th / 2, 0], [tw, th, tw], stone)
    b.box([0, base + 0.4, 0], [tw + 0.4, 0.8, tw + 0.4], C.stoneDark)
    // string courses
    for (const y of [5.5, 10.2, th - 0.2]) b.box([0, base + y, 0], [tw + 0.25, 0.28, tw + 0.25], '#d8d0c4')
    b.snow([0, base + th - 0.02, 0], [tw + 0.3, 0.14, tw + 0.3])
    // arched door
    b.box([0, base + 1.6, tw / 2 + 0.04], [2.2, 3.3, 0.1], '#d8d0c4')
    b.box([0, base + 1.5, tw / 2 + 0.08], [1.7, 3.0, 0.1], C.woodDark)
    b.add('cyl', 'std', [0, base + 3.0, tw / 2 + 0.08], [1.7, 0.1, 1.7], C.woodDark, [Math.PI / 2, 0, 0])
    b.add('torus', 'metal', [0.35, base + 1.5, tw / 2 + 0.16], [0.22, 0.22, 0.3], C.gold)
    b.add('torus', 'metal', [-0.35, base + 1.5, tw / 2 + 0.16], [0.22, 0.22, 0.3], C.gold)
    b.box([0, 0.15, tw / 2 + 0.7], [2.6, 0.3, 1.2], C.stoneDark)
    b.snow([0.3, 0.32, tw / 2 + 0.75], [1.6, 0.06, 1.0])
    windowAt(b, 0, base + 7.2, { w: 0.9, h: 2.0, trim: '#d8d0c4', seed: 5, arch: true, tint: '#e0a65a' })
    // clock faces and belfry on all four sides
    for (let s = 0; s < 4; s++) {
      const ry = (s * Math.PI) / 2
      b.at([Math.sin(ry) * (tw / 2), 0, Math.cos(ry) * (tw / 2)], ry, () => {
        const cy = base + 11.6
        b.add('cyl', 'window', [0, cy, 0.06], [2.3, 0.08, 2.3], '#f3e3bf', [Math.PI / 2, 0, 0])
        b.add('torus', 'metal', [0, cy, 0.1], [2.5, 2.5, 0.8], C.gold)
        b.anchor(`church.clock${s}`, [0, cy, 0.14])
        // belfry arches
        for (const x of [-0.8, 0.8]) {
          b.box([x, base + 13.8, 0.02], [0.9, 2.0, 0.08], '#0b0d12')
          b.add('cyl', 'std', [x, base + 14.8, 0.02], [0.9, 0.08, 0.9], '#0b0d12', [Math.PI / 2, 0, 0])
        }
        b.box([0, base + 12.75, 0.2], [tw + 0.1, 0.12, 0.4], '#d8d0c4')
        b.snow([0, base + 12.84, 0.24], [tw, 0.07, 0.4])
      })
    }
    b.anchor('church.bell', [0, base + 13.6, 0])
    // spire with corner pinnacles
    b.add('cone4', 'std', [0, base + th + 4.6, 0], [tw - 0.4, 9.2, tw - 0.4], C.slate)
    b.add('cone4', 'snow', [0, base + th + 1.3, 0], [tw - 0.1, 2.4, tw - 0.1], C.snow)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.add('cone4', 'std', [sx * (tw / 2 - 0.15), base + th + 0.9, sz * (tw / 2 - 0.15)], [0.5, 1.8, 0.5], C.slate)
      b.add('sphere', 'metal', [sx * (tw / 2 - 0.15), base + th + 1.85, sz * (tw / 2 - 0.15)], [0.14, 0.14, 0.14], C.gold)
    }
    b.add('sphere', 'metal', [0, base + th + 9.3, 0], [0.36, 0.36, 0.36], C.gold)
    b.add('box', 'metal', [0, base + th + 10.1, 0], [0.1, 1.2, 0.1], C.gold)
    b.add('box', 'metal', [0, base + th + 10.25, 0], [0.62, 0.1, 0.1], C.gold)
  })
  // low churchyard wall with gate piers
  const yard = d / 2 + 6
  for (const sx of [-1, 1]) {
    b.at([sx * 7, 0, yard], 0, () => {
      b.box([-sx * 2.3, 0.45, 0], [4.6, 0.9, 0.55], C.stone)
      b.snow([-sx * 2.3, 0.94, 0], [4.6, 0.1, 0.6])
      b.box([-sx * 4.6, 0.75, 0], [0.75, 1.5, 0.75], C.stone)
      b.add('sphere', 'std', [-sx * 4.6, 1.65, 0], [0.5, 0.4, 0.5], C.stone)
      b.add('half', 'snow', [-sx * 4.6, 1.72, 0], [0.48, 0.25, 0.48], C.snow)
    })
    lampPost(b, [sx * 2.2, 0, yard + 0.8], 0, 3.0)
  }
}

/** One market stall facing local +Z. */
export function marketStall(b: Builder, seed: number) {
  const r = rng(seed)
  const w = 3.0
  const d = 2.0
  const roofs = [C.burgundy, C.pine, C.burgundyDark, '#3a5a48']
  const roof = roofs[seed % roofs.length]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box([sx * (w / 2 - 0.08), 1.25, sz * (d / 2 - 0.08)], [0.14, 2.5, 0.14], C.woodDark)
  }
  b.box([0, 1.25, -d / 2 + 0.05], [w, 2.5, 0.1], C.wood)
  for (const sx of [-1, 1]) b.box([sx * (w / 2 - 0.02), 1.0, 0], [0.06, 2.0, d - 0.1], C.wood)
  b.box([0, 0.52, d / 2 - 0.3], [w - 0.1, 1.04, 0.5], C.woodLight)
  b.box([0, 1.06, d / 2 - 0.25], [w + 0.1, 0.08, 0.7], C.wood)
  // pitched roof with the ridge running sideways
  b.at([0, 0, 0], Math.PI / 2, () => gableRoof(b, d + 0.4, w, 2.5, 0.95, roof, { overhang: 0.35, thick: 0.12, seed, icicles: r() > 0.5 }))
  b.add('prism', 'std', [0, 2.5, 0], [d + 0.4, 0.95, w - 0.02], C.wood, [0, Math.PI / 2, 0])
  // scalloped valance
  for (let i = 0; i < 9; i++) {
    b.add('half', 'std', [-w / 2 + 0.17 + i * 0.333, 2.46, d / 2 + 0.36], [0.33, 0.3, 0.06], i % 2 ? C.cream : roof, [Math.PI, 0, 0])
  }
  // sign board
  b.box([0, 3.72, 0], [1.6, 0.5, 0.08], C.woodDark)
  b.add('box', 'metal', [0, 3.72, 0.05], [1.3, 0.08, 0.02], C.gold)
  b.add('box', 'metal', [0, 3.72, -0.05], [1.3, 0.08, 0.02], C.gold)
  // goods on the counter
  const kind = seed % 4
  for (let i = 0; i < 6; i++) {
    const x = -w / 2 + 0.4 + i * 0.44
    const z = d / 2 - 0.3
    if (kind === 0) b.add('sphere', i % 2 ? 'metal' : 'std', [x, 1.25, z], [0.26, 0.26, 0.26], [C.gold, C.burgundy, '#a8c0d8'][i % 3])
    else if (kind === 1) b.add('cyl', 'std', [x, 1.22, z], [0.2, 0.26, 0.2], [C.cream, C.burgundy][i % 2])
    else if (kind === 2) b.box([x, 1.24, z], [0.3, 0.3, 0.06], '#9a5a32', [0, 0, Math.PI / 4])
    else giftBox(b, [x, 1.1, z], 0.24 + r() * 0.08, [C.burgundy, C.pineLight, C.cream][i % 3], C.gold, r())
  }
  // goods hanging from the back wall
  for (let i = 0; i < 5; i++) {
    b.add('sphere', 'metal', [-1.1 + i * 0.55, 1.6 + r() * 0.5, -d / 2 + 0.25], [0.18, 0.18, 0.18], [C.gold, C.burgundy, '#d8e2ee'][i % 3])
  }
  b.add('box', 'glow', [0, 2.15, 0.2], [0.24, 0.3, 0.24], '#ffc47a')
  b.light([0, 2.0, 0.6], 0.6)
  b.string([-w / 2 - 0.2, 2.42, d / 2 + 0.42], [w / 2 + 0.2, 2.42, d / 2 + 0.42], 12, 0.12, WARM_LIGHTS)
  b.snow([0, 0.03, d / 2 + 1.2], [w, 0.04, 0.6])
}

function market(b: Builder) {
  // stalls along a gentle arc, each facing the tree
  const angles = [112, 124, 136, 148]
  angles.forEach((a, i) => {
    const r = i % 2 ? 22 : 21
    const [x, , z] = polar(a, r)
    b.at([x, 0, z], faceCentre(x, z), () => marketStall(b, i + 1))
  })
  const inner = [118, 142]
  inner.forEach((a, i) => {
    const [x, , z] = polar(a, 16.2)
    b.at([x, 0, z], faceCentre(x, z) + Math.PI, () => marketStall(b, i + 6))
  })
  // standing tables & barrels between the rows
  for (const a of [114, 130, 146]) {
    const [x, , z] = polar(a, 19)
    b.add('cyl', 'std', [x, 0.55, z], [0.7, 1.1, 0.7], C.wood)
    for (let i = 0; i < 3; i++) b.add('torus', 'std', [x, 0.2 + i * 0.35, z], [0.74, 0.74, 0.3], C.iron, [Math.PI / 2, 0, 0])
    b.add('cyl', 'snow', [x, 1.12, z], [0.66, 0.05, 0.66], C.snow)
    b.add('cyl', 'std', [x, 1.16, z], [0.12, 0.14, 0.12], C.burgundy)
  }
  // light strings criss-crossing the market lane
  for (let i = 0; i < angles.length - 1; i++) {
    const a = polar(angles[i] + 6, 21.5)
    const c = polar(angles[i] + 6, 16.2)
    b.string([a[0], 3.6, a[2]], [c[0], 3.6, c[2]], 14, 0.6, FESTIVE_LIGHTS)
  }
}

function lake(b: Builder) {
  const [lx, , lz] = LOCATION_MAP.lake.position
  // wooden skating deck on the village side
  b.at([lx + 3, 0, lz - 9.2], faceCentre(lx, lz) + Math.PI, () => {
    for (let i = 0; i < 10; i++) b.box([-2.5 + i * 0.52, 0.2, 0], [0.48, 0.12, 3.2], i % 3 ? C.woodLight : C.wood)
    for (const sx of [-2.7, 2.7]) for (const sz of [-1.5, 1.5]) b.add('cyl', 'std', [sx, 0.1, sz], [0.18, 0.4, 0.18], C.woodDark)
    b.snow([-1.2, 0.29, -0.9], [2.0, 0.05, 1.0])
    bench(b, [0, 0.25, -1.3], 0)
    // skates resting on the bench
    b.box([0.4, 0.82, -1.25], [0.12, 0.2, 0.36], C.cream)
    b.box([0.56, 0.82, -1.25], [0.12, 0.2, 0.36], C.cream)
    lampPost(b, [-2.9, 0.25, 1.3], 0, 3.0)
    lampPost(b, [2.9, 0.25, 1.3], 0, 3.0)
  })
  // reeds poking through the snow around the shore
  const r = rng(88)
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2
    const rad = 10.3 + r() * 1.4
    const x = lx + Math.cos(a) * rad * 1.15
    const z = lz + Math.sin(a) * rad * 0.88
    if (z < lz - 7 && Math.abs(x - lx - 3) < 5) continue
    const hh = 0.5 + r() * 0.8
    b.box([x, hh / 2, z], [0.04, hh, 0.04], '#6e5a3e', [r() * 0.3 - 0.15, 0, r() * 0.3 - 0.15])
  }
}

function bridge(b: Builder) {
  // arched footbridge over the frozen stream, running along Z
  b.at([4.5, 0, 34.5], 0.08, () => {
    const len = 8
    const n = 18
    const arch = (t: number) => 0.25 + Math.sin(Math.PI * t) * 1.0
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const z = -len / 2 + t * len
      const slope = Math.atan(Math.cos(Math.PI * t) * Math.PI * 1.0 / len)
      b.box([0, arch(t), z], [2.6, 0.12, len / n - 0.03], i % 2 ? C.woodLight : C.wood, [-slope, 0, 0])
      if (i % 3 === 1) b.snow([0.3, arch(t) + 0.08, z], [1.6, 0.05, len / n], [-slope, 0, 0])
    }
    for (const sx of [-1.25, 1.25]) {
      for (let i = 0; i <= 6; i++) {
        const t = i / 6
        const z = -len / 2 + t * len
        b.box([sx, arch(t) + 0.5, z], [0.12, 1.0, 0.12], C.woodDark)
        b.snow([sx, arch(t) + 1.04, z], [0.16, 0.07, 0.16])
      }
      for (let i = 0; i < 6; i++) {
        const t0 = i / 6
        const t1 = (i + 1) / 6
        const y0 = arch(t0) + 0.95
        const y1 = arch(t1) + 0.95
        const zc = -len / 2 + ((t0 + t1) / 2) * len
        const seg = Math.hypot(len / 6, y1 - y0)
        const ang = Math.atan2(y1 - y0, len / 6)
        b.box([sx, (y0 + y1) / 2, zc], [0.1, 0.1, seg], C.woodDark, [-ang, 0, 0])
        b.snow([sx, (y0 + y1) / 2 + 0.07, zc], [0.13, 0.05, seg], [-ang, 0, 0])
      }
      b.string([sx, arch(0) + 1.05, -len / 2], [sx, arch(1) + 1.05, len / 2], 16, -1.0, WARM_LIGHTS)
    }
  })
}

/* ------------------------------------------------------------------ */
/* The whole village                                                   */
/* ------------------------------------------------------------------ */

const FILLER: { deg: number; r: number; o: Partial<HouseOpts> }[] = [
  { deg: 335, r: 30, o: { wall: C.ochre, roof: C.roofRed, shutters: C.pine, w: 6.2, d: 5.6, h: 5.2, roofH: 3.6 } },
  { deg: 25, r: 30, o: { wall: C.cream, roof: C.slate, shutters: C.burgundy, w: 5.6, d: 5.4, h: 4.6, roofH: 3.4, timber: true } },
  { deg: 300, r: 30, o: { chalet: true, wall: C.wood, roof: C.roofDark, w: 7.4, d: 6.2, h: 5.4, roofH: 2.6, flowerBoxes: true } },
  { deg: 60, r: 30, o: { wall: '#2c3e55', roof: C.roofDark, trim: C.cream, w: 6, d: 5.2, h: 5, roofH: 3.8 } },
  { deg: 255, r: 31, o: { wall: C.burgundy, roof: C.slate, trim: C.cream, w: 5.8, d: 5.4, h: 4.4, roofH: 3.4 } },
  { deg: 100, r: 31, o: { chalet: true, wall: C.wood, roof: C.roofRed, w: 7, d: 6, h: 5.4, roofH: 2.4 } },
  { deg: 240, r: 33.5, o: { wall: C.plaster, roof: C.roofRed, timber: true, w: 6.4, d: 5.6, h: 5.4, roofH: 3.8 } },
  { deg: 285, r: 29, o: { wall: '#e8e2d6', roof: C.roofDark, shutters: C.burgundy, w: 5.2, d: 5, h: 4.4, roofH: 3.4 } },
  { deg: 75, r: 30.5, o: { wall: C.ochre, roof: C.slate, shutters: C.midnight, w: 5.4, d: 5, h: 4.6, roofH: 3.2 } },
  { deg: 15, r: 41, o: { wall: C.cream, roof: C.roofRed, timber: true, w: 6.4, d: 5.6, h: 5, roofH: 3.8 } },
  { deg: 345, r: 41, o: { wall: '#3d5a4a', roof: C.roofDark, trim: C.cream, w: 5.6, d: 5.2, h: 4.4, roofH: 3.4 } },
  { deg: 120, r: 31.5, o: { wall: C.plaster, roof: C.burgundyDark, shutters: C.pine, w: 6, d: 5.4, h: 4.8, roofH: 3.6 } },
  { deg: 146, r: 31, o: { wall: '#e8e2d6', roof: C.slate, timber: true, w: 5.4, d: 5, h: 4.4, roofH: 3.6 } },
  { deg: 318, r: 30.5, o: { wall: C.burgundy, roof: C.roofDark, trim: C.cream, w: 5.2, d: 5.2, h: 4.2, roofH: 3.2 } },
  { deg: 42, r: 31.5, o: { chalet: true, wall: C.wood, roof: C.slate, w: 6.8, d: 6, h: 5.2, roofH: 2.4 } },
  { deg: 270, r: 40, o: { wall: C.ochre, roof: C.roofRed, w: 5.6, d: 5, h: 4.6, roofH: 3.4, timber: true } },
  { deg: 90, r: 41, o: { wall: C.cream, roof: C.roofDark, shutters: C.burgundy, w: 5.8, d: 5.2, h: 4.6, roofH: 3.6 } },
  { deg: 250, r: 42, o: { chalet: true, wall: C.wood, roof: C.roofRed, w: 6.8, d: 5.8, h: 5.2, roofH: 2.4 } },
]

let cached: Builder | null = null

export function buildVillage(): Builder {
  if (cached) return cached
  const b = new Builder()

  const place = (id: keyof typeof LOCATION_MAP, fn: (b: Builder) => void) => {
    const l = LOCATION_MAP[id]
    b.at(l.position, locationRotation(l), () => fn(b))
  }
  place('cafe', cafe)
  place('post', postOffice)
  place('workshop', workshop)
  place('giftshop', giftShop)
  place('cinema', cinema)
  place('church', church)
  market(b)
  lake(b)
  bridge(b)

  const r = rng(2024)
  FILLER.forEach((f, i) => {
    const [x, , z] = polar(f.deg, f.r)
    const ry = faceCentre(x, z) + (r() - 0.5) * 0.35
    b.at([x, 0, z], ry, () => {
      house(b, {
        w: 6, d: 5.4, h: 4.6, roofH: 3.4, wall: C.cream, roof: C.roofRed,
        chimney: r() > 0.5 ? 0.45 : -0.45, seed: 900 + i * 13, flowerBoxes: r() > 0.5,
        ...f.o,
      } as HouseOpts)
      if (i % 3 === 0) {
        fence(b, [-4, 0, 4.2], [-1.2, 0, 4.2])
        fence(b, [1.2, 0, 4.2], [4, 0, 4.2])
      }
      if (i % 4 === 1) pineSmall(b, [3.9, 0, 2.6], 2.4 + r())
    })
  })

  // town-square furniture: lamps in a ring with garlands, benches facing the tree
  const ring = 11.2
  const lampAngles = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => a + 22.5)
  lampAngles.forEach((a) => {
    const p = polar(a, ring)
    lampPost(b, p, 0)
  })
  lampAngles.forEach((a, i) => {
    const p = polar(a, ring)
    const q = polar(lampAngles[(i + 1) % lampAngles.length], ring)
    b.string([p[0], 3.55, p[2]], [q[0], 3.55, q[2]], 18, 0.7, FESTIVE_LIGHTS)
  })
  for (const a of [45, 135, 225, 315]) {
    const p = polar(a, 8.6)
    bench(b, p, faceCentre(p[0], p[2]) + Math.PI)
  }
  // lamps along the lanes
  const lanes: V3[] = [
    [2.4, 0, 16], [-0.6, 0, 22], [2.8, 0, 28.5], [-24, 0, 1], [24, 0, 1], [16, 0, -20],
  ]
  lanes.forEach((p) => lampPost(b, p, 0, 3.3))
  // small snowy pines dotted through the village
  const pines: V3[] = [
    [-6.5, 0, -22], [6.8, 0, -21.5], [-23, 0, -9], [24, 0, -2], [-21, 0, 15], [10, 0, 24],
    [-4.5, 0, 26], [27, 0, 20], [-27.5, 0, -1], [19, 0, -28], [-18, 0, -30], [6, 0, 18],
  ]
  pines.forEach((p, i) => pineSmall(b, p, 2.6 + (i % 3) * 0.9))

  cached = b
  return b
}
