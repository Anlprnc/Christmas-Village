import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useVillage } from '../../store/useVillage'
import { audio } from '../../audio/AudioEngine'
import { stepOutside } from '../LocationExperience'
import { ArrowLeft } from '../../ui/icons'

const THOUGHTS = [
  'Listen. The ice is singing very softly.',
  'Every snowflake took the whole sky to get here.',
  'Nothing here needs to be done. You can just be.',
  'Somewhere, someone is thinking of you fondly right now.',
  'Breathe in the cold. Breathe out the year.',
  'The stars over the lake are the same ones over home.',
]

/** A quiet place: almost no interface, a slow orbit, a breathing guide, and skating. */
export default function Lake() {
  const skating = useVillage((s) => s.skating)
  const reduced = useVillage((s) => s.reducedMotion)
  const [i, setI] = useState(0)
  const [breathe, setBreathe] = useState(false)
  const [phase, setPhase] = useState<'in' | 'out'>('in')

  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % THOUGHTS.length), 11000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!breathe) return
    setPhase('in')
    let t: number
    const loop = (p: 'in' | 'out') => {
      setPhase(p)
      t = window.setTimeout(() => loop(p === 'in' ? 'out' : 'in'), p === 'in' ? 4000 : 6000)
    }
    loop('in')
    return () => window.clearTimeout(t)
  }, [breathe])

  const toggleSkate = () => {
    const on = !skating
    useVillage.getState().setSkating(on)
    if (on) {
      audio.skate()
      window.setTimeout(() => audio.skate(), 1300)
    }
  }

  return (
    <div className="cv-ui pointer-events-none absolute inset-0">
      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:p-8">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-gold/90">A quiet place under the stars</p>
          <h2 className="mt-1.5 font-serif text-[30px] font-medium leading-none text-snow [text-shadow:0_2px_20px_rgba(0,0,0,0.5)] sm:text-[42px]">The Frozen Lake</h2>
        </div>
        <button
          type="button"
          onClick={stepOutside}
          className="cv-focus pointer-events-auto inline-flex items-center gap-2 rounded-full border border-snow/20 bg-black/25 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-snow/85 backdrop-blur transition hover:border-gold/70 hover:text-gold"
        >
          <ArrowLeft width={14} height={14} />
          <span className="max-sm:hidden">Back to the shore</span>
        </button>
      </div>

      {/* the breathing guide */}
      <AnimatePresence>
        {breathe && (
          <motion.div className="absolute inset-0 grid place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }}>
            <div className="relative grid h-64 w-64 place-items-center">
              <motion.span
                className="absolute inset-0 rounded-full border border-snow/40 bg-snow/[0.04]"
                animate={{ scale: phase === 'in' ? 1 : 0.55 }}
                transition={{ duration: reduced ? 0.01 : phase === 'in' ? 4 : 6, ease: 'easeInOut' }}
              />
              <motion.span
                className="absolute inset-[30%] rounded-full bg-gold/10 blur-xl"
                animate={{ opacity: phase === 'in' ? 0.9 : 0.3 }}
                transition={{ duration: phase === 'in' ? 4 : 6 }}
              />
              <span className="relative font-serif text-2xl italic text-snow/90">{phase === 'in' ? 'Breathe in' : 'and let it go'}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-5 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-10">
        <AnimatePresence mode="wait">
          {!breathe && (
            <motion.p
              key={i}
              className="max-w-xl text-center font-serif text-[22px] italic leading-snug text-snow/90 [text-shadow:0_2px_20px_rgba(0,0,0,0.7)] sm:text-[26px]"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 1.6 }}
            >
              {THOUGHTS[i]}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="pointer-events-auto flex flex-wrap justify-center gap-2">
          <button type="button" className="cv-chip cv-focus" aria-pressed={skating} onClick={toggleSkate}>
            {skating ? 'Skating · gold scarf' : 'Lace up your skates'}
          </button>
          <button type="button" className="cv-chip cv-focus" aria-pressed={breathe} onClick={() => setBreathe((b) => !b)}>
            {breathe ? 'Stop breathing exercise' : 'Breathe with the lake'}
          </button>
        </div>
      </div>
    </div>
  )
}
