import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useVillage } from '../store/useVillage'
import { SECRETS, SECRET_COUNT } from '../data/secrets'
import { audio } from '../audio/AudioEngine'

const ease = [0.22, 0.7, 0.2, 1] as const

/** A quiet card that celebrates each discovery. */
export function SecretToast() {
  const last = useVillage((s) => s.lastSecret)
  const found = useVillage((s) => s.secrets.length)
  const [shown, setShown] = useState<typeof last>(null)

  useEffect(() => {
    if (!last) return
    setShown(last)
    audio.secret()
    const t = window.setTimeout(() => setShown(null), 7000)
    return () => window.clearTimeout(t)
  }, [last])

  const def = shown ? SECRETS[shown.id] : null
  const all = found === SECRET_COUNT
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4 sm:top-24">
      <AnimatePresence>
        {def && (
          <motion.div
            key={shown!.at}
            role="status"
            className="cv-sheet pointer-events-auto relative max-w-sm overflow-hidden rounded-2xl px-6 py-4 text-center"
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.6, ease }}
            onClick={() => setShown(null)}
          >
            <motion.span
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(214,173,105,0.18)_50%,transparent_70%)]"
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ duration: 1.6, delay: 0.2, ease: 'easeInOut' }}
            />
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold">
              ✦ Secret found · {found} of {SECRET_COUNT}
            </p>
            <p className="mt-1.5 font-serif text-2xl leading-tight text-snow">{def.name}</p>
            <p className="mt-1 font-serif text-[16px] italic leading-snug text-snow/70">{def.line}</p>
            {all && <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-gold/90">Every secret in Christmasville. You truly looked.</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** A small tally beside the weather, only once something has been found. */
export function SecretTally() {
  const found = useVillage((s) => s.secrets.length)
  if (!found) return null
  return (
    <div
      className="cv-glass pointer-events-auto flex items-center gap-2 rounded-2xl px-3.5 py-2.5"
      title={found === SECRET_COUNT ? 'Every secret found' : 'Some things in Christmasville are hidden. Keep looking.'}
    >
      <span className="text-gold">✦</span>
      <span className="font-serif text-lg leading-none text-snow">
        {found}
        <span className="text-snow/40">/{SECRET_COUNT}</span>
      </span>
      <span className="text-[9px] uppercase tracking-[0.2em] text-snow/45 max-sm:hidden">secrets</span>
    </div>
  )
}
