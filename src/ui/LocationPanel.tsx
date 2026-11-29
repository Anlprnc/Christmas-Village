import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useVillage } from '../store/useVillage'
import { LOCATION_MAP } from '../data/locations'
import { audio } from '../audio/AudioEngine'
import { ArrowLeft } from './icons'
import { EXPERIENCES } from '../locations/registry'
import type { LocationId } from '../data/locations'

const ease = [0.22, 0.7, 0.2, 1] as const

function goBack() {
  audio.back()
  useVillage.getState().clearFocus()
}

function stepInside(id: LocationId) {
  const exp = EXPERIENCES[id]
  if (!exp) return
  if (exp.door) audio.door()
  if (exp.mode === 'overlay') audio.indoor(true)
  useVillage.getState().setInside(true)
}

function useEscapeToReturn() {
  const focused = useVillage((s) => s.focused)
  useEffect(() => {
    if (!focused) return
    const onKey = (e: KeyboardEvent) => {
      // inside a location, Esc steps outside first (handled by the experience)
      if (e.key === 'Escape' && !e.defaultPrevented && !useVillage.getState().inside) goBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [focused])
}

function ReturnButton({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={goBack}
      className={`cv-focus group inline-flex items-center gap-2.5 rounded-full border border-gold/40 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-snow/85 transition hover:border-gold hover:text-gold ${className}`}
    >
      <ArrowLeft width={14} height={14} className="transition-transform duration-300 group-hover:-translate-x-0.5" />
      Return to the village
    </button>
  )
}

/** The contextual card that opens beside a building once the camera arrives. */
export function LocationPanel() {
  useEscapeToReturn()
  const focused = useVillage((s) => s.focused)
  const arrived = useVillage((s) => s.arrived)
  const inside = useVillage((s) => s.inside)
  const loc = focused && focused !== 'tree' && !inside ? LOCATION_MAP[focused] : null
  const exp = loc ? EXPERIENCES[loc.id] : undefined
  return (
    <AnimatePresence>
      {loc && arrived && (
        <motion.aside
          key={loc.id}
          aria-label={loc.name}
          className="cv-ui cv-glass cv-scroll fixed z-20 flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-y-auto rounded-3xl p-6 short:p-5 max-sm:inset-x-3 max-sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:right-6 sm:top-1/2 sm:w-[380px] sm:-translate-y-1/2 sm:p-9 sm:short:top-[4.75rem] sm:short:max-h-[calc(100dvh-5.5rem)] sm:short:translate-y-0 sm:short:p-6"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 16, transition: { duration: 0.35 } }}
          transition={{ duration: 0.8, ease }}
        >
          <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold/90">{loc.kicker}</span>
          <h2 className="mt-2 font-serif text-[30px] font-medium leading-[1.05] text-snow sm:mt-3 sm:text-[40px] short:!text-[26px]">{loc.name}</h2>
          <div className="my-3 flex items-center gap-3 text-gold/60 sm:my-5 short:hidden" aria-hidden>
            <span className="h-px w-10 bg-gold/50" />
            <svg width="9" height="9" viewBox="0 0 10 10">
              <path d="M5 0l1.2 3.8L10 5 6.2 6.2 5 10 3.8 6.2 0 5l3.8-1.2z" fill="currentColor" />
            </svg>
            <span className="h-px w-10 bg-gold/50" />
          </div>
          <p className="font-serif text-[17px] leading-relaxed text-snow/80 sm:text-[19px] short:mt-2 short:!text-[15px] short:leading-snug">{loc.description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-8 short:!mt-4">
            {exp ? (
              <button
                type="button"
                autoFocus
                onClick={() => stepInside(loc.id)}
                className="cv-focus group relative isolate overflow-hidden rounded-full bg-gold px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-midnight shadow-[0_8px_30px_-8px_rgba(214,173,105,0.6)] transition hover:bg-[#e2bd7e]"
              >
                {exp.cta}
              </button>
            ) : loc.id === 'church' ? (
              <button
                type="button"
                onClick={() => audio.bells(3, true)}
                className="cv-focus rounded-full bg-gold px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-midnight transition hover:bg-[#e2bd7e]"
              >
                Ring the bell
              </button>
            ) : null}
            <ReturnButton />
          </div>
          <p className="mt-5 text-[11px] text-snow/55 max-sm:hidden">Drag to look around · Esc to return</p>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

/** The special message that appears when visiting the great tree. */
export function TreeMessage() {
  const focused = useVillage((s) => s.focused)
  const arrived = useVillage((s) => s.arrived)
  const show = focused === 'tree' && arrived
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="tree"
          className="cv-ui pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] text-center sm:pb-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5 } }}
          transition={{ duration: 1.2 }}
        >
          <motion.span
            className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold/90"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: 0.3, ease }}
          >
            The Great Tree
          </motion.span>
          <motion.p
            className="mt-4 max-w-2xl font-serif text-[28px] font-medium italic leading-snug text-snow short:text-[22px] sm:text-[40px] sm:short:text-[24px]"
            style={{ textShadow: '0 2px 30px rgba(0,0,0,0.6)' }}
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 2, delay: 0.6, ease }}
          >
            However far you wander, there is always a light left on for you here.
          </motion.p>
          <motion.p
            className="mt-4 text-[13px] tracking-wide text-snow/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.5, delay: 1.8 }}
          >
            Merry Christmas, from all of us in Christmasville.
          </motion.p>
          <motion.div className="pointer-events-auto mt-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4, duration: 1 }}>
            <ReturnButton />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
