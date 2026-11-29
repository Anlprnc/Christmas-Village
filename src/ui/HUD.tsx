import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useVillage, type TimeMode } from '../store/useVillage'
import { LOCATION_MAP, LOCATIONS } from '../data/locations'
import { audio } from '../audio/AudioEngine'
import { SecretTally } from './SecretToast'
import { useTouchUI } from '../utils/useTouchUI'
import { useConsent } from '../analytics/Consent'
import { analyticsConfigured, setConsent } from '../analytics/analytics'
import { Compass, Gear, Moon, Snowflake, Sound, StarMark, Sun, Sunset, Wind } from './icons'

const ease = [0.22, 0.7, 0.2, 1] as const

function Popover({ open, children, label }: { open: boolean; children: ReactNode; label: string }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label={label}
          className="cv-sheet absolute right-0 top-[52px] w-64 max-w-[calc(100vw-2rem)] rounded-2xl p-4"
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.25, ease }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="cv-focus flex w-full items-center justify-between gap-3 rounded-lg py-2 text-left"
    >
      <span>
        <span className="block text-[13px] text-snow/90">{label}</span>
        {hint && <span className="block text-[11px] text-snow/45">{hint}</span>}
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors duration-300 ${on ? 'bg-gold/80' : 'bg-snow/15'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-snow shadow transition-transform duration-300 ${on ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
      </span>
    </button>
  )
}

function SoundControl({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const { musicOn, ambientOn, volume, setMusicOn, setAmbientOn, setVolume, audioStarted } = useVillage()
  const muted = !audioStarted || volume === 0 || (!musicOn && !ambientOn)
  return (
    <div className="relative">
      <button
        type="button"
        className="cv-icon-btn cv-focus"
        aria-label="Sound settings"
        aria-expanded={open}
        onClick={() => {
          if (!audio.started) {
            audio.start()
            useVillage.getState().setAudioStarted(true)
          }
          setOpen(!open)
        }}
      >
        <Sound muted={muted} />
      </button>
      <Popover open={open} label="Sound">
        <p className="mb-2 font-serif text-lg text-snow">Sound</p>
        <Toggle on={musicOn} onChange={setMusicOn} label="Music" hint="A quiet music box" />
        <Toggle on={ambientOn} onChange={setAmbientOn} label="Ambience" hint="Wind, snow, distant bells" />
        <label className="mt-3 block">
          <span className="mb-2 flex justify-between text-[11px] uppercase tracking-[0.16em] text-snow/50">
            <span>Volume</span>
            <span>{Math.round(volume * 100)}</span>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="cv-range w-full"
            aria-label="Volume"
          />
        </label>
      </Popover>
    </div>
  )
}

const MODES: { id: TimeMode; label: string; Icon: typeof Sun }[] = [
  { id: 'morning', label: 'Winter morning', Icon: Sun },
  { id: 'sunset', label: 'Christmas sunset', Icon: Sunset },
  { id: 'night', label: 'Magical Christmas night', Icon: Moon },
]

function TimeSelector() {
  const time = useVillage((s) => s.time)
  const setTime = useVillage((s) => s.setTime)
  return (
    <div role="radiogroup" aria-label="Time of day" className="flex items-center gap-0.5">
      {MODES.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={time === id}
          aria-pressed={time === id}
          aria-label={label}
          title={label}
          onClick={() => setTime(id)}
          className="cv-icon-btn cv-focus"
        >
          <Icon />
        </button>
      ))}
    </div>
  )
}

function Settings({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const { reducedMotion, setReducedMotion, quality, setQuality } = useVillage()
  const consent = useConsent()
  return (
    <div className="relative">
      <button type="button" className="cv-icon-btn cv-focus" aria-label="Settings" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Gear />
      </button>
      <Popover open={open} label="Settings">
        <p className="mb-2 font-serif text-lg text-snow">Settings</p>
        <Toggle on={reducedMotion} onChange={setReducedMotion} label="Reduced motion" hint="Calmer snow, shorter camera moves" />
        <Toggle on={quality === 'high'} onChange={(v) => setQuality(v ? 'high' : 'low')} label="High quality" hint="Shadows, glow and denser snowfall" />
        {analyticsConfigured && (
          <Toggle on={consent === 'granted'} onChange={(v) => setConsent(v ? 'granted' : 'denied')} label="Count my visit" hint="Anonymous visitor counts (Google Analytics)" />
        )}
      </Popover>
    </div>
  )
}

/** Every place in the village, reachable without a mouse. */
function Places({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const focused = useVillage((s) => s.focused)
  return (
    <div className="relative">
      <button type="button" className="cv-icon-btn cv-focus" aria-label="Places in the village" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Compass />
      </button>
      <Popover open={open} label="Places in the village">
        <p className="mb-2 font-serif text-lg text-snow">Places</p>
        <ul className="-mx-2 space-y-0.5">
          {LOCATIONS.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                aria-current={focused === l.id ? 'location' : undefined}
                onClick={() => {
                  setOpen(false)
                  audio.select(l.id)
                  useVillage.getState().focus(l.id)
                }}
                className="cv-focus group flex w-full items-baseline justify-between gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-gold/10"
              >
                <span className={`font-serif text-[17px] ${focused === l.id ? 'text-gold' : 'text-snow/90 group-hover:text-gold'}`}>{l.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-snow/10 pt-3 text-[11px] leading-relaxed text-snow/55">
          Keyboard: ← → to look around, ↑ ↓ to zoom, Esc to return.
        </p>
      </Popover>
    </div>
  )
}

function TopBar() {
  const [open, setOpen] = useState<'sound' | 'settings' | 'places' | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', esc)
    }
  }, [])
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-6">
      <button
        type="button"
        onClick={() => useVillage.getState().clearFocus()}
        className="cv-focus pointer-events-auto flex items-center gap-3 rounded-full py-1 pr-3 text-snow"
        aria-label="Christmasville — return to the village"
      >
        <StarMark width={26} height={26} className="text-gold" />
        <span className="font-serif text-[19px] font-medium tracking-[0.22em] max-[520px]:sr-only sm:text-[22px]">CHRISTMASVILLE</span>
      </button>
      <div ref={ref} className="cv-glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1">
        <SoundControl open={open === 'sound'} setOpen={(v) => setOpen(v ? 'sound' : null)} />
        <span className="mx-1 h-5 w-px bg-snow/15" aria-hidden />
        <TimeSelector />
        <span className="mx-1 h-5 w-px bg-snow/15" aria-hidden />
        <Places open={open === 'places'} setOpen={(v) => setOpen(v ? 'places' : null)} />
        <Settings open={open === 'settings'} setOpen={(v) => setOpen(v ? 'settings' : null)} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

const CONDITIONS = ['Light snowfall', 'Gentle snow', 'Soft flurries', 'Snowing quietly']
const DIRS = ['N', 'NE', 'NW', 'E']

function Weather({ compact = false }: { compact?: boolean }) {
  const time = useVillage((s) => s.time)
  const [w, setW] = useState({ temp: -6, wind: 8, cond: 0, dir: 1 })
  useEffect(() => {
    const id = window.setInterval(() => {
      setW((p) => ({
        temp: Math.max(-11, Math.min(-2, p.temp + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.4 ? 1 : 0))),
        wind: Math.max(3, Math.min(16, p.wind + Math.round((Math.random() - 0.5) * 4))),
        cond: Math.random() < 0.2 ? Math.floor(Math.random() * CONDITIONS.length) : p.cond,
        dir: Math.random() < 0.1 ? Math.floor(Math.random() * DIRS.length) : p.dir,
      }))
    }, 9000)
    return () => window.clearInterval(id)
  }, [])
  const offset = time === 'morning' ? 2 : time === 'sunset' ? 0 : -1
  const label = time === 'morning' ? 'Christmas Eve · morning' : time === 'sunset' ? 'Christmas Eve · dusk' : 'Christmas Eve · night'
  return (
    <div className="cv-glass pointer-events-auto flex items-center gap-3 rounded-2xl py-2.5 pl-3 pr-4" aria-label="Village weather">
      <Snowflake width={22} height={22} className="text-gold/90 motion-safe:animate-[spin_24s_linear_infinite]" />
      <div className="leading-tight">
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-xl text-snow">{w.temp + offset}°</span>
          <span className="text-[12px] text-snow/75">{CONDITIONS[w.cond]}</span>
        </div>
        <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-snow/45 ${compact ? 'hidden' : ''}`}>
          <Wind width={11} height={11} />
          {w.wind} km/h {DIRS[w.dir]} · {label}
        </div>
      </div>
    </div>
  )
}

/** Phones & tablets: every place one thumb-tap away, in a swipeable row at the bottom. */
function PlacesBar() {
  return (
    <nav
      aria-label="Places in the village"
      className="cv-ui cv-scroll pointer-events-auto fixed inset-x-0 bottom-0 z-20 flex gap-2 overflow-x-auto px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-2 [scrollbar-width:none] [mask-image:linear-gradient(90deg,transparent,#000_16px,#000_calc(100%-16px),transparent)]"
    >
      {LOCATIONS.map((l) => (
        <button
          key={l.id}
          type="button"
          className="cv-chip cv-focus shrink-0 !font-serif !text-[15px] !normal-case !tracking-normal"
          onClick={() => {
            audio.select(l.id)
            useVillage.getState().focus(l.id)
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_6px_rgba(214,173,105,0.9)]" aria-hidden />
          {l.name}
        </button>
      ))}
    </nav>
  )
}

function Hint() {
  const hovered = useVillage((s) => s.hovered)
  const focused = useVillage((s) => s.focused)
  const [showIntroHint, setShowIntroHint] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setShowIntroHint(false), 14000)
    return () => window.clearTimeout(t)
  }, [])
  const touch = useTouchUI()
  let text: string | null = null
  if (focused) text = null
  else if (hovered) text = `${touch ? 'Tap' : 'Click'} to visit ${LOCATION_MAP[hovered].name}`
  else if (showIntroHint)
    text = touch ? 'Drag to look around · Pinch to zoom · Tap a place to visit' : 'Drag to look around · Scroll to zoom · Click a building to visit'
  return (
    <div className="cv-ui pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-7">
      <AnimatePresence mode="wait">
        {text && (
          <motion.p
            key={text}
            className={`rounded-full bg-black/25 px-4 py-2 text-center text-[11px] uppercase tracking-[0.2em] text-snow/70 backdrop-blur-sm ${touch ? 'mb-[8.25rem]' : 'max-sm:mb-20'}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.4, ease }}
          >
            {text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

export function HUD() {
  const phase = useVillage((s) => s.phase)
  const focused = useVillage((s) => s.focused)
  const inside = useVillage((s) => s.inside)
  const touch = useTouchUI()
  return (
    <AnimatePresence>
      {phase === 'explore' && (
        <motion.div key="hud" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4, ease }}>
          <div className={`cv-ui transition-opacity duration-700 ${inside ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
            <TopBar />
          </div>
          <Hint />
          {touch && !focused && <PlacesBar />}
          <div
            className={`cv-ui pointer-events-none fixed left-0 z-10 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] transition-opacity duration-700 sm:p-6 ${touch ? 'bottom-[3.6rem] !pb-2' : 'bottom-0'} ${focused ? 'opacity-0' : 'opacity-100'}`}
          >
            <div className="flex items-end gap-2">
              <Weather compact={touch} />
              <SecretTally />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
