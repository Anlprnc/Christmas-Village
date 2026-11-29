import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { InteriorCanvas } from '../shared/InteriorCanvas'
import { ExperienceHeader } from '../LocationExperience'
import { CafeInterior, CAFE_VIEW } from './CafeInterior'
import { MENU, SEASONAL_NOTES, type Drink } from './menu'
import { audio } from '../../audio/AudioEngine'
import { useVillage } from '../../store/useVillage'
import { Close } from '../../ui/icons'

const ease = [0.22, 0.7, 0.2, 1] as const

function MenuSheet({ open, onClose, onOrder }: { open: boolean; onClose: () => void; onOrder: (d: Drink) => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          className="cv-sheet cv-scroll absolute z-20 flex flex-col overflow-y-auto rounded-3xl p-6 max-sm:inset-x-3 max-sm:bottom-3 max-sm:max-h-[70%] sm:bottom-6 sm:right-6 sm:top-28 sm:w-[400px] sm:p-8"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.5, ease }}
          aria-label="Hot chocolate menu"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-gold/90">Served until the snow stops</p>
              <h3 className="mt-2 font-serif text-[34px] italic leading-none text-snow">Chocolat Chaud</h3>
            </div>
            <button type="button" onClick={onClose} className="cv-icon-btn cv-focus -mr-2 -mt-1" aria-label="Close menu">
              <Close />
            </button>
          </div>
          <ul className="mt-6 divide-y divide-snow/10">
            {MENU.map((d) => (
              <li key={d.id} className="group py-4">
                <div className="flex items-baseline gap-3">
                  <span className="mt-1 h-3 w-3 shrink-0 translate-y-0.5 rounded-full border border-snow/30" style={{ background: d.cup }} aria-hidden />
                  <h4 className="font-serif text-[21px] leading-tight text-snow">{d.name}</h4>
                  <span className="mx-1 flex-1 translate-y-[-4px] border-b border-dotted border-snow/20" aria-hidden />
                  <span className="font-serif text-lg text-gold">€{d.price}</span>
                </div>
                <p className="ml-6 mt-1 text-[10px] uppercase tracking-[0.18em] text-snow/45">{d.note}</p>
                <p className="ml-6 mt-2 text-[13px] leading-relaxed text-snow/70">{d.description}</p>
                <button
                  type="button"
                  onClick={() => onOrder(d)}
                  className="cv-focus ml-6 mt-3 rounded-full border border-gold/40 px-4 py-1.5 text-[9px] font-semibold uppercase tracking-[0.24em] text-gold transition hover:bg-gold hover:text-midnight"
                >
                  Order a cup
                </button>
              </li>
            ))}
          </ul>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

function NoteCard({ text, onClose }: { text: string | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {text && (
        <motion.div
          className="absolute inset-0 z-30 grid place-items-center bg-black/40 p-6 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-label="A note left on the table"
            className="relative w-full max-w-md rounded-sm px-10 pb-10 pt-12 text-center text-[#3a2a20] shadow-2xl"
            style={{
              background: 'linear-gradient(160deg, #f6efdf 0%, #ece0c6 100%)',
              boxShadow: '0 30px 80px -20px rgba(0,0,0,0.7), inset 0 0 60px rgba(160,120,60,0.18)',
            }}
            initial={{ y: 30, rotate: -3, opacity: 0 }}
            animate={{ y: 0, rotate: -1.2, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.7, ease }}
            onClick={(e) => e.stopPropagation()}
          >
            <svg className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" width="54" height="54" viewBox="0 0 54 54" aria-hidden>
              <circle cx="27" cy="27" r="24" fill="#7a1f26" />
              <circle cx="27" cy="27" r="18" fill="none" stroke="#5a141a" strokeWidth="1.5" />
              <path d="M27 16l2.6 6.4 6.9.5-5.3 4.4 1.7 6.7L27 30.4l-5.9 3.6 1.7-6.7-5.3-4.4 6.9-.5z" fill="#c98a8a" opacity=".7" />
            </svg>
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#702E32]/80">For whoever sits here</p>
            <p className="mt-5 font-serif text-[26px] italic leading-snug">{text}</p>
            <p className="mt-6 font-serif text-lg italic text-[#702E32]">— Greta, Café Kerzenlicht</p>
            <button type="button" onClick={onClose} className="cv-focus mt-8 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#49372C]/70 underline-offset-4 hover:underline">
              Fold it away
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function Cafe() {
  const fireBoost = useRef(1)
  const [menu, setMenu] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [gramophone, setGramophone] = useState(false)
  const [orders, setOrders] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const noteIdx = useRef(0)

  useEffect(() => {
    audio.fire(true)
    return () => {
      audio.fire(false)
      audio.gramophone(false)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(t)
  }, [toast])

  const stoke = () => {
    fireBoost.current = 2.1
    audio.stoke()
    setToast('The fire roars back to life. Warm your hands.')
  }
  const toggleGramophone = () => {
    const on = !gramophone
    setGramophone(on)
    audio.gramophone(on)
    if (on) {
      const s = useVillage.getState()
      if (!s.musicOn) s.setMusicOn(true)
      setToast('The needle drops. A crackly old carol fills the room.')
    }
  }
  const order = (d: Drink) => {
    audio.note(81, 0.03, 1)
    window.setTimeout(() => audio.note(86, 0.03, 1.4), 120)
    setOrders((o) => [...o, d.cup])
    setToast(`One ${d.name}, coming right up. It’s waiting by the window.`)
    setMenu(false)
  }
  const readNote = () => {
    audio.paper()
    setNote(SEASONAL_NOTES[noteIdx.current++ % SEASONAL_NOTES.length])
  }

  return (
    <div className="absolute inset-0">
      <InteriorCanvas view={CAFE_VIEW} background="#120c0a" hotspotBar={false}>
        <CafeInterior
          fireBoost={fireBoost}
          orders={orders}
          onMenu={() => setMenu(true)}
          onGramophone={toggleGramophone}
          onFire={stoke}
          onNote={readNote}
          gramophoneOn={gramophone}
        />
      </InteriorCanvas>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_55%,rgba(10,6,4,0.55)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 [&>*]:pointer-events-auto">
        <ExperienceHeader kicker="Hot chocolate & fireside stories · since 1891" title="Café Kerzenlicht" />
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-2 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-7">
        <button type="button" className="cv-chip cv-focus" onClick={() => setMenu(true)} aria-pressed={menu}>
          Menu
        </button>
        <button type="button" className="cv-chip cv-focus" onClick={toggleGramophone} aria-pressed={gramophone}>
          {gramophone ? 'Gramophone · playing' : 'Gramophone'}
        </button>
        <button type="button" className="cv-chip cv-focus" onClick={stoke}>
          Stoke the fire
        </button>
        <button type="button" className="cv-chip cv-focus" onClick={readNote}>
          Read the note
        </button>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast}
            className="pointer-events-none absolute inset-x-0 bottom-24 z-10 mx-auto max-sm:bottom-[8.75rem] w-fit max-w-[90%] rounded-full bg-black/45 px-5 py-2.5 text-center font-serif text-lg italic text-snow/90 backdrop-blur"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.45 }}
          >
            {toast}
          </motion.p>
        )}
      </AnimatePresence>

      <MenuSheet open={menu} onClose={() => setMenu(false)} onOrder={order} />
      <NoteCard text={note} onClose={() => setNote(null)} />
    </div>
  )
}
