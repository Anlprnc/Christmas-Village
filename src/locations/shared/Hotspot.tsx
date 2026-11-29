import { useEffect, useRef, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { audio } from '../../audio/AudioEngine'
import { labelActions, useLabel, useLabels } from '../../scene/labels'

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
  quiet = false,
  children,
}: {
  position: [number, number, number]
  size: [number, number, number]
  label: string
  hint?: string
  onSelect: () => void
  labelOffset?: number
  /** label only while hovered (for things that would clutter the room, like chairs) */
  quiet?: boolean
  children?: ReactNode
}) {
  const id = `hotspot:${label}`
  useLabel({
    id,
    scope: 'interior',
    position: [position[0], position[1] + size[1] / 2 + labelOffset, position[2]],
    title: label,
    hint,
    always: !quiet,
  })
  const hover = (v: boolean) => useLabels.getState().patch(id, { hover: v })
  // keep the latest handler reachable from the DOM label / touch bar
  const select = useRef(onSelect)
  select.current = onSelect
  useEffect(() => {
    labelActions.set(id, () => select.current())
    return () => {
      labelActions.delete(id)
    }
  }, [id])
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
