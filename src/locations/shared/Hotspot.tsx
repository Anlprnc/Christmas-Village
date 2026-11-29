import { type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { audio } from '../../audio/AudioEngine'
import { useLabel, useLabels } from '../../scene/labels'

const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })

/**
 * An invisible interactive volume inside an interior, with a floating label
 * (always shown, so touch users can find it; it brightens on hover).
 */
export function Hotspot({
  position,
  size,
  label,
  hint,
  onSelect,
  labelOffset = 0.4,
  children,
}: {
  position: [number, number, number]
  size: [number, number, number]
  label: string
  hint?: string
  onSelect: () => void
  labelOffset?: number
  children?: ReactNode
}) {
  const id = `hotspot:${label}`
  useLabel({
    id,
    scope: 'interior',
    position: [position[0], position[1] + size[1] / 2 + labelOffset, position[2]],
    title: label,
    hint,
    always: true,
  })
  const hover = (v: boolean) => useLabels.getState().patch(id, { hover: v })
  return (
    <group position={position}>
      <mesh
        material={hitMat}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          hover(true)
          document.body.style.cursor = 'pointer'
          audio.hover()
        }}
        onPointerOut={() => {
          hover(false)
          document.body.style.cursor = ''
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return
          e.stopPropagation()
          onSelect()
        }}
      >
        <boxGeometry args={size} />
      </mesh>
      {children}
    </group>
  )
}
