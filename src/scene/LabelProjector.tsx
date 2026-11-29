import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { labelElements, useLabels, type LabelScope } from './labels'

const v = new THREE.Vector3()

interface Tag {
  el: HTMLElement
  x: number
  y: number
  w: number
  h: number
}
const tags: Tag[] = []

/** Lives inside a <Canvas>: positions the labels of its scope over the canvas. */
export function LabelProjector({ scope }: { scope: LabelScope }) {
  useFrame(({ camera, size }) => {
    const labels = useLabels.getState().labels
    tags.length = 0
    for (const id in labels) {
      const l = labels[id]
      if (l.scope !== scope) continue
      const el = labelElements.get(id)
      if (!el) continue
      v.set(...l.position).project(camera)
      const behind = v.z > 1 || Math.abs(v.x) > 1.3 || Math.abs(v.y) > 1.3
      el.style.visibility = behind ? 'hidden' : 'visible'
      if (behind) continue
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      // touch name tags are placed together below, so they can avoid each other
      if (el.dataset.clamp) tags.push({ el, x, y, w: el.offsetWidth, h: el.offsetHeight })
      else el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
    if (!tags.length) return

    // touch name tags must stay fully on screen, clear of the top bar, and not cover each other
    tags.sort((a, b) => a.y - b.y)
    const placed: Tag[] = []
    for (const t of tags) {
      const hw = t.w / 2 + 8
      t.x = Math.min(size.width - hw, Math.max(hw, t.x))
      t.y = Math.min(size.height - 150, Math.max(t.h + 84, t.y))
      for (let guard = 0; guard < 8; guard++) {
        const hit = placed.find((p) => Math.abs(p.x - t.x) < (p.w + t.w) / 2 + 6 && Math.abs(p.y - t.y) < (p.h + t.h) / 2 + 4)
        if (!hit) break
        t.y = hit.y + (hit.h + t.h) / 2 + 4
      }
      placed.push(t)
      t.el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0) translate(-50%, -100%)`
    }
  })
  return null
}
