import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FlipCard } from './FlipCard'
import { readPostcardFromHash, type Postcard } from './postcard'

/**
 * If the page was opened from a postcard link, the postcard greets the visitor
 * before the title screen.
 */
export function ReceivedPostcard() {
  const [card, setCard] = useState<Postcard | null>(() => (typeof window === 'undefined' ? null : readPostcardFromHash()))
  const [flipped, setFlipped] = useState(false)
  const close = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search)
    setCard(null)
  }
  return (
    <AnimatePresence>
      {card && (
        <motion.div
          className="cv-scroll fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto px-5 py-12"
          style={{ background: 'radial-gradient(100% 70% at 50% 100%, #283a56 0%, #0b1422 60%, #070d17 100%)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 1 } }}
          role="dialog"
          aria-label="A postcard for you"
        >
          <motion.p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold/90" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
            The village post has arrived
          </motion.p>
          <motion.h1
            className="mt-3 text-center font-serif text-4xl font-medium text-snow sm:text-5xl"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 1 }}
          >
            {card.to ? `A postcard for ${card.to}` : 'A postcard for you'}
          </motion.h1>
          <motion.div
            className="mt-10 w-full max-w-[620px]"
            initial={{ opacity: 0, y: 40, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -1 }}
            transition={{ delay: 0.8, duration: 1.2, ease: [0.22, 0.7, 0.2, 1] }}
            onAnimationComplete={() => window.setTimeout(() => setFlipped(true), 900)}
          >
            <FlipCard card={card} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
          </motion.div>
          <motion.button
            type="button"
            onClick={close}
            className="cv-focus mt-16 rounded-full border border-gold/50 px-8 py-3.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-snow transition hover:border-gold hover:bg-gold hover:text-midnight"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.4 }}
          >
            Visit Christmasville
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
