import { useEffect } from 'react'
import { SnowCanvas } from './SnowCanvas'
import { AnimatePresence, motion } from 'framer-motion'
import { useVillage } from '../store/useVillage'
import { audio } from '../audio/AudioEngine'
import { StarMark } from './icons'

const ease = [0.22, 0.7, 0.2, 1] as const

export function Intro() {
  const phase = useVillage((s) => s.phase)
  const reduced = useVillage((s) => s.reducedMotion)
  const ready = useVillage((s) => s.sceneReady)

  const enter = () => {
    audio.start()
    const s = useVillage.getState()
    s.setAudioStarted(true)
    s.setPhase('flyin')
  }

  useEffect(() => {
    if (phase !== 'intro') return
    const onKey = (e: KeyboardEvent) => {
      // ignore Enter while another dialog (e.g. a received postcard) is on top
      if (e.key === 'Enter' && !document.querySelector('[role="dialog"]')) enter()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  const d = reduced ? 0.2 : 1

  return (
    <>
      <AnimatePresence>
        {phase === 'intro' && (
          <motion.div
            key="intro"
            className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden px-6 text-center"
            style={{
              background:
                'radial-gradient(120% 80% at 50% 110%, rgba(40,58,86,0.55) 0%, rgba(11,20,34,0.92) 55%, #070d17 100%)',
            }}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: reduced ? 0.4 : 2.2, ease } }}
          >
            <SnowCanvas reduced={reduced} />

            <motion.div
              className="relative mb-7 text-gold short:mb-3"
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.6 * d, delay: 0.3 * d, ease }}
            >
              <StarMark width={46} height={46} />
              <div className="absolute left-1/2 top-1/2 -z-10 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/10 blur-2xl" />
            </motion.div>

            <motion.h1
              className="font-serif font-medium text-snow"
              style={{ fontSize: 'clamp(1.6rem, 7.2vw, 6.4rem)', letterSpacing: '0.16em', lineHeight: 1, paddingLeft: '0.16em' }}
              initial={{ opacity: 0, letterSpacing: '0.24em', filter: 'blur(8px)' }}
              animate={{ opacity: 1, letterSpacing: '0.16em', filter: 'blur(0px)' }}
              transition={{ duration: 2.6 * d, delay: 0.6 * d, ease }}
            >
              CHRISTMASVILLE
            </motion.h1>

            <motion.div
              className="my-6 h-px w-24 short:my-3 bg-gradient-to-r from-transparent via-gold/70 to-transparent"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 1.4 * d, delay: 1.8 * d, ease }}
            />

            <motion.p
              className="font-serif text-xl italic text-snow/80 sm:text-2xl"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.6 * d, delay: 2.2 * d, ease }}
            >
              Somewhere in the world, it’s always Christmas.
            </motion.p>

            <motion.button
              type="button"
              onClick={enter}
              className="cv-focus group relative isolate mt-14 short:mt-6 overflow-hidden rounded-full border border-gold/50 px-10 py-4 text-[11px] font-semibold uppercase tracking-[0.32em] text-snow transition-colors duration-500 hover:border-gold hover:text-midnight"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.2 * d, delay: 3.0 * d, ease }}
            >
              <span className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gold transition-transform duration-500 ease-out group-hover:scale-x-100" />
              <span className="absolute inset-0 -z-20 rounded-full shadow-[0_0_40px_-6px_rgba(214,173,105,0.55)]" />
              Enter the village
            </motion.button>

            <motion.div
              className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-3 short:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1.5 * d, delay: 3.8 * d }}
            >
              <p className="text-[11px] tracking-[0.2em] text-snow/40 uppercase">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={ready ? 'ready' : 'loading'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-2">
                    {!ready && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold/80" aria-hidden />}
                    {ready ? 'Best with sound · gentle and quiet' : 'Lighting the lamps…'}
                  </motion.span>
                </AnimatePresence>
              </p>
              {/* real pages about the village, for visitors and search engines alike */}
              <nav aria-label="About Christmasville" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[10px] uppercase tracking-[0.18em]">
                <a className="cv-focus text-snow/35 transition hover:text-gold" href="/christmas-village/">The Christmas village</a>
                <a className="cv-focus text-snow/35 transition hover:text-gold" href="/christmas-movies/">Christmas movies</a>
                <a className="cv-focus text-snow/35 transition hover:text-gold" href="/christmas-postcards/">Christmas postcards</a>
              </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* cinematic letterbox & skip during the fly-in */}
      <AnimatePresence>
        {phase === 'flyin' && (
          <motion.div key="flyin" className="pointer-events-none fixed inset-0 z-30" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 1 } }}>
            <motion.div className="absolute inset-x-0 top-0 h-[9vh] bg-black/80" initial={{ y: '-100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 1.4, ease }} />
            <motion.div className="absolute inset-x-0 bottom-0 h-[9vh] bg-black/80" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 1.4, ease }} />
            <motion.button
              type="button"
              onClick={() => useVillage.getState().skipIntro()}
              className="cv-focus pointer-events-auto absolute bottom-[calc(9vh+20px)] right-6 rounded-full border border-snow/20 px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-snow/70 transition hover:border-gold/60 hover:text-gold"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
            >
              Skip
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
