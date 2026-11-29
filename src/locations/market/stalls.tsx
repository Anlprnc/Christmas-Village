import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { audio } from '../../audio/AudioEngine'
import { useVillage, type Bauble } from '../../store/useVillage'

const btn =
  'cv-focus rounded-full border border-gold/45 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-snow/85 transition hover:border-gold hover:text-gold disabled:opacity-40'
const btnSolid =
  'cv-focus rounded-full bg-gold px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-midnight transition hover:bg-[#e2bd7e] disabled:opacity-40'

/* ------------------------------------------------------------------ */
/* Gingerbread: pipe icing onto a heart                                 */
/* ------------------------------------------------------------------ */

const ICING = ['#F4F1E9', '#e88a8a', '#9fd0a0', '#D6AD69']

export function Gingerbread() {
  const [color, setColor] = useState(ICING[0])
  const [dots, setDots] = useState<{ x: number; y: number; c: string; s: number }[]>([])
  const svg = useRef<SVGSVGElement>(null)
  const drawing = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)
  const place = (e: RPointerEvent<SVGSVGElement>) => {
    const r = svg.current!.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 200
    const y = ((e.clientY - r.top) / r.height) * 200
    if (last.current && Math.hypot(x - last.current.x, y - last.current.y) < 4) return
    last.current = { x, y }
    setDots((d) => [...d.slice(-600), { x, y, c: color, s: 2.6 + Math.random() * 0.8 }])
  }
  return (
    <div className="flex flex-col items-center">
      <p className="text-center font-serif text-lg italic text-snow/75">Draw on the heart to pipe the icing. Every one comes out different.</p>
      <svg
        ref={svg}
        viewBox="0 0 200 200"
        className="mt-4 w-full max-w-[300px] touch-none select-none"
        onPointerDown={(e) => {
          drawing.current = true
          last.current = null
          ;(e.target as Element).setPointerCapture?.(e.pointerId)
          place(e)
        }}
        onPointerMove={(e) => drawing.current && place(e)}
        onPointerUp={() => (drawing.current = false)}
        onPointerLeave={() => (drawing.current = false)}
        role="img"
        aria-label="A gingerbread heart you can decorate"
      >
        <defs>
          <radialGradient id="gb" cx="0.4" cy="0.35" r="0.75">
            <stop offset="0" stopColor="#c07a44" />
            <stop offset="1" stopColor="#8a4e28" />
          </radialGradient>
          <clipPath id="heart">
            <path d="M100 178 C30 130 8 92 22 58 C36 26 80 24 100 56 C120 24 164 26 178 58 C192 92 170 130 100 178Z" />
          </clipPath>
        </defs>
        <path d="M100 178 C30 130 8 92 22 58 C36 26 80 24 100 56 C120 24 164 26 178 58 C192 92 170 130 100 178Z" fill="url(#gb)" />
        <path d="M100 166 C42 124 22 92 34 64 C46 38 82 38 100 66 C118 38 154 38 166 64 C178 92 158 124 100 166Z" fill="none" stroke="#F4F1E9" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" opacity="0.85" />
        <g clipPath="url(#heart)">
          {dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={d.s} fill={d.c} />
          ))}
        </g>
        <circle cx="100" cy="36" r="5" fill="none" stroke="#702E32" strokeWidth="2.5" />
      </svg>
      <div className="mt-4 flex items-center gap-3">
        {ICING.map((c) => (
          <button key={c} type="button" aria-label={`Icing colour ${c}`} onClick={() => setColor(c)} className={`cv-focus h-7 w-7 rounded-full border-2 transition ${color === c ? 'scale-110 border-gold' : 'border-transparent'}`} style={{ background: c }} />
        ))}
        <button type="button" className={`${btn} ml-2`} onClick={() => setDots([])}>
          Fresh biscuit
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Mulled wine: hold the mug to warm your hands                         */
/* ------------------------------------------------------------------ */

export function MulledWine() {
  const [warmth, setWarmth] = useState(0)
  const holding = useRef(false)
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (t: number) => {
      const dt = (t - last) / 1000
      last = t
      setWarmth((w) => Math.max(0, Math.min(1, w + (holding.current ? dt * 0.28 : -dt * 0.05))))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  const done = warmth >= 1
  const hold = (v: boolean) => () => (holding.current = v)
  return (
    <div className="flex flex-col items-center text-center">
      <p className="font-serif text-lg italic text-snow/75">Wrap your hands around the mug, and hold, until the cold lets go.</p>
      <button
        type="button"
        className="cv-focus cv-no-callout relative mt-6 h-56 w-56 touch-none select-none rounded-full"
        onPointerDown={hold(true)}
        onPointerUp={hold(false)}
        onPointerLeave={hold(false)}
        onPointerCancel={hold(false)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => e.key === ' ' && (holding.current = true)}
        onKeyUp={() => (holding.current = false)}
        aria-label="Hold to warm your hands"
      >
        <span className="absolute inset-0 rounded-full transition-[box-shadow] duration-300" style={{ boxShadow: `0 0 ${40 + warmth * 90}px ${warmth * 30}px rgba(255,150,80,${0.15 + warmth * 0.35})` }} />
        <svg viewBox="0 0 200 200" className="relative h-full w-full">
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${80 + i * 20} 70 q-10 -16 0 -32 q10 -16 0 -30`} stroke="#F4F1E9" strokeWidth="5" strokeLinecap="round" fill="none" opacity={0.15 + warmth * 0.6}>
              <animate attributeName="d" values={`M${80 + i * 20} 70 q-10 -16 0 -32 q10 -16 0 -30;M${80 + i * 20} 70 q10 -16 0 -32 q-10 -16 0 -30;M${80 + i * 20} 70 q-10 -16 0 -32 q10 -16 0 -30`} dur={`${2 + i * 0.4}s`} repeatCount="indefinite" />
            </path>
          ))}
          <path d="M55 80 h90 v70 q0 26 -26 26 h-38 q-26 0 -26 -26 Z" fill="#702E32" />
          <path d="M145 95 q28 0 28 24 q0 24 -28 24" stroke="#702E32" strokeWidth="11" fill="none" />
          <ellipse cx="100" cy="80" rx="45" ry="9" fill="#3a0e14" />
          <path d="M60 120 h80" stroke="#D6AD69" strokeWidth="3" opacity="0.8" />
          <circle cx="86" cy="80" r="6" fill="#e08a3a" opacity="0.9" />
          <path d="M108 77 l8 -4 l-2 7z" fill="#5a3a24" />
        </svg>
      </button>
      <div className="mt-5 h-1 w-48 overflow-hidden rounded-full bg-snow/10">
        <div className="h-full rounded-full bg-gradient-to-r from-[#c96a3a] to-gold" style={{ width: `${warmth * 100}%` }} />
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={done ? 'done' : 'hold'} className="mt-4 max-w-sm font-serif text-lg italic text-snow/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {done
            ? 'Warm all the way through. The stallkeeper whispers her secret: one bay leaf, never two.'
            : warmth > 0.05
              ? 'Cinnamon, clove, orange peel…'
              : 'Press and hold the mug.'}
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Roasted chestnuts: tap a chestnut, wait for the pop                  */
/* ------------------------------------------------------------------ */

type Nut = { id: number; state: 'raw' | 'roasting' | 'popped' }

export function Chestnuts() {
  const [nuts, setNuts] = useState<Nut[]>(() => Array.from({ length: 9 }, (_, i) => ({ id: i, state: 'raw' })))
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const roast = (id: number) => {
    setNuts((n) => n.map((x) => (x.id === id && x.state === 'raw' ? { ...x, state: 'roasting' } : x)))
    audio.sizzle(1.4)
    timers.current.push(
      window.setTimeout(() => {
        audio.pop()
        setNuts((n) => n.map((x) => (x.id === id ? { ...x, state: 'popped' } : x)))
      }, 1500 + Math.random() * 1200),
    )
  }
  const popped = nuts.filter((n) => n.state === 'popped').length
  return (
    <div className="flex flex-col items-center text-center">
      <p className="font-serif text-lg italic text-snow/75">Tap a chestnut to drop it in the pan. Listen for the pop.</p>
      <div className="relative mt-6 grid w-full max-w-[320px] grid-cols-3 gap-3 rounded-full bg-[radial-gradient(circle,#2a2a30_0%,#16161a_70%)] p-8 shadow-[0_20px_60px_-10px_rgba(255,110,40,0.35)]">
        {nuts.map((n) => (
          <button
            key={n.id}
            type="button"
            disabled={n.state !== 'raw'}
            onClick={() => roast(n.id)}
            className="cv-focus grid aspect-square place-items-center"
            aria-label={n.state === 'raw' ? 'Roast this chestnut' : n.state === 'roasting' ? 'Roasting' : 'Roasted'}
          >
            <motion.svg
              viewBox="0 0 40 40"
              className="w-full"
              animate={n.state === 'roasting' ? { x: [0, -1.5, 1.5, -1, 1, 0], rotate: [0, -3, 3, 0] } : n.state === 'popped' ? { scale: [1, 1.3, 1], y: [0, -10, 0] } : {}}
              transition={n.state === 'roasting' ? { repeat: Infinity, duration: 0.35 } : { duration: 0.45 }}
            >
              <path d="M20 6 C32 6 36 18 34 26 C32 34 8 34 6 26 C4 18 8 6 20 6Z" fill={n.state === 'raw' ? '#7a4426' : n.state === 'roasting' ? '#5a301c' : '#3a2014'} />
              <path d="M20 6 C26 8 28 14 27 18" stroke="#F4F1E9" strokeOpacity="0.25" strokeWidth="1.5" fill="none" />
              {n.state === 'popped' && <path d="M12 18 L20 26 L28 16 M20 26 L20 14" stroke="#f0d6a0" strokeWidth="2.5" strokeLinecap="round" fill="none" />}
              {n.state === 'roasting' && <circle cx="20" cy="22" r="18" fill="#ff7a2a" opacity="0.18" />}
            </motion.svg>
          </button>
        ))}
      </div>
      <p className="mt-6 font-serif text-lg italic text-snow/80">
        {popped === 9 ? 'A paper cone of nine, hot enough to warm your pockets. Enjoy!' : popped > 0 ? `${popped} roasted. Mind your fingers.` : 'The pan is hot.'}
      </p>
      {popped === 9 && (
        <button type="button" className={`${btn} mt-4`} onClick={() => setNuts((n) => n.map((x) => ({ ...x, state: 'raw' })))}>
          Another batch
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Glass baubles: blow your own, then hang it on the Great Tree          */
/* ------------------------------------------------------------------ */

const GLASS = ['#702E32', '#D6AD69', '#2b4c3d', '#6d86b8', '#e9dcc4', '#8a4a8a']
const PATTERNS: Bauble['pattern'][] = ['plain', 'band', 'stars', 'frost']

export function BaubleStall({ onHung }: { onHung: () => void }) {
  const [b, setB] = useState<Bauble>({ color: GLASS[0], accent: '#D6AD69', pattern: 'band' })
  const [hung, setHung] = useState(false)
  const hang = () => {
    useVillage.getState().hangBauble(b)
    ;[81, 86, 90].forEach((n, i) => window.setTimeout(() => audio.note(n, 0.04, 1.6), i * 110))
    setHung(true)
    onHung()
  }
  return (
    <div className="flex flex-col items-center text-center">
      <p className="font-serif text-lg italic text-snow/75">Blow a bauble of your own. When it’s ready, we’ll hang it on the Great Tree for you.</p>
      <svg viewBox="0 0 200 220" className="mt-4 w-48" role="img" aria-label="Your bauble">
        <defs>
          <radialGradient id="glass" cx="0.36" cy="0.32" r="0.75">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.25" stopColor={b.color} />
            <stop offset="1" stopColor="#000" stopOpacity="0.55" />
          </radialGradient>
          <clipPath id="ball">
            <circle cx="100" cy="125" r="72" />
          </clipPath>
        </defs>
        <line x1="100" y1="0" x2="100" y2="40" stroke="#D6AD69" strokeWidth="1.5" />
        <rect x="88" y="40" width="24" height="16" rx="3" fill="#b8913f" />
        <circle cx="100" cy="125" r="72" fill={b.color} />
        <g clipPath="url(#ball)">
          {b.pattern === 'band' && (
            <>
              <rect x="20" y="113" width="160" height="24" fill={b.accent} />
              <rect x="20" y="105" width="160" height="3" fill={b.accent} opacity="0.7" />
              <rect x="20" y="142" width="160" height="3" fill={b.accent} opacity="0.7" />
            </>
          )}
          {b.pattern === 'stars' &&
            Array.from({ length: 16 }, (_, i) => (
              <path key={i} transform={`translate(${40 + ((i * 37) % 120)} ${70 + ((i * 53) % 110)}) scale(0.6)`} d="M0 -10 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill={b.accent} />
            ))}
          {b.pattern === 'frost' &&
            Array.from({ length: 6 }, (_, i) => (
              <path key={i} transform={`rotate(${i * 60} 100 125)`} d="M100 125 V60 M100 80 l-10 -10 M100 80 l10 -10 M100 98 l-12 -12 M100 98 l12 -12" stroke="#fff" strokeOpacity="0.75" strokeWidth="2" fill="none" />
            ))}
        </g>
        <circle cx="100" cy="125" r="72" fill="url(#glass)" />
        <ellipse cx="74" cy="96" rx="16" ry="9" fill="#fff" opacity="0.45" transform="rotate(-35 74 96)" />
      </svg>
      <div className="mt-4 flex flex-wrap justify-center gap-2.5">
        {GLASS.map((c) => (
          <button key={c} type="button" aria-label={`Glass colour ${c}`} onClick={() => (setB({ ...b, color: c }), setHung(false))} className={`cv-focus h-7 w-7 rounded-full border-2 transition ${b.color === c ? 'scale-110 border-gold' : 'border-transparent'}`} style={{ background: c }} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {PATTERNS.map((p) => (
          <button key={p} type="button" aria-pressed={b.pattern === p} onClick={() => (setB({ ...b, pattern: p, accent: b.color === '#D6AD69' ? '#702E32' : '#D6AD69' }), setHung(false))} className="cv-chip cv-focus !px-3 !py-1.5 capitalize">
            {p}
          </button>
        ))}
      </div>
      <button type="button" className={`${btnSolid} mt-6`} onClick={hang} disabled={hung}>
        {hung ? 'Hanging on the Great Tree' : 'Hang it on the Great Tree'}
      </button>
      {hung && <p className="mt-3 font-serif text-lg italic text-snow/80">Find it on the tree when you step back into the square.</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Woollen mittens: knit a pair                                         */
/* ------------------------------------------------------------------ */

const YARN = ['#702E32', '#F4F1E9', '#2b4c3d', '#D6AD69', '#172536', '#8a5a3a']
const MOTIFS = ['Snowflake', 'Deer', 'Hearts', 'Stripes'] as const

function Mitten({ main, accent, motif, flip }: { main: string; accent: string; motif: (typeof MOTIFS)[number]; flip?: boolean }) {
  return (
    <svg viewBox="0 0 120 170" className="w-28" style={{ transform: flip ? 'scaleX(-1)' : undefined }} aria-hidden>
      <path d="M20 150 V60 Q20 14 58 14 Q96 14 96 60 V80 Q112 64 112 90 Q112 112 96 112 V150 Z" fill={main} />
      <rect x="16" y="140" width="84" height="26" rx="4" fill={accent} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={20 + i * 9} y="142" width="4" height="22" fill={main} opacity="0.5" />
      ))}
      {motif === 'Stripes' && [60, 80, 100, 120].map((y) => <rect key={y} x="20" y={y} width="76" height="7" fill={accent} />)}
      {motif === 'Hearts' &&
        [[42, 70], [72, 70], [57, 98], [42, 124], [72, 124]].map(([x, y], i) => (
          <path key={i} transform={`translate(${x} ${y}) scale(0.7)`} d="M0 8 C-12 0 -8 -10 0 -4 C8 -10 12 0 0 8Z" fill={accent} />
        ))}
      {motif === 'Snowflake' && (
        <g transform="translate(57 95)" stroke={accent} strokeWidth="3.5" strokeLinecap="round">
          {[0, 60, 120].map((a) => (
            <path key={a} transform={`rotate(${a})`} d="M0 -24 V24 M-7 -17 L0 -10 L7 -17 M-7 17 L0 10 L7 17" fill="none" />
          ))}
        </g>
      )}
      {motif === 'Deer' && (
        <path transform="translate(30 70)" d="M10 40 h30 l6 -12 v-10 l-6 -4 l4 -10 l-6 4 l-2 -8 l-2 10 l-6 0 v20 h-18 l-4 10 Z M14 40 v14 M38 40 v14" stroke={accent} strokeWidth="4" fill="none" strokeLinejoin="round" />
      )}
      <path d="M20 150 V60 Q20 14 58 14 Q96 14 96 60 V80 Q112 64 112 90 Q112 112 96 112 V150 Z" fill="none" stroke="#000" strokeOpacity="0.15" strokeWidth="2" strokeDasharray="2 3" />
    </svg>
  )
}

export function Mittens() {
  const [main, setMain] = useState(YARN[0])
  const [accent, setAccent] = useState(YARN[1])
  const [motif, setMotif] = useState<(typeof MOTIFS)[number]>('Snowflake')
  const swatch = (list: string[], value: string, set: (c: string) => void, label: string) => (
    <div className="flex items-center gap-2">
      <span className="w-14 text-left text-[10px] uppercase tracking-[0.18em] text-snow/50">{label}</span>
      {list.map((c) => (
        <button key={c} type="button" aria-label={`${label} ${c}`} onClick={() => set(c)} className={`cv-focus h-6 w-6 rounded-full border-2 transition ${value === c ? 'scale-110 border-gold' : 'border-transparent'}`} style={{ background: c }} />
      ))}
    </div>
  )
  return (
    <div className="flex flex-col items-center text-center">
      <p className="font-serif text-lg italic text-snow/75">Choose your yarn and a pattern. Oma Liesl knits them while you wait.</p>
      <div className="mt-5 flex items-end gap-2">
        <Mitten main={main} accent={accent} motif={motif} />
        <Mitten main={main} accent={accent} motif={motif} flip />
      </div>
      <div className="mt-5 space-y-2.5">
        {swatch(YARN, main, setMain, 'Yarn')}
        {swatch(YARN, accent, setAccent, 'Accent')}
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {MOTIFS.map((m) => (
          <button key={m} type="button" aria-pressed={motif === m} onClick={() => setMotif(m)} className="cv-chip cv-focus !px-3 !py-1.5">
            {m}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Candles: light one and make a wish                                    */
/* ------------------------------------------------------------------ */

export function Candles() {
  const [wish, setWish] = useState('')
  const [lit, setLit] = useState(false)
  const [sent, setSent] = useState<string | null>(null)
  const light = () => {
    setLit(true)
    audio.note(86, 0.03, 2.4)
    window.setTimeout(() => {
      setSent(wish.trim() || 'a quiet, happy Christmas')
      setWish('')
    }, 1600)
  }
  return (
    <div className="flex flex-col items-center text-center">
      <p className="font-serif text-lg italic text-snow/75">Light a beeswax candle and make a wish. The smoke carries it up past the chapel tower.</p>
      <div className="relative mt-6 h-52 w-28">
        <AnimatePresence>
          {sent && (
            <motion.p
              key={sent}
              className="pointer-events-none absolute -top-2 left-1/2 w-60 -translate-x-1/2 font-serif text-base italic text-gold"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: [0, 1, 1, 0], y: -120 }}
              transition={{ duration: 6, ease: 'easeOut' }}
              onAnimationComplete={() => setSent(null)}
            >
              {sent}
            </motion.p>
          )}
        </AnimatePresence>
        <svg viewBox="0 0 80 160" className="absolute inset-0 h-full w-full" aria-hidden>
          {lit && (
            <>
              <circle cx="40" cy="48" r="30" fill="#ffd69a" opacity="0.18" />
              <ellipse cx="40" cy="50" rx="6" ry="13" fill="#ffd69a">
                <animate attributeName="ry" values="13;15;12;13" dur="1.1s" repeatCount="indefinite" />
              </ellipse>
              <ellipse cx="40" cy="54" rx="3" ry="6" fill="#fff4d8" />
            </>
          )}
          <line x1="40" y1="62" x2="40" y2="72" stroke="#2a1d16" strokeWidth="2" />
          <rect x="24" y="70" width="32" height="80" rx="4" fill="#d6ad69" />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x="24" y={74 + i * 8} width="32" height="3" fill="#b8913f" opacity="0.6" />
          ))}
          <path d="M24 74 q4 8 6 0 q4 12 8 0 q4 6 8 0 q4 10 8 0 Z" fill="#e2c07e" />
          <ellipse cx="40" cy="152" rx="30" ry="6" fill="#49372C" />
        </svg>
      </div>
      <input
        className="cv-focus mt-6 w-full max-w-sm rounded-xl border border-snow/15 bg-black/25 px-4 py-3 text-center font-serif text-lg italic text-snow outline-none placeholder:text-snow/30 focus:border-gold/60"
        placeholder="I wish…"
        maxLength={80}
        value={wish}
        onChange={(e) => setWish(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && light()}
        aria-label="Your wish"
      />
      <button type="button" className={`${btnSolid} mt-4`} onClick={light}>
        {lit ? 'Make another wish' : 'Light the candle'}
      </button>
      <p className="mt-3 text-[11px] text-snow/40">Wishes aren’t saved anywhere. They’re just for the sky.</p>
    </div>
  )
}
