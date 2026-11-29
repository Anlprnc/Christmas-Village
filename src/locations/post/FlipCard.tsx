import { motion } from 'framer-motion'
import { PostcardBack, PostcardFront } from './PostcardArt'
import type { Postcard } from './postcard'

/** A postcard you can turn over. */
export function FlipCard({ card, flipped, onFlip }: { card: Postcard; flipped: boolean; onFlip: () => void }) {
  return (
    <button
      type="button"
      onClick={onFlip}
      className="cv-focus group relative block aspect-[3/2] w-full [perspective:1600px]"
      aria-label={flipped ? 'Show the picture side' : 'Turn the postcard over'}
    >
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.9, ease: [0.3, 0.7, 0.2, 1] }}
      >
        <div className="absolute inset-0 overflow-hidden rounded-[6px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.75)] [backface-visibility:hidden]">
          <PostcardFront design={card.design} className="h-full w-full" />
        </div>
        <div className="absolute inset-0 overflow-hidden rounded-[6px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.75)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <PostcardBack card={card} />
        </div>
      </motion.div>
      <span className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-[0.22em] text-snow/45 transition group-hover:text-gold">
        {flipped ? 'Tap to see the picture' : 'Tap to turn over'}
      </span>
    </button>
  )
}
