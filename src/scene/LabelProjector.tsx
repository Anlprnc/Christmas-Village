import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { labelElements, useLabels, type LabelScope } from './labels'

const v = new THREE.Vector3()

/** Lives inside a <Canvas>: positions the labels of its scope over the canvas. */
export function LabelProjector({ scope }: { scope: LabelScope }) {
  useFrame(({ camera, size }) => {
    const labels = useLabels.getState().labels
    for (const id in labels) {
      const l = labels[id]
      if (l.scope !== scope) continue
      const el = labelElements.get(id)
      if (!el) continue
      v.set(...l.position).project(camera)
      const behind = v.z > 1 || Math.abs(v.x) > 1.3 || Math.abs(v.y) > 1.3
      el.style.visibility = behind ? 'hidden' : 'visible'
      if (!behind) {
        const x = (v.x * 0.5 + 0.5) * size.width
        const y = (-v.y * 0.5 + 0.5) * size.height
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`
      }
    }
  })
  return null
}

