import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { labelActions, useLabel, useLabels } from './labels'
import * as THREE from 'three'
import { LOCATIONS, locationRotation, type LocationDef } from '../data/locations'
import { useVillage } from '../store/useVillage'
import { env } from './env'
import { audio } from '../audio/AudioEngine'

const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })

/** Invisible hitbox + floating label for one location. */
function InteractiveBuilding({ loc }: { loc: LocationDef }) {
  const hovered = useVillage((s) => s.hovered === loc.id)
  const focused = useVillage((s) => s.focused)
  const phase = useVillage((s) => s.phase)
  const ry = locationRotation(loc)
  const active = phase === 'explore' && !focused
  useLabel({
    id: `loc:${loc.id}`,
    scope: 'village',
    position: [loc.position[0], loc.labelHeight, loc.position[2]],
    title: loc.name,
    kicker: loc.kicker,
    always: false,
  })
  useEffect(() => {
    useLabels.getState().patch(`loc:${loc.id}`, { hover: hovered && active })
  }, [hovered, active, loc.id])
  // touch devices: the name tag itself is a button
  useEffect(() => {
    const id = `loc:${loc.id}`
    labelActions.set(id, () => {
      if (useVillage.getState().phase !== 'explore' || useVillage.getState().focused) return
      audio.select(loc.id)
      useVillage.getState().focus(loc.id)
    })
    return () => {
      labelActions.delete(id)
    }
  }, [loc.id])

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return
    e.stopPropagation()
    useVillage.getState().setHovered(loc.id)
    document.body.style.cursor = 'pointer'
    audio.hover()
  }
  const onOut = () => {
    if (useVillage.getState().hovered === loc.id) useVillage.getState().setHovered(null)
    document.body.style.cursor = ''
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!active || e.delta > 6) return
    e.stopPropagation()
    document.body.style.cursor = ''
    audio.select(loc.id)
    useVillage.getState().focus(loc.id)
  }

  return (
    <group position={loc.position} rotation={[0, ry, 0]}>
      <mesh
        position={[0, loc.hitbox[1] / 2, 0]}
        material={hitMat}
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
        onDoubleClick={onClick}
      >
        <boxGeometry args={loc.hitbox} />
      </mesh>
    </group>
  )
}

/** A warm light that glides to whichever building is hovered, gently lifting it out of the night. */
function HoverGlow() {
  const light = useRef<THREE.PointLight>(null!)
  const target = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const { hovered } = useVillage.getState()
    const loc = LOCATIONS.find((l) => l.id === hovered)
    const want = loc ? 1 : 0
    env.hover += (want - env.hover) * Math.min(1, dt * 6)
    if (loc) {
      const ry = locationRotation(loc)
      const out = loc.id === 'tree' ? 0 : Math.max(loc.hitbox[2] * 0.5 + 3.5, 5)
      target.set(
        loc.position[0] + Math.sin(ry) * out,
        Math.min(loc.hitbox[1] * 0.6, 7),
        loc.position[2] + Math.cos(ry) * out,
      )
      if (env.hover < 0.05) light.current.position.copy(target)
      light.current.position.lerp(target, Math.min(1, dt * 8))
    }
    light.current.intensity = env.hover * (28 + (1 - env.lamps) * 20)
  })
  return <pointLight ref={light} color="#ffd8a0" distance={18} decay={1.4} intensity={0} />
}

export function InteractiveLocations() {
  return (
    <group>
      {LOCATIONS.map((l) => (
        <InteractiveBuilding key={l.id} loc={l} />
      ))}
      <HoverGlow />
    </group>
  )
}
