import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ExperienceHeader } from '../LocationExperience'
import { audio } from '../../audio/AudioEngine'

const ease = [0.22, 0.7, 0.2, 1] as const

const PARCELS = [
  { box: '#702E32', ribbon: '#D6AD69', w: 1, h: 0.9 },
  { box: '#14291F', ribbon: '#e9dcc4', w: 0.8, h: 1.1 },
  { box: '#e9dcc4', ribbon: '#702E32', w: 1.1, h: 0.7 },
  { box: '#D6AD69', ribbon: '#702E32', w: 0.75, h: 0.8 },
  { box: '#172536', ribbon: '#D6AD69', w: 0.95, h: 1.0 },
  { box: '#2b4c3d', ribbon: '#F4F1E9', w: 1.15, h: 0.85 },
  { box: '#8c3a3e', ribbon: '#F4F1E9', w: 0.85, h: 0.75 },
  { box: '#F4F1E9', ribbon: '#2b4c3d', w: 0.9, h: 1.05 },
]

const SURPRISES = [
  { title: 'A pocketful of first snow', text: 'Keep it somewhere cold. Take it out on a grey day.', glyph: '❄' },
  { title: 'A hand-carved wooden star', text: 'From the toy workshop’s offcuts. It smells of pine.', glyph: '★' },
  { title: 'One afternoon with nothing to do', text: 'Redeemable any day in December. No conditions.', glyph: '☾' },
  { title: 'The last gingerbread heart', text: 'The Hoffmann sisters saved it for you.', glyph: '♥' },
  { title: 'A song you’d forgotten', text: 'It will come back to you, probably at the kitchen sink.', glyph: '♪' },
  { title: 'A candle for the window', text: 'So whoever is out in the snow can find their way.', glyph: '✦' },
  { title: 'Warm socks, slightly too big', text: 'The very best kind.', glyph: '❦' },
  { title: 'A letter from your future self', text: 'It says: you did better than you think.', glyph: '✉' },
]

function Parcel({ p, opened, onClick, index }: { p: (typeof PARCELS)[number]; opened: boolean; onClick: () => void; index: number }) {
  const W = 120 * p.w
  const H = 110 * p.h
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={opened}
      className="cv-focus group relative flex items-end justify-center disabled:cursor-default"
      style={{ height: 170 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: opened ? 0.35 : 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.05, ease }}
      aria-label={opened ? 'Already opened' : 'Open this parcel'}
    >
      <svg viewBox={`0 0 ${W + 40} ${H + 50}`} style={{ width: W + 40 }} className="overflow-visible transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[-2deg] group-disabled:translate-y-0 group-disabled:rotate-0">
        <rect x="20" y="40" width={W} height={H} fill={p.box} />
        <rect x="20" y="40" width={W} height={H} fill="url(#paper)" opacity="0.25" />
        <rect x={20 + W / 2 - 7} y="40" width="14" height={H} fill={p.ribbon} />
        <rect x="14" y="28" width={W + 12} height="18" fill={p.box} />
        <rect x={20 + W / 2 - 7} y="28" width="14" height="18" fill={p.ribbon} />
        {!opened && (
          <g transform={`translate(${20 + W / 2} 28)`}>
            <path d="M0 0 C-24 -22 -34 -2 -10 2Z" fill={p.ribbon} />
            <path d="M0 0 C24 -22 34 -2 10 2Z" fill={p.ribbon} />
            <path d="M-3 2 l-10 18 M3 2 l10 18" stroke={p.ribbon} strokeWidth="5" strokeLinecap="round" />
            <circle r="6" fill={p.ribbon} />
          </g>
        )}
        <rect x="20" y={40 + H - 4} width={W} height="4" fill="#000" opacity="0.25" />
      </svg>
    </motion.button>
  )
}

export default function GiftShop() {
  const [opened, setOpened] = useState<number[]>([])
  const [reveal, setReveal] = useState<number | null>(null)
  const open = (i: number) => {
    audio.paper()
    window.setTimeout(() => [86, 90, 93].forEach((n, k) => window.setTimeout(() => audio.note(n, 0.035, 1.6), k * 120)), 350)
    setOpened((o) => [...o, i])
    setReveal(i)
  }
  const s = reveal !== null ? SURPRISES[reveal] : null
  return (
    <div
      className="cv-scroll absolute inset-0 overflow-y-auto"
      style={{ background: 'radial-gradient(70% 60% at 50% 30%, rgba(255,200,130,0.16) 0%, transparent 70%), linear-gradient(180deg, #1f3a2e 0%, #142a20 60%, #0d1c15 100%)' }}
    >
      <svg width="0" height="0" aria-hidden className="absolute">
        <defs>
          <pattern id="paper" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.2" fill="#fff" />
            <circle cx="9" cy="9" r="1.2" fill="#fff" />
          </pattern>
        </defs>
      </svg>
      <ExperienceHeader kicker="Ribbons, bows & small surprises" title="The Gift Shop" />
      <div className="mx-auto max-w-4xl px-5 pb-16 text-center sm:px-8">
        <p className="mx-auto max-w-xl font-serif text-xl italic text-snow/75">
          Every parcel on these shelves was wrapped for somebody who would need it. Choose one: it’s yours.
        </p>
        {/* two wooden shelves of parcels */}
        {[0, 1].map((row) => (
          <div key={row} className="relative mt-10">
            <div className="flex flex-wrap items-end justify-center gap-x-4 gap-y-6 px-2">
              {PARCELS.slice(row * 4, row * 4 + 4).map((p, k) => {
                const i = row * 4 + k
                return <Parcel key={i} p={p} index={i} opened={opened.includes(i)} onClick={() => open(i)} />
              })}
            </div>
            <div className="mx-auto h-4 w-full max-w-3xl rounded-sm bg-gradient-to-b from-[#7a5a43] to-[#49372C] shadow-[0_12px_24px_-8px_rgba(0,0,0,0.7)]" />
          </div>
        ))}
        <p className="mt-10 text-[11px] uppercase tracking-[0.22em] text-snow/40">
          {opened.length === PARCELS.length ? 'Every parcel opened. Come back next Christmas.' : `${PARCELS.length - opened.length} parcels left on the shelves`}
        </p>
      </div>

      <AnimatePresence>
        {s && (
          <motion.div
            className="absolute inset-0 z-20 grid place-items-center bg-black/55 p-6 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setReveal(null)}
          >
            <motion.div
              role="dialog"
              aria-label={s.title}
              className="cv-sheet relative w-full max-w-sm rounded-3xl px-8 pb-9 pt-12 text-center"
              initial={{ scale: 0.85, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.6, ease }}
              onClick={(e) => e.stopPropagation()}
            >
              <motion.span
                className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gold/10 text-5xl text-gold shadow-[0_0_60px_rgba(214,173,105,0.35)]"
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.25, type: 'spring', stiffness: 160, damping: 12 }}
                aria-hidden
              >
                {s.glyph}
              </motion.span>
              <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.26em] text-gold/90">Inside, wrapped in tissue</p>
              <h3 className="mt-2 font-serif text-3xl leading-tight text-snow">{s.title}</h3>
              <p className="mt-3 font-serif text-lg italic text-snow/70">{s.text}</p>
              <button type="button" onClick={() => setReveal(null)} className="cv-focus mt-7 rounded-full border border-gold/45 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-snow/85 transition hover:border-gold hover:text-gold">
                Thank you
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
