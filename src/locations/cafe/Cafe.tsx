import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { InteriorCanvas } from '../shared/InteriorCanvas'
import { ExperienceHeader } from '../LocationExperience'
import { CafeInterior, CAFE_SPOTS, CAFE_VIEW, SEATS, SEAT_MAP, type SeatId } from './CafeInterior'
import { RECORDS } from '../../audio/records'
import { useFaceRequest } from '../../scene/labels'
import { useTouchUI } from '../../utils/useTouchUI'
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
  const [record, setRecord] = useState(() => audio.currentRecord)
  const [seat, setSeat] = useState<SeatId | null>(null)
  const [seatPicker, setSeatPicker] = useState(false)
  const noteIdx = useRef(0)
  const touch = useTouchUI()
  /** on phones & tablets, turn the view towards what you picked (a narrow screen can't see the whole room) */
  const face = (spot: keyof typeof CAFE_SPOTS) => touch && useFaceRequest.getState().face(CAFE_SPOTS[spot])

  useEffect(() => {
    audio.onRecord = setRecord
    return () => {
      audio.onRecord = null
    }
  }, [])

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
    if (on && !audio.started) {
      audio.start()
      useVillage.getState().setAudioStarted(true)
    } else if (on) audio.start() // resumes a suspended context
    audio.gramophone(on)
    if (on) {
      const s = useVillage.getState()
      if (!s.musicOn) s.setMusicOn(true)
      setToast('The needle drops. A crackly old record fills the room.')
    }
  }
  const sit = (id: SeatId) => {
    audio.creak()
    setSeat(id)
    setSeatPicker(false)
    setToast(SEAT_MAP[id].line)
  }
  const standUp = () => {
    audio.creak()
    setSeat(null)
  }

  // Esc gets you out of your seat first, then (next press) out of the café
  useEffect(() => {
    if (!seat && !seatPicker) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      if (seatPicker) setSeatPicker(false)
      else standUp()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seat, seatPicker])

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
          seat={seat}
          onSit={sit}
        />
      </InteriorCanvas>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_55%,rgba(10,6,4,0.55)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 [&>*]:pointer-events-auto">
        <ExperienceHeader kicker="Hot chocolate & fireside stories · since 1891" title="Café Kerzenlicht" />
      </div>

      <div className="cv-ui absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-2 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-7">
        {seat ? (
          <button type="button" className="cv-chip cv-focus !border-gold/60 !text-gold" onClick={standUp}>
            Stand up
          </button>
        ) : (
          <button type="button" className="cv-chip cv-focus" onClick={() => setSeatPicker((v) => !v)} aria-expanded={seatPicker} aria-pressed={seatPicker}>
            Take a seat
          </button>
        )}
        <button type="button" className="cv-chip cv-focus" onClick={() => (face('menu'), setMenu(true))} aria-pressed={menu}>
          Menu
        </button>
        <button type="button" className="cv-chip cv-focus" onClick={() => (face('gramophone'), toggleGramophone())} aria-pressed={gramophone}>
          {gramophone ? 'Gramophone · playing' : 'Gramophone'}
        </button>
        <button type="button" className="cv-chip cv-focus" onClick={() => (face('fire'), stoke())}>
          Stoke the fire
        </button>
        <button type="button" className="cv-chip cv-focus" onClick={() => (face('note'), readNote())}>
          Read the note
        </button>
      </div>

      {/* choose where to sit */}
      <AnimatePresence>
        {seatPicker && (
          <motion.div
            className="cv-ui cv-sheet absolute inset-x-3 bottom-[max(9.5rem,calc(env(safe-area-inset-bottom)+9rem))] z-20 mx-auto max-w-sm rounded-2xl p-3 sm:bottom-24"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3 }}
            role="dialog"
            aria-label="Take a seat"
          >
            <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold/90">Take a seat</p>
            <ul>
              {SEATS.map((st) => (
                <li key={st.id}>
                  <button type="button" onClick={() => sit(st.id)} className="cv-focus w-full rounded-xl px-2 py-2 text-left font-serif text-[18px] text-snow/90 transition hover:bg-gold/10 hover:text-gold">
                    {st.name}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the record on the turntable */}
      <AnimatePresence>
        {gramophone && (
          <motion.div
            className="cv-ui cv-sheet absolute right-4 top-[6.5rem] z-10 flex w-[min(19rem,calc(100%-2rem))] items-center gap-3 rounded-2xl p-3 pr-2 sm:right-8 sm:top-32"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.4 }}
            role="group"
            aria-label="Gramophone"
          >
            <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#111] shadow-inner motion-safe:animate-[spin_3s_linear_infinite]" aria-hidden>
              <span className="absolute inset-1.5 rounded-full border border-white/5" />
              <span className="absolute inset-3 rounded-full border border-white/5" />
              <span className="h-3.5 w-3.5 rounded-full bg-burgundy ring-2 ring-gold/60" />
            </span>
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-gold/90">Now playing</p>
              <p className="truncate font-serif text-[17px] leading-tight text-snow">{RECORDS[record].title}</p>
              <p className="truncate text-[11px] text-snow/50">{RECORDS[record].credit}</p>
            </div>
            <button type="button" className="cv-icon-btn cv-focus shrink-0 !h-10 !w-10" aria-label="Next record" onClick={() => audio.playRecord(record + 1)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M6 5l9 7-9 7z" />
                <path d="M18 5v14" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast}
            className="cv-ui pointer-events-none absolute inset-x-0 bottom-24 z-10 mx-auto max-sm:bottom-[8.75rem] w-fit max-w-[90%] rounded-full bg-black/45 px-5 py-2.5 text-center font-serif text-lg italic text-snow/90 backdrop-blur"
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
