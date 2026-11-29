import { useState, type ReactNode } from 'react'
import { Html } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { audio } from '../../audio/AudioEngine'

const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })

/**
 * An invisible interactive volume inside an interior, with a floating label on hover.
 * The label also shows permanently (dimmed) when `always` is set, so touch users can find it.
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
  const [hover, setHover] = useState(false)
  return (
    <group position={position}>
      <mesh
        material={hitMat}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          setHover(true)
          document.body.style.cursor = 'pointer'
          audio.hover()
        }}
        onPointerOut={() => {
          setHover(false)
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
      <Html position={[0, size[1] / 2 + labelOffset, 0]} center zIndexRange={[40, 31]} style={{ pointerEvents: 'none' }}>
        <div className={`cv-hotspot ${hover ? 'is-hover' : ''}`}>
          <span className="cv-hotspot-dot" />
          <span className="cv-hotspot-text">
            {label}
            {hint && <em>{hint}</em>}
          </span>
        </div>
      </Html>
    </group>
  )
}
