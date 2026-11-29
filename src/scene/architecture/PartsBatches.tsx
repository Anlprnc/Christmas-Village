import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getGeometries, getMaterials, type Geom, type Mat, type Part } from './kit'

interface Batch {
  key: string
  g: Geom
  m: Mat
  parts: Part[]
}

function BatchMesh({ batch, shadows, onMesh }: { batch: Batch; shadows: boolean; onMesh?: (key: string, mesh: THREE.InstancedMesh, parts: Part[]) => void }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const mesh = ref.current
    batch.parts.forEach((p, i) => {
      mesh.setMatrixAt(i, p.matrix)
      mesh.setColorAt(i, p.color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
    onMesh?.(batch.key, mesh, batch.parts)
  }, [batch, onMesh])
  const lit = batch.m !== 'window' && batch.m !== 'glow'
  return (
    <instancedMesh
      ref={ref}
      args={[getGeometries()[batch.g], getMaterials()[batch.m], batch.parts.length]}
      castShadow={shadows && lit}
      receiveShadow={shadows && lit}
      frustumCulled={false}
      raycast={() => null}
    />
  )
}

/**
 * Renders a list of builder parts as one InstancedMesh per
 * (geometry × material) pair. Used for the village and for interiors.
 */
export function PartsBatches({
  parts,
  shadows = false,
  onMesh,
}: {
  parts: Part[]
  shadows?: boolean
  onMesh?: (key: string, mesh: THREE.InstancedMesh, parts: Part[]) => void
}) {
  const batches = useMemo(() => {
    const map = new Map<string, Batch>()
    for (const p of parts) {
      const key = `${p.g}:${p.m}`
      let batch = map.get(key)
      if (!batch) map.set(key, (batch = { key, g: p.g, m: p.m, parts: [] }))
      batch.parts.push(p)
    }
    return [...map.values()]
  }, [parts])
  return (
    <>
      {batches.map((b) => (
        <BatchMesh key={b.key} batch={b} shadows={shadows} onMesh={onMesh} />
      ))}
    </>
  )
}
