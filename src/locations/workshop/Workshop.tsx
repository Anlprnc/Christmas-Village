import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { InteriorCanvas } from '../shared/InteriorCanvas'
import { ExperienceHeader } from '../LocationExperience'
import { Hotspot } from '../shared/Hotspot'
import { WindowView } from '../shared/WindowView'
import { CandleFlame } from '../shared/Fire'
import { room } from '../shared/room'
import { Builder, C } from '../../scene/architecture/kit'
import { PartsBatches } from '../../scene/architecture/PartsBatches'
import { giftBox, FESTIVE_LIGHTS, WARM_LIGHTS } from '../../scene/architecture/parts'
import { FairyLights } from '../../scene/FairyLights'
import { rng } from '../../utils/random'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useVillage } from '../../store/useVillage'
import { audio } from '../../audio/AudioEngine'
import { JackInTheBox, MusicBox, RockingHorse, SpinningTop, ToyTrain, WrappingMachine, type ToyHandle } from './Toys'

const W = 12
const D = 9
const H = 4.6

type ToyId = 'machine' | 'train' | 'top' | 'jack' | 'musicbox' | 'horse'

const TOYS: Record<ToyId, { label: string; hint: string; line: string }> = {
  machine: { label: 'The Wrapping Machine', hint: 'Pull the lever', line: 'Whirr, clunk, ribbon! Nobody remembers who built it, only that it never wraps the same bow twice.' },
  train: { label: 'Toy train', hint: 'Blow the whistle', line: 'All aboard the Midnight Express: one log wagon, one parcel van, no timetable.' },
  top: { label: 'Spinning top', hint: 'Give it a spin', line: 'Painted by hand in 1923. It still hums the same note when it spins.' },
  jack: { label: 'Jack-in-the-box', hint: 'Turn the crank', line: 'Boing! He’s been waiting all year to do that.' },
  musicbox: { label: 'Music box', hint: 'Lift the lid', line: 'A tune the toymaker hums when she thinks nobody is listening.' },
  horse: { label: 'Rocking horse', hint: 'Give a push', line: 'His name is Clementine. He prefers carrots and gentle rocking.' },
}

function buildWorkshop() {
  const b = new Builder()
  const r = rng(31)
  const candles: [number, number, number][] = []
  room(b, { w: W, d: D, h: H, wall: '#c9b08a', wainscot: '#3e2a1f', windowsLeft: [-1.8, 1.6], floorA: '#8a6a4e', floorB: '#6e5038', seed: 9 })

  // workbench
  b.at([2.4, 0, 0.8], 0, () => {
    b.box([0, 0.92, 0], [2.6, 0.08, 1.15], '#8a6a4e')
    for (const [x, z] of [[-1.2, -0.48], [1.2, -0.48], [-1.2, 0.48], [1.2, 0.48]]) b.box([x, 0.45, z], [0.1, 0.9, 0.1], C.woodDark)
    b.box([0, 0.25, 0], [2.4, 0.06, 1.0], C.woodDark)
    // tools & shavings
    b.box([-0.9, 0.98, 0.35], [0.45, 0.04, 0.08], C.woodLight, [0, 0.4, 0])
    b.add('cyl', 'std', [-0.6, 0.98, -0.35], [0.05, 0.3, 0.05], C.woodDark, [0, 0, Math.PI / 2])
    b.box([-0.42, 0.98, -0.35], [0.1, 0.08, 0.06], '#555')
    for (let i = 0; i < 14; i++) b.add('torus', 'std', [-0.3 + r() * 1.6, 0.965, -0.45 + r() * 0.9], [0.06, 0.06, 0.06], '#d8b98c', [Math.PI / 2, 0, r() * 3])
    // half-finished wooden toys on the bench
    b.box([0.95, 1.01, -0.4], [0.3, 0.12, 0.14], C.woodLight)
    b.add('cyl', 'std', [0.85, 0.98, -0.32], [0.08, 0.03, 0.08], C.woodDark, [Math.PI / 2, 0, 0])
    b.add('cyl', 'std', [1.05, 0.98, -0.32], [0.08, 0.03, 0.08], C.woodDark, [Math.PI / 2, 0, 0])
    b.add('cyl', 'std', [1.0, 0.98, -0.1], [0.06, 0.06, 0.06], '#efe6d2')
    candles.push([3.4, 1.07, 0.6])
  })
  // toy shelves on the right wall
  const sx = W / 2 - 0.25
  for (const y of [1.4, 2.0, 2.6, 3.2]) {
    b.box([sx, y, -1.2], [0.45, 0.05, 5.4], C.woodDark)
    for (let z = -3.7; z < 1.4; z += 0.38) {
      const kind = Math.floor(r() * 6)
      const col = [C.burgundy, C.pine, C.gold, C.cream, '#2b3e5c'][Math.floor(r() * 5)]
      if (kind === 0) b.box([sx, y + 0.12, z], [0.2, 0.2, 0.2], col, [0, r(), 0])
      else if (kind === 1) {
        // soldier
        b.add('cyl', 'std', [sx, y + 0.1, z], [0.1, 0.16, 0.1], C.midnight)
        b.add('cyl', 'std', [sx, y + 0.24, z], [0.12, 0.14, 0.12], '#8c2a30')
        b.add('sphere', 'std', [sx, y + 0.35, z], [0.1, 0.1, 0.1], '#e9c9a8')
        b.add('cyl', 'std', [sx, y + 0.45, z], [0.1, 0.14, 0.1], C.iron)
      } else if (kind === 2) {
        // drum
        b.add('cyl', 'std', [sx, y + 0.1, z], [0.24, 0.18, 0.24], col)
        b.add('torus', 'metal', [sx, y + 0.18, z], [0.25, 0.25, 0.25], C.gold, [Math.PI / 2, 0, 0])
      } else if (kind === 3) {
        // little bear
        b.add('sphere', 'std', [sx, y + 0.12, z], [0.2, 0.2, 0.18], '#8a5a3a')
        b.add('sphere', 'std', [sx, y + 0.28, z], [0.15, 0.15, 0.14], '#8a5a3a')
        b.add('sphere', 'std', [sx, y + 0.35, z - 0.06], [0.06, 0.06, 0.06], '#8a5a3a')
        b.add('sphere', 'std', [sx, y + 0.35, z + 0.06], [0.06, 0.06, 0.06], '#8a5a3a')
        b.add('box', 'std', [sx - 0.02, y + 0.2, z], [0.18, 0.04, 0.2], C.burgundy)
      } else if (kind === 4) b.add('sphere', 'metal', [sx, y + 0.1, z], [0.18, 0.18, 0.18], col)
      else giftBox(b, [sx, y + 0.025, z], 0.18, col, C.gold, r())
    }
  }
  // gift piles waiting for delivery
  for (let i = 0; i < 12; i++) {
    const x = -4.6 + (i % 4) * 0.55 + r() * 0.1
    const z = -2.8 + Math.floor(i / 4) * 0.5
    giftBox(b, [x, 0, z], 0.38 + r() * 0.2, [C.burgundy, C.pine, C.cream, C.gold, '#2b3e5c'][i % 5], [C.gold, C.burgundy][i % 2], r())
  }
  giftBox(b, [-4.4, 0.55, -2.6], 0.32, C.gold, C.burgundy, 0.4)
  // the toymaker's sled (half-painted)
  b.at([4.0, 0, -3.3], -0.3, () => {
    for (const s of [-1, 1]) b.box([s * 0.4, 0.06, 0], [0.06, 0.06, 1.8], '#b8913f')
    for (const s of [-1, 1]) b.add('torus', 'metal', [s * 0.4, 0.22, 0.9], [0.32, 0.32, 0.4], '#b8913f', [0, Math.PI / 2, 0])
    b.box([0, 0.35, 0], [0.9, 0.1, 1.5], C.burgundy)
    b.box([0, 0.62, -0.7], [0.9, 0.55, 0.08], C.burgundy)
    for (const s of [-1, 1]) b.box([s * 0.46, 0.5, 0], [0.06, 0.25, 1.5], C.burgundy)
  })
  // hanging lamps and garlands
  const lamps: [number, number, number][] = [[-2.4, 2.9, 1.0], [2.4, 2.9, 0.8], [0, 3.1, -2.2]]
  for (const [x, y, z] of lamps) {
    b.add('cyl', 'std', [x, (H + y + 0.2) / 2, z], [0.015, H - y - 0.2, 0.015], C.iron)
    b.add('cone', 'metal', [x, y + 0.2, z], [0.6, 0.35, 0.6], '#7a6a52')
  }
  b.string([-W / 2 + 0.2, H - 0.35, -D / 2 + 0.9], [W / 2 - 0.2, H - 0.35, -D / 2 + 0.9], 34, 0.4, FESTIVE_LIGHTS)
  b.string([-W / 2 + 0.2, H - 0.35, 1.5], [W / 2 - 0.2, H - 0.35, 1.5], 34, 0.4, WARM_LIGHTS)
  // blueprints pinned to the back wall
  for (const [x, rot] of [[-4.4, 0.05], [4.3, -0.06]] as [number, number][]) {
    b.box([x, 2.4, -D / 2 + 0.03], [1.1, 0.8, 0.02], '#2f4a6e', [0, 0, rot])
    for (let i = 0; i < 4; i++) b.box([x - 0.2 + i * 0.12, 2.45 - i * 0.08, -D / 2 + 0.045], [0.5, 0.015, 0.01], '#cfe0f2', [0, 0, rot + 0.3 * i])
    b.add('sphere', 'metal', [x, 2.78, -D / 2 + 0.05], [0.05, 0.05, 0.05], C.burgundy)
  }
  return { b, lamps, candles }
}

/** A tiny door low in the back wall, half-hidden behind the parcels. No label: you have to notice it. */
function SecretDoor() {
  const leaf = useRef<THREE.Group>(null!)
  const glow = useRef<THREE.PointLight>(null!)
  const open = useRef(0)
  const want = useRef(0)
  useFrame((_, dt) => {
    open.current += (want.current - open.current) * Math.min(1, dt * 2.5)
    leaf.current.rotation.y = -open.current * 1.9
    glow.current.intensity = open.current * 4
  })
  const hitMat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), [])
  return (
    <group position={[-W / 2 + 0.75, 0, -D / 2 + 0.02]}>
      {/* frame */}
      <mesh position={[0, 0.42, 0.01]}>
        <boxGeometry args={[0.66, 0.84, 0.04]} />
        <meshStandardMaterial color="#2f231c" />
      </mesh>
      {/* the room beyond: warm light and the tiniest workbench */}
      <mesh position={[0, 0.4, 0.015]}>
        <planeGeometry args={[0.52, 0.74]} />
        <meshBasicMaterial color={[2.2, 1.5, 0.7]} toneMapped={false} />
      </mesh>
      <mesh position={[0.08, 0.12, 0.03]}>
        <boxGeometry args={[0.2, 0.08, 0.02]} />
        <meshStandardMaterial color="#49372C" />
      </mesh>
      <pointLight ref={glow} position={[0, 0.4, 0.4]} color="#ffc47a" distance={2.5} decay={1.5} intensity={0} />
      {/* the door leaf, hinged on its left edge */}
      <group ref={leaf} position={[-0.26, 0, 0.04]}>
        <mesh position={[0.26, 0.38, 0]}>
          <boxGeometry args={[0.52, 0.76, 0.04]} />
          <meshStandardMaterial color="#702E32" roughness={0.7} />
        </mesh>
        <mesh position={[0.26, 0.76, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.04, 20, 1, false, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#702E32" roughness={0.7} />
        </mesh>
        <mesh position={[0.44, 0.38, 0.03]}>
          <sphereGeometry args={[0.025, 8, 6]} />
          <meshStandardMaterial color="#D6AD69" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>
      <mesh
        position={[0, 0.45, 0.25]}
        material={hitMat}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => (document.body.style.cursor = '')}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return
          e.stopPropagation()
          want.current = want.current ? 0 : 1
          if (want.current) {
            ;[93, 98, 101].forEach((n, i) => window.setTimeout(() => audio.note(n, 0.025, 1), i * 80))
            useVillage.getState().findSecret('door')
          } else audio.windup(2)
        }}
      >
        <boxGeometry args={[0.8, 1.0, 0.5]} />
      </mesh>
    </group>
  )
}

function WorkshopScene({ refs, onPoke }: { refs: Record<ToyId, RefObject<ToyHandle | null>>; onPoke: (id: ToyId) => void }) {
  const built = useMemo(buildWorkshop, [])
  const hot = (id: ToyId, position: [number, number, number], size: [number, number, number], offset = 0.25) => (
    <Hotspot key={id} position={position} size={size} label={TOYS[id].label} hint={TOYS[id].hint} labelOffset={offset} onSelect={() => onPoke(id)} />
  )
  return (
    <>
      <hemisphereLight args={['#ffdcb0', '#2a1a12', 0.6]} />
      <ambientLight intensity={0.1} color="#ffcf9a" />
      <PartsBatches parts={built.b.parts} />
      <FairyLights bulbs={built.b.fairy} size={0.07} boost={() => 1.3} />
      {built.lamps.map((p, i) => (
        <group key={i} position={p}>
          <mesh>
            <sphereGeometry args={[0.08, 12, 8]} />
            <meshBasicMaterial color={[3, 2.2, 1.2]} toneMapped={false} />
          </mesh>
          <pointLight color="#ffc98a" intensity={6} distance={7} decay={1.5} />
        </group>
      ))}
      {built.candles.map((p, i) => (
        <group key={i}>
          <mesh position={[p[0], p[1] - 0.07, p[2]]}>
            <cylinderGeometry args={[0.04, 0.04, 0.14, 12]} />
            <meshStandardMaterial color="#efe6d2" />
          </mesh>
          <CandleFlame position={p} />
        </group>
      ))}
      <WindowView x={-W / 2} depth={D} />

      <SecretDoor />
      <WrappingMachine ref={refs.machine} position={[0, 0, -D / 2 + 0.9]} />
      <ToyTrain ref={refs.train} position={[-2.4, 0.0, 1.2]} />
      <SpinningTop ref={refs.top} position={[1.7, 0.96, 0.95]} />
      <JackInTheBox ref={refs.jack} position={[2.45, 0.96, 0.7]} />
      <MusicBox ref={refs.musicbox} position={[3.25, 0.96, 0.95]} />
      <RockingHorse ref={refs.horse} position={[4.1, 0, 2.7]} rotation={-2.4} />

      {hot('machine', [2.9, 1.5, -D / 2 + 1.2], [0.6, 1.0, 0.8], 0.2)}
      {hot('train', [-2.4, 0.3, 1.2], [3, 0.6, 3], 0.1)}
      {hot('top', [1.7, 1.15, 0.95], [0.4, 0.4, 0.4])}
      {hot('jack', [2.45, 1.2, 0.7], [0.4, 0.5, 0.4], 0.35)}
      {hot('musicbox', [3.25, 1.1, 0.95], [0.5, 0.3, 0.4])}
      {hot('horse', [4.1, 0.6, 2.7], [1.3, 1.2, 0.7], 0.1)}
    </>
  )
}

export default function Workshop() {
  const refs = {
    machine: useRef<ToyHandle>(null),
    train: useRef<ToyHandle>(null),
    top: useRef<ToyHandle>(null),
    jack: useRef<ToyHandle>(null),
    musicbox: useRef<ToyHandle>(null),
    horse: useRef<ToyHandle>(null),
  }
  const [woken, setWoken] = useState<Set<ToyId>>(new Set())
  const [line, setLine] = useState<string | null>(null)
  useEffect(() => {
    if (!line) return
    const t = window.setTimeout(() => setLine(null), 5200)
    return () => window.clearTimeout(t)
  }, [line])
  const poke = (id: ToyId) => {
    refs[id].current?.poke()
    setWoken((w) => new Set(w).add(id))
    setLine(TOYS[id].line)
  }
  const total = Object.keys(TOYS).length
  const all = woken.size === total

  return (
    <div className="absolute inset-0">
      <InteriorCanvas view={{ position: [0.2, 2.35, 4.25], target: [0.4, 1.0, -0.8], maxDistance: 5.2, azimuth: 1.2, fov: 56 }} background="#120c09">
        <WorkshopScene refs={refs} onPoke={poke} />
      </InteriorCanvas>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_55%,rgba(10,6,4,0.55)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 [&>*]:pointer-events-auto">
        <ExperienceHeader kicker="Gears, glue & wonder" title="Toy Workshop" />
      </div>

      {/* a little ledger of toys you've woken up */}
      <div className="cv-ui cv-glass absolute bottom-5 left-5 z-10 rounded-2xl px-4 py-3 max-sm:bottom-auto max-sm:left-auto max-sm:right-4 max-sm:top-28">
        <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-snow/50">Toys woken</p>
        <div className="mt-1.5 flex items-center gap-1.5">
          {(Object.keys(TOYS) as ToyId[]).map((id) => (
            <span key={id} title={TOYS[id].label} className={`h-2 w-2 rounded-full transition-colors duration-500 ${woken.has(id) ? 'bg-gold shadow-[0_0_8px_rgba(214,173,105,0.9)]' : 'bg-snow/15'}`} />
          ))}
          <span className="ml-2 font-serif text-lg leading-none text-snow">
            {woken.size}/{total}
          </span>
        </div>
      </div>

      <AnimatePresence>
        {(line || all) && (
          <motion.p
            key={line ?? 'all'}
            className="cv-ui pointer-events-none absolute inset-x-0 bottom-6 z-10 mx-auto w-fit max-w-[min(560px,90%)] rounded-2xl bg-black/45 px-5 py-3 text-center font-serif text-lg italic leading-snug text-snow/90 backdrop-blur max-sm:bottom-24"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.45 }}
          >
            {line ?? 'Every toy in the workshop is awake. The toymaker says thank you. She’d been meaning to test them all.'}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

