import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ExperienceHeader } from '../LocationExperience'
import { FILMS, MOODS, type Film, type Mood } from './films'
import { Poster } from './Poster'
import { audio } from '../../audio/AudioEngine'

const ease = [0.22, 0.7, 0.2, 1] as const
const TIMES = ['4:30', '6:15', '8:00', '9:45']

function Ticket({ film, onDone }: { film: Film; onDone: () => void }) {
  const seat = useMemo(() => `${'ABCDEFG'[Math.floor(Math.random() * 7)]}${1 + Math.floor(Math.random() * 14)}`, [])
  return (
    <motion.div
      className="absolute inset-0 z-30 grid place-items-center bg-black/55 p-6 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onDone}
    >
      <motion.div
        role="dialog"
        aria-label="Your ticket"
        className="relative flex w-full max-w-md overflow-hidden rounded-lg text-[#3a2a20] shadow-2xl"
        style={{ background: 'linear-gradient(135deg, #f4ead2, #e6d6b0)' }}
        initial={{ y: 60, rotate: 6, opacity: 0 }}
        animate={{ y: 0, rotate: -2, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
        transition={{ duration: 0.7, ease }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-1 p-6">
          <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#702E32]">Lumière Cinema · Admit one</p>
          <p className="mt-3 font-serif text-3xl leading-tight">{film.title}</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.2em] opacity-60">
            {film.year} · {film.runtime}
          </p>
          <div className="mt-5 flex gap-6 text-[11px] uppercase tracking-[0.18em]">
            <span>
              <em className="block not-italic opacity-50">Tonight</em>
              {TIMES[2]}
            </span>
            <span>
              <em className="block not-italic opacity-50">Seat</em>
              {seat}
            </span>
            <span>
              <em className="block not-italic opacity-50">Price</em>
              One smile
            </span>
          </div>
        </div>
        <div className="relative w-24 border-l-2 border-dashed border-[#3a2a20]/30 p-4 text-center">
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#140b0c]" />
          <span className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full bg-[#140b0c]" />
          <p className="mt-2 [writing-mode:vertical-rl] font-serif text-2xl italic text-[#702E32]">No. 1224</p>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function Cinema() {
  const [mood, setMood] = useState<Mood | 'All'>('All')
  const [featured, setFeatured] = useState<Film>(FILMS[0])
  const [ticket, setTicket] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const list = FILMS.filter((f) => mood === 'All' || f.moods.includes(mood))

  useEffect(() => {
    audio.projector(true)
    return () => audio.projector(false)
  }, [])

  return (
    <div
      ref={scroller}
      className="cv-scroll absolute inset-0 overflow-y-auto"
      style={{ background: 'radial-gradient(80% 60% at 50% 0%, #3a1418 0%, #1b0b0d 55%, #0c0608 100%)' }}
    >
      {/* velvet curtains */}
      <div
        className="pointer-events-none fixed inset-y-0 left-0 w-[9vw] min-w-10 opacity-90 max-sm:hidden"
        style={{ background: 'repeating-linear-gradient(90deg, #4a1218 0 14px, #6a1c24 14px 26px, #3a0e14 26px 40px)', boxShadow: '20px 0 50px rgba(0,0,0,0.6)' }}
      />
      <div
        className="pointer-events-none fixed inset-y-0 right-0 w-[9vw] min-w-10 opacity-90 max-sm:hidden"
        style={{ background: 'repeating-linear-gradient(90deg, #3a0e14 0 14px, #6a1c24 14px 26px, #4a1218 26px 40px)', boxShadow: '-20px 0 50px rgba(0,0,0,0.6)' }}
      />
      {/* the projector beam */}
      <div
        className="pointer-events-none fixed left-1/2 top-0 h-[70vh] w-[90vw] -translate-x-1/2 motion-safe:animate-[pulse_4s_ease-in-out_infinite]"
        style={{ background: 'conic-gradient(from 180deg at 50% 0%, transparent 160deg, rgba(255,230,190,0.07) 175deg, rgba(255,230,190,0.1) 180deg, rgba(255,230,190,0.07) 185deg, transparent 200deg)' }}
      />

      <div className="relative mx-auto max-w-6xl sm:px-[10vw] xl:px-0">
        <ExperienceHeader kicker="Tonight’s festive screenings" title="Lumière Cinema" />

        {/* featured film */}
        <AnimatePresence mode="wait">
          <motion.section
            key={featured.id}
            className="grid items-center gap-8 px-5 pb-10 sm:px-8 md:grid-cols-[260px_1fr] md:gap-12"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.5, ease }}
            aria-label="Now showing"
          >
            <div className="relative mx-auto w-48 md:w-full">
              {/* marquee bulbs around the poster */}
              <div className="pointer-events-none absolute -inset-3 rounded-md border border-gold/30" />
              {Array.from({ length: 22 }, (_, i) => {
                const side = i < 6 ? 0 : i < 11 ? 1 : i < 17 ? 2 : 3
                const t = side === 0 ? i / 5 : side === 1 ? (i - 6) / 4 : side === 2 ? (i - 11) / 5 : (i - 17) / 4
                const style =
                  side === 0 ? { left: `${t * 100}%`, top: -12 } : side === 1 ? { right: -12, top: `${t * 100}%` } : side === 2 ? { left: `${(1 - t) * 100}%`, bottom: -12 } : { left: -12, top: `${(1 - t) * 100}%` }
                return (
                  <span
                    key={i}
                    className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffe2b0] shadow-[0_0_8px_#ffd69a] motion-safe:animate-[pulse_1.4s_ease-in-out_infinite]"
                    style={{ ...style, animationDelay: `${(i % 4) * 0.35}s` }}
                  />
                )
              })}
              <Poster film={featured} />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold/90">Now showing · {featured.moods.join(' · ')}</p>
              <h3 className="mt-3 font-serif text-4xl font-medium leading-none text-snow sm:text-5xl">{featured.title}</h3>
              <p className="mt-2 text-[11px] uppercase tracking-[0.22em] text-snow/45">
                {featured.year} · {featured.runtime}
              </p>
              <p className="mt-5 max-w-xl font-serif text-xl leading-relaxed text-snow/85">{featured.blurb}</p>
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-snow/55">
                <span className="text-gold/80">Why we love it:</span> {featured.why}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {TIMES.map((t, i) => (
                  <span key={t} className={`rounded-md border px-3 py-1.5 text-[11px] tracking-[0.14em] ${i === 2 ? 'border-gold/70 text-gold' : 'border-snow/15 text-snow/50'}`}>
                    {t}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    audio.paper()
                    setTicket(true)
                  }}
                  className="cv-focus ml-2 rounded-full bg-gold px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-midnight transition hover:bg-[#e2bd7e]"
                >
                  Tear off a ticket
                </button>
              </div>
            </div>
          </motion.section>
        </AnimatePresence>

        {/* programme */}
        <section className="px-5 pb-20 sm:px-8" aria-label="December programme">
          <div className="mb-6 flex flex-wrap items-center gap-2 border-t border-snow/10 pt-6">
            <span className="mr-2 font-serif text-2xl italic text-snow">The December programme</span>
            {MOODS.map((m) => (
              <button key={m} type="button" aria-pressed={mood === m} onClick={() => setMood(m)} className="cv-chip cv-focus !px-3.5 !py-1.5">
                {m}
              </button>
            ))}
          </div>
          <motion.div layout className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            <AnimatePresence>
              {list.map((f) => (
                <motion.button
                  layout
                  key={f.id}
                  type="button"
                  onClick={() => {
                    audio.hover()
                    setFeatured(f)
                    scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className={`cv-focus group text-left transition ${featured.id === f.id ? '' : 'opacity-80 hover:opacity-100'}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35 }}
                  aria-label={`${f.title}, ${f.year}`}
                >
                  <div className={`transition-transform duration-500 group-hover:-translate-y-1 ${featured.id === f.id ? 'ring-1 ring-gold ring-offset-4 ring-offset-[#1b0b0d]' : ''}`}>
                    <Poster film={f} />
                  </div>
                  <p className="mt-3 font-serif text-[15px] leading-tight text-snow/90">{f.title}</p>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-snow/40">{f.year}</p>
                </motion.button>
              ))}
            </AnimatePresence>
          </motion.div>
        </section>
      </div>
      <AnimatePresence>{ticket && <Ticket film={featured} onDone={() => setTicket(false)} />}</AnimatePresence>
    </div>
  )
}
