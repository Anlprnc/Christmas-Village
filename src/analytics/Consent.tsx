import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { analyticsConfigured, getConsent, initAnalytics, onConsentChange, setConsent, track, trackPlace, type Consent } from './analytics'
import { useVillage } from '../store/useVillage'
import { LOCATION_MAP } from '../data/locations'
import { SECRETS } from '../data/secrets'

/** Current consent, kept in sync across the banner and the Settings switch. */
export function useConsent(): Consent {
  const [c, setC] = useState<Consent>(() => getConsent())
  useEffect(() => onConsentChange(setC), [])
  return c
}

/** A small, quiet card asking once whether visits may be counted. */
export function ConsentBanner() {
  const consent = useConsent()
  const show = analyticsConfigured && consent === null
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="dialog"
          aria-label="Counting visits"
          aria-live="polite"
          className="cv-sheet fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] mx-auto max-w-md rounded-2xl p-4 sm:bottom-6 sm:p-5"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.5, delay: 0.8 }}
        >
          <p className="font-serif text-[19px] leading-snug text-snow">May we count your visit?</p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-snow/65">
            With your permission, Christmasville uses Google Analytics cookies to count visitors and see which places in the village are
            loved most. No ads, nothing sold. You can change your mind any time in Settings.
          </p>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setConsent('granted')}
              className="cv-focus rounded-full bg-gold px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-midnight transition hover:bg-[#e2bd7e]"
            >
              Yes, count me
            </button>
            <button
              type="button"
              onClick={() => setConsent('denied')}
              className="cv-focus rounded-full border border-snow/20 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-snow/80 transition hover:border-gold/60 hover:text-gold"
            >
              No thanks
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/**
 * Reports what visitors do in the village (only once they've agreed):
 * entering, each place they visit (as its own page), stepping inside,
 * changing the time of day, and finding secrets.
 */
export function AnalyticsTracker() {
  const phase = useVillage((s) => s.phase)
  const focused = useVillage((s) => s.focused)
  const inside = useVillage((s) => s.inside)
  const time = useVillage((s) => s.time)
  const secrets = useVillage((s) => s.secrets.length)
  const lastSecret = useVillage((s) => s.lastSecret)
  const first = useRef({ time: true, secrets: secrets })

  useEffect(() => {
    initAnalytics()
  }, [])

  useEffect(() => {
    if (phase === 'explore') track('enter_village')
  }, [phase])

  useEffect(() => {
    if (focused) trackPlace(`/place/${focused}`, `${LOCATION_MAP[focused].name} · Christmasville`)
  }, [focused])

  useEffect(() => {
    if (focused && inside) track('step_inside', { place: focused })
  }, [focused, inside])

  useEffect(() => {
    if (first.current.time) {
      first.current.time = false
      return
    }
    track('time_of_day', { mode: time })
  }, [time])

  useEffect(() => {
    if (lastSecret && secrets > first.current.secrets) track('secret_found', { secret: SECRETS[lastSecret.id].name, total: secrets })
  }, [lastSecret, secrets])

  return null
}
