import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ExperienceHeader } from '../LocationExperience'
import { FlipCard } from './FlipCard'
import { PostcardFront } from './PostcardArt'
import { DESIGNS, LIMITS, postcardLink, type Postcard } from './postcard'
import { audio } from '../../audio/AudioEngine'
import { track } from '../../analytics/analytics'

const ease = [0.22, 0.7, 0.2, 1] as const

function Field({ label, value, onChange, max, multiline, placeholder }: { label: string; value: string; onChange: (v: string) => void; max: number; multiline?: boolean; placeholder: string }) {
  const cls =
    'cv-focus w-full rounded-xl border border-snow/12 bg-black/25 px-4 py-3 font-serif text-[19px] text-snow placeholder:text-snow/30 outline-none transition focus:border-gold/60'
  return (
    <label className="block">
      <span className="mb-2 flex justify-between text-[10px] font-semibold uppercase tracking-[0.22em] text-snow/55">
        {label}
        <span className="font-normal tracking-normal text-snow/35">
          {value.length}/{max}
        </span>
      </span>
      {multiline ? (
        <textarea className={`${cls} min-h-[130px] resize-none italic leading-snug`} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={cls} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

export default function PostOffice() {
  const [card, setCard] = useState<Postcard>({ design: 'village', to: '', message: '', from: '' })
  const [flipped, setFlipped] = useState(false)
  const [status, setStatus] = useState<null | 'link' | 'text' | 'posted'>(null)
  const set = (patch: Partial<Postcard>) => {
    setCard((c) => ({ ...c, ...patch }))
    setStatus(null)
  }
  const ready = card.message.trim().length > 0

  const copy = async (what: 'link' | 'text') => {
    const link = postcardLink(card)
    const text =
      what === 'link'
        ? link
        : `${card.to ? `Dear ${card.to},\n\n` : ''}${card.message}${card.from ? `\n\n— ${card.from}` : ''}\n\nA postcard from Christmasville: ${link}`
    try {
      await navigator.clipboard.writeText(text)
      audio.stamp()
      track('share_postcard', { design: card.design, method: what })
      setStatus(what)
    } catch {
      window.prompt('Copy your postcard:', text)
    }
  }

  return (
    <div
      className="cv-scroll absolute inset-0 overflow-y-auto"
      style={{
        background:
          'radial-gradient(60% 50% at 70% 30%, rgba(255,198,120,0.20) 0%, transparent 70%), linear-gradient(180deg, #2a1d16 0%, #1d140f 55%, #140e0b 100%)',
      }}
    >
      {/* the writing desk: wood grain & scattered stamps */}
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{ backgroundImage: 'repeating-linear-gradient(92deg, rgba(0,0,0,0.12) 0 2px, transparent 2px 9px, rgba(255,220,170,0.03) 9px 11px, transparent 11px 23px)' }}
      />
      <div className="relative">
        <ExperienceHeader kicker="Letters & postcards · est. 1874" title="The Old Post Office" />
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 sm:px-8 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-14">
          <section aria-label="Write your postcard" className="space-y-6">
            <p className="font-serif text-xl italic leading-relaxed text-snow/75">
              Pick a card from the rack, write a few warm words, and we’ll stamp it with the village postmark.
            </p>
            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-snow/55">Choose a design</p>
              <div className="grid grid-cols-4 gap-2.5" role="radiogroup" aria-label="Postcard design">
                {DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={card.design === d.id}
                    aria-label={d.name}
                    title={d.name}
                    onClick={() => {
                      audio.paper()
                      set({ design: d.id })
                      setFlipped(false)
                    }}
                    className={`cv-focus overflow-hidden rounded-md ring-offset-2 ring-offset-[#1d140f] transition ${card.design === d.id ? 'ring-2 ring-gold' : 'opacity-70 hover:opacity-100'}`}
                  >
                    <PostcardFront design={d.id} className="block aspect-[3/2] w-full" />
                  </button>
                ))}
              </div>
            </div>
            <Field label="To" value={card.to} onChange={(to) => set({ to })} max={LIMITS.to} placeholder="Grandma Rose" />
            <div onFocus={() => setFlipped(true)}>
              <Field label="Message" value={card.message} onChange={(message) => set({ message })} max={LIMITS.message} multiline placeholder="Wishing you warm socks, full mugs and a house full of laughter…" />
            </div>
            <Field label="From" value={card.from} onChange={(from) => set({ from })} max={LIMITS.from} placeholder="With love, Sam" />
          </section>

          <section aria-label="Preview" className="lg:sticky lg:top-8 lg:self-start">
            <div className="mx-auto max-w-[640px] pt-2">
              <FlipCard card={card} flipped={flipped} onFlip={() => { audio.paper(); setFlipped((f) => !f) }} />
              <div className="mt-14 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => copy('link')}
                  className="cv-focus rounded-full bg-gold px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-midnight shadow-[0_8px_30px_-8px_rgba(214,173,105,0.6)] transition hover:bg-[#e2bd7e] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Copy postcard link
                </button>
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => copy('text')}
                  className="cv-focus rounded-full border border-gold/50 px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-snow/85 transition hover:border-gold hover:text-gold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Copy as a message
                </button>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={status ?? (ready ? 'ready' : 'empty')}
                  className="mt-5 text-center font-serif text-lg italic text-snow/70"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4, ease }}
                >
                  {status === 'link'
                    ? 'Stamped and copied. Paste the link anywhere: it opens this very postcard.'
                    : status === 'text'
                      ? 'Copied, with the link tucked underneath. Send it on its way.'
                      : ready
                        ? 'Nothing is stored here. The whole postcard travels inside its link.'
                        : 'Write a message to post your card.'}
                </motion.p>
              </AnimatePresence>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
