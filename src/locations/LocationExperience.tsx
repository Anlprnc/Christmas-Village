import { Suspense, useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useVillage } from '../store/useVillage'
import { LOCATION_MAP } from '../data/locations'
import { EXPERIENCES } from './registry'
import { audio } from '../audio/AudioEngine'
import { ArrowLeft } from '../ui/icons'

const ease = [0.22, 0.7, 0.2, 1] as const

export function stepOutside() {
  audio.stopAllLoops()
  audio.indoor(false)
  audio.back()
  useVillage.getState().setInside(false)
}

/** Header shared by every interior: where you are, and the way back out. */
export function ExperienceHeader({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <header className="cv-ui relative z-10 flex items-start justify-between gap-4 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] sm:p-8">
      {/* on phones, leave room for the hide-interface button beside the back button */}
      <div className="max-sm:pr-12">
        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-gold/90">{kicker}</p>
        <h2 className="mt-1.5 font-serif text-[30px] font-medium leading-none text-snow sm:text-[42px]">{title}</h2>
      </div>
      <div className="flex items-center gap-2">
        {children}
        <button
          type="button"
          onClick={stepOutside}
          className="cv-focus group inline-flex shrink-0 items-center gap-2 rounded-full border border-snow/20 bg-black/20 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-snow/85 backdrop-blur transition hover:border-gold/70 hover:text-gold"
        >
          <ArrowLeft width={14} height={14} className="transition-transform group-hover:-translate-x-0.5" />
          <span className="max-sm:hidden">Back outside</span>
        </button>
      </div>
    </header>
  )
}

function Loading() {
  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-[#0b1422]/70 backdrop-blur-md">
      <div className="flex flex-col items-center gap-4 text-snow/60">
        <span className="h-8 w-8 animate-spin rounded-full border border-gold/20 border-t-gold" />
        <span className="text-[10px] uppercase tracking-[0.28em]">Opening the door…</span>
      </div>
    </div>
  )
}

/** Mounts the lazily-loaded experience of the location the visitor stepped into. */
export function LocationExperience() {
  const focused = useVillage((s) => s.focused)
  const inside = useVillage((s) => s.inside)
  const exp = focused ? EXPERIENCES[focused] : undefined
  const open = !!(inside && exp)
  const box = useRef<HTMLDivElement>(null)
  // move keyboard focus into the experience when it opens
  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => box.current?.focus({ preventScroll: true }), 50)
    return () => window.clearTimeout(t)
  }, [open, focused])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      // an experience may claim Esc for itself first (e.g. standing up from a café seat)
      if (e.key === 'Escape' && !e.defaultPrevented) stepOutside()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!focused || !exp) return null
  const { Component } = exp
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key={focused}
          ref={box}
          tabIndex={-1}
          className={`outline-none ${exp.mode === 'overlay' ? 'fixed inset-0 z-30 overflow-hidden bg-[#0b1422]' : 'pointer-events-none fixed inset-0 z-30'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5 } }}
          transition={{ duration: 0.9, ease }}
          role="dialog"
          aria-label={LOCATION_MAP[focused].name}
        >
          <Suspense fallback={<Loading />}>
            <Component />
          </Suspense>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
