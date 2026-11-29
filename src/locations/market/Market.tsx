import { useState, type ComponentType } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ExperienceHeader } from '../LocationExperience'
import { SnowCanvas } from '../../ui/SnowCanvas'
import { StallArt, type StallKind } from './StallArt'
import { BaubleStall, Candles, Chestnuts, Gingerbread, Mittens, MulledWine } from './stalls'
import { useVillage } from '../../store/useVillage'
import { audio } from '../../audio/AudioEngine'
import { Close } from '../../ui/icons'

const ease = [0.22, 0.7, 0.2, 1] as const

interface Stall {
  kind: StallKind
  name: string
  keeper: string
  roof: string
  Component: ComponentType<{ onHung: () => void }>
}

const STALLS: Stall[] = [
  { kind: 'gingerbread', name: 'Lebkuchen Hearts', keeper: 'Baked at dawn by the Hoffmann sisters', roof: '#702E32', Component: Gingerbread },
  { kind: 'wine', name: 'Glühwein & Punch', keeper: 'Spiced, steaming, ladled with love', roof: '#2b4c3d', Component: MulledWine },
  { kind: 'chestnuts', name: 'Roasted Chestnuts', keeper: 'Old Bruno’s iron pan since 1962', roof: '#4e1f23', Component: Chestnuts },
  { kind: 'baubles', name: 'Blown Glass', keeper: 'Every bauble one breath, one wish', roof: '#3a5a48', Component: BaubleStall },
  { kind: 'mittens', name: 'Woollen Things', keeper: 'Knitted by the fire by Oma Liesl', roof: '#702E32', Component: Mittens },
  { kind: 'candles', name: 'Beeswax Candles', keeper: 'Honey-scented, hand-dipped', roof: '#2b4c3d', Component: Candles },
]

export default function Market() {
  const reduced = useVillage((s) => s.reducedMotion)
  const [open, setOpen] = useState<StallKind | null>(null)
  const [visited, setVisited] = useState<Set<StallKind>>(new Set())
  const stall = STALLS.find((s) => s.kind === open)
  const choose = (k: StallKind) => {
    audio.steps(2)
    setOpen(k)
    setVisited((v) => new Set(v).add(k))
  }
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: 'radial-gradient(90% 60% at 50% 100%, #3a2c2a 0%, #1a2233 45%, #0b1422 80%)' }}
    >
      <SnowCanvas reduced={reduced} count={140} />
      {/* snowy lane */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-[#cfd6e2]/25 via-[#cfd6e2]/8 to-transparent" />
      {/* string lights across the lane */}
      <svg className="pointer-events-none absolute inset-x-0 top-24 h-24 w-full" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>
        {[0, 1].map((row) => (
          <g key={row}>
            <path d={`M0 ${10 + row * 30} Q250 ${60 + row * 30} 500 ${15 + row * 30} T1000 ${10 + row * 30}`} stroke="#1c1d22" strokeWidth="1.5" fill="none" />
            {Array.from({ length: 30 }, (_, i) => {
              const t = i / 29
              const x = t * 1000
              const y = 10 + row * 30 + Math.sin(t * Math.PI * 2) * 22 + (t < 0.5 ? 10 : 0)
              return (
                <circle key={i} cx={x} cy={y} r="3" fill={i % 3 ? '#ffd69a' : '#ff9a7a'}>
                  <animate attributeName="opacity" values="1;0.4;1" dur={`${1.6 + ((i + row) % 5) * 0.35}s`} repeatCount="indefinite" />
                </circle>
              )
            })}
          </g>
        ))}
      </svg>

      <div className="relative z-10 flex h-full flex-col">
        <ExperienceHeader kicker="Mulled wine & roasted chestnuts" title="Christmas Market" />
        <div className="cv-scroll flex flex-1 snap-x snap-mandatory items-center gap-2 overflow-x-auto px-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:mx-auto sm:grid sm:w-full sm:max-w-5xl sm:snap-none sm:grid-cols-3 sm:content-center sm:items-end sm:gap-x-10 sm:gap-y-6 sm:overflow-y-auto sm:px-10">
          {STALLS.map((s, i) => (
            <motion.button
              key={s.kind}
              type="button"
              onClick={() => choose(s.kind)}
              className="cv-focus group relative w-[68vw] max-w-[260px] shrink-0 snap-center text-center sm:w-auto sm:max-w-none"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 + i * 0.08, ease }}
              aria-label={`${s.name}: ${s.keeper}`}
            >
              <div className="relative transition-transform duration-500 group-hover:-translate-y-1.5">
                <StallArt kind={s.kind} roof={s.roof} lit={visited.has(s.kind)} />
                <span className="absolute left-1/2 top-[19.2%] -translate-x-1/2 whitespace-nowrap font-serif text-[10px] italic tracking-wide text-gold sm:text-[11px] lg:text-[13px]">
                  {s.kind === 'wine' ? 'Glühwein' : s.name.split(' ')[0]}
                </span>
              </div>
              <p className="mt-1 font-serif text-[17px] text-snow/90 transition group-hover:text-gold">{s.name}</p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-snow/40">{visited.has(s.kind) ? 'Visited' : 'Step up'}</p>
            </motion.button>
          ))}
        </div>
        <p className="pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-[10px] uppercase tracking-[0.22em] text-snow/50 sm:hidden">Swipe along the lane · tap a stall</p>
      </div>

      <AnimatePresence>
        {stall && (
          <motion.div
            className="absolute inset-0 z-20 grid place-items-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
          >
            <motion.section
              role="dialog"
              aria-label={stall.name}
              className="cv-sheet cv-scroll relative max-h-full w-full max-w-lg overflow-y-auto rounded-3xl px-6 pb-8 pt-7 sm:px-10"
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ duration: 0.5, ease }}
              onClick={(e) => e.stopPropagation()}
            >
              <button type="button" className="cv-icon-btn cv-focus absolute right-3 top-3" aria-label="Back to the lane" onClick={() => setOpen(null)}>
                <Close />
              </button>
              <p className="text-center text-[10px] font-semibold uppercase tracking-[0.26em] text-gold/90">{stall.keeper}</p>
              <h3 className="mb-5 mt-2 text-center font-serif text-[34px] leading-none text-snow">{stall.name}</h3>
              <stall.Component onHung={() => {}} />
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
