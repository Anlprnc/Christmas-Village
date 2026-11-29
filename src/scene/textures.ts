import * as THREE from 'three'
import { rng } from '../utils/random'

const cache = new Map<string, THREE.Texture>()

function canvasTexture(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, opts?: { repeat?: number; color?: boolean }) {
  const hit = cache.get(key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  draw(ctx, size)
  const tex = new THREE.CanvasTexture(canvas)
  if (opts?.color) tex.colorSpace = THREE.SRGBColorSpace
  if (opts?.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(opts.repeat, opts.repeat)
  }
  tex.anisotropy = 4
  cache.set(key, tex)
  return tex
}

/** Soft radial falloff used for light pools, halos and smoke puffs. */
export function radialTexture() {
  return canvasTexture('radial', 128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.12)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
  })
}

/** Gentle undulating snow: large soft drifts + fine grain. Used as a bump/roughness map. */
export function snowBumpTexture() {
  return canvasTexture(
    'snowBump',
    512,
    (ctx, s) => {
      const r = rng(7)
      ctx.fillStyle = '#808080'
      ctx.fillRect(0, 0, s, s)
      for (let i = 0; i < 260; i++) {
        const x = r() * s
        const y = r() * s
        const rad = 20 + r() * 90
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
        const v = r() > 0.5 ? 255 : 0
        g.addColorStop(0, `rgba(${v},${v},${v},0.08)`)
        g.addColorStop(1, `rgba(${v},${v},${v},0)`)
        ctx.fillStyle = g
        for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
          ctx.save()
          ctx.translate(ox, oy)
          ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
          ctx.restore()
        }
      }
      const img = ctx.getImageData(0, 0, s, s)
      for (let i = 0; i < img.data.length; i += 4) {
        const n = (r() - 0.5) * 26
        img.data[i] += n
        img.data[i + 1] += n
        img.data[i + 2] += n
      }
      ctx.putImageData(img, 0, 0)
    },
    { repeat: 18 },
  )
}

/** Cobblestones dusted with snow, for the town square. */
export function cobbleTexture() {
  return canvasTexture(
    'cobble',
    1024,
    (ctx, s) => {
      const r = rng(21)
      ctx.fillStyle = '#5a5560'
      ctx.fillRect(0, 0, s, s)
      const rows = 26
      const h = s / rows
      for (let row = 0; row < rows; row++) {
        let x = row % 2 ? -h * 0.5 : 0
        while (x < s) {
          const w = h * (0.9 + r() * 0.6)
          const shade = 70 + r() * 40
          ctx.fillStyle = `rgb(${shade + 8},${shade + 2},${shade})`
          ctx.beginPath()
          ctx.roundRect(x + 2, row * h + 2, w - 4, h - 4, h * 0.3)
          ctx.fill()
          x += w
        }
      }
      // snow dusting: soft white blobs, heavier towards the edges of the texture tiles
      for (let i = 0; i < 1600; i++) {
        const x = r() * s
        const y = r() * s
        const rad = 4 + r() * 26
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
        const a = 0.25 + r() * 0.5
        g.addColorStop(0, `rgba(240,242,248,${a})`)
        g.addColorStop(1, 'rgba(240,242,248,0)')
        ctx.fillStyle = g
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2)
      }
    },
    { repeat: 3, color: true },
  )
}

/** Alpha mask for trodden paths: a soft-edged strip. */
export function pathTexture() {
  return canvasTexture('path', 256, (ctx, s) => {
    const r = rng(5)
    const g = ctx.createLinearGradient(0, 0, s, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.25, 'rgba(255,255,255,0.75)')
    g.addColorStop(0.75, 'rgba(255,255,255,0.75)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(0,0,0,${r() * 0.35})`
      ctx.beginPath()
      ctx.arc(r() * s, r() * s, 2 + r() * 10, 0, Math.PI * 2)
      ctx.fill()
    }
  })
}
