import { useMemo } from 'react'
import { rng } from '../../utils/random'
import type { DesignId, Postcard } from './postcard'

/** Illustrated postcard fronts, drawn as SVG in the village palette. */
export function PostcardFront({ design, className = '' }: { design: DesignId; className?: string }) {
  const stars = useMemo(() => {
    const r = rng(9)
    return Array.from({ length: 60 }, () => ({ x: r() * 600, y: r() * 200, s: 0.4 + r() * 1.3, o: 0.3 + r() * 0.7 }))
  }, [])
  return (
    <svg viewBox="0 0 600 400" className={className} role="img" aria-label={design}>
      <defs>
        <linearGradient id={`sky-${design}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={design === 'bauble' ? '#14291F' : '#0b1626'} />
          <stop offset="1" stopColor={design === 'bauble' ? '#0d1d16' : '#2b3e5c'} />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd69a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd69a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bauble" cx="0.38" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#f6dca2" />
          <stop offset="0.45" stopColor="#D6AD69" />
          <stop offset="1" stopColor="#6e5226" />
        </radialGradient>
      </defs>
      <rect width="600" height="400" fill={`url(#sky-${design})`} />
      {design !== 'bauble' && stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#f4f1e9" opacity={s.o} />)}

      {design === 'village' && (
        <g>
          <circle cx="480" cy="80" r="26" fill="#f4f1e9" opacity="0.9" />
          <path d="M0 300 Q150 270 300 290 T600 280 V400 H0z" fill="#dfe6f0" />
          {[[40, 220, 70, 80], [120, 240, 60, 60], [370, 230, 70, 70], [450, 210, 80, 90], [520, 245, 55, 55]].map(([x, y, w, h], i) => (
            <g key={i}>
              <rect x={x} y={y} width={w} height={h} fill={['#702E32', '#e9dcc4', '#2b4c3d', '#c59a5b', '#e9dcc4'][i]} />
              <path d={`M${x - 8} ${y} L${x + w / 2} ${y - h * 0.55} L${x + w + 8} ${y} Z`} fill="#2c2a2e" />
              <path d={`M${x - 8} ${y} L${x + w / 2} ${y - h * 0.55} L${x + w + 8} ${y} L${x + w + 2} ${y - 4} L${x + w / 2} ${y - h * 0.48} L${x - 2} ${y - 4} Z`} fill="#f4f1e9" />
              <rect x={x + w * 0.2} y={y + h * 0.25} width={w * 0.2} height={h * 0.22} fill="#ffd69a" />
              <rect x={x + w * 0.6} y={y + h * 0.25} width={w * 0.2} height={h * 0.22} fill="#ffd69a" />
            </g>
          ))}
          <circle cx="300" cy="200" r="70" fill="url(#glow)" />
          <path d="M300 120 L340 270 H260 Z" fill="#14291F" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <circle key={i} cx={285 + ((i * 37) % 30)} cy={160 + i * 12} r="2.2" fill="#ffd69a" />
          ))}
          <path d="M300 108l4 9 10 1-7.5 6.5 2 10-8.5-5-8.5 5 2-10L286 118l10-1z" fill="#D6AD69" />
        </g>
      )}

      {design === 'tree' && (
        <g>
          <circle cx="300" cy="200" r="190" fill="url(#glow)" opacity="0.6" />
          <path d="M0 330 Q300 300 600 330 V400 H0z" fill="#dfe6f0" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M300 ${70 + i * 45} L${380 + i * 18} ${150 + i * 45} H${220 - i * 18} Z`} fill={i % 2 ? '#1a3626' : '#14291F'} />
          ))}
          <path d="M240 160 Q300 190 350 150 M220 220 Q300 260 375 205 M205 280 Q300 320 395 265" fill="none" stroke="#702E32" strokeWidth="5" />
          {Array.from({ length: 40 }, (_, i) => (
            <circle key={i} cx={300 + Math.sin(i * 2.4) * (20 + i * 4)} cy={95 + i * 6} r="2.6" fill={i % 5 ? '#ffd69a' : '#ff9a7a'} />
          ))}
          <rect x="288" y="335" width="24" height="25" fill="#49372C" />
          <path d="M300 40l6 13 14 1.5-10.5 9.5 3 14L300 71l-12.5 7 3-14L280 54.5l14-1.5z" fill="#D6AD69" />
        </g>
      )}

      {design === 'pines' && (
        <g>
          <circle cx="160" cy="110" r="46" fill="#f4f1e9" />
          <circle cx="160" cy="110" r="90" fill="#f4f1e9" opacity="0.08" />
          <path d="M0 310 Q200 280 400 300 T600 290 V400 H0z" fill="#e7ecf3" />
          {Array.from({ length: 14 }, (_, i) => {
            const x = 20 + i * 43 + (i % 2) * 10
            const h = 110 + ((i * 53) % 70)
            const base = 320 - (i % 3) * 8
            return (
              <g key={i}>
                <path d={`M${x} ${base - h} L${x + h * 0.28} ${base} H${x - h * 0.28} Z`} fill={i % 2 ? '#14291F' : '#1a3626'} />
                <path d={`M${x} ${base - h} L${x + h * 0.12} ${base - h * 0.62} H${x - h * 0.12} Z`} fill="#f4f1e9" opacity="0.85" />
              </g>
            )
          })}
          <path d="M60 380 C200 360 360 395 560 370" stroke="#c6d0de" strokeWidth="2" fill="none" />
        </g>
      )}

      {design === 'bauble' && (
        <g>
          {Array.from({ length: 40 }, (_, i) => (
            <circle key={i} cx={(i * 97) % 600} cy={(i * 61) % 400} r={1 + (i % 3)} fill="#D6AD69" opacity="0.25" />
          ))}
          <line x1="300" y1="0" x2="300" y2="110" stroke="#D6AD69" strokeWidth="2" />
          <rect x="282" y="104" width="36" height="22" rx="3" fill="#b8913f" />
          <circle cx="300" cy="235" r="112" fill="url(#bauble)" />
          <path d="M196 220 Q300 250 404 220" stroke="#702E32" strokeWidth="10" fill="none" />
          <path d="M200 260 Q300 290 400 260" stroke="#f4f1e9" strokeWidth="3" fill="none" opacity="0.7" />
          <ellipse cx="262" cy="185" rx="26" ry="14" fill="#fff8e6" opacity="0.6" transform="rotate(-30 262 185)" />
          <path d="M120 360 Q300 330 480 360" stroke="#1a3626" strokeWidth="16" fill="none" strokeLinecap="round" />
          {[150, 210, 270, 330, 390, 450].map((x, i) => (
            <circle key={x} cx={x} cy={352 - Math.sin((i / 5) * Math.PI) * 12} r="5" fill={i % 2 ? '#702E32' : '#ffd69a'} />
          ))}
        </g>
      )}

      <text x="300" y="384" textAnchor="middle" fill={design === 'bauble' ? '#D6AD69' : '#172536'} opacity="0.85" style={{ font: 'italic 500 22px "Cormorant Garamond", Georgia, serif', letterSpacing: '0.08em' }}>
        Greetings from Christmasville
      </text>
      <rect x="8" y="8" width="584" height="384" fill="none" stroke="#F4F1E9" strokeOpacity="0.35" strokeWidth="1.5" />
    </svg>
  )
}

/** The written side: message, address lines, stamp and postmark. */
export function PostcardBack({ card }: { card: Postcard }) {
  return (
    <div
      className="relative grid h-full w-full grid-cols-[1.35fr_1fr] gap-4 p-[5%] text-[#3a2a20]"
      style={{ background: 'linear-gradient(150deg, #f7f0e1 0%, #ece0c6 100%)', containerType: 'inline-size' }}
    >
      <p className="overflow-hidden whitespace-pre-wrap break-words font-serif italic leading-snug" style={{ fontSize: 'clamp(12px, 3.6cqi, 22px)' }}>
        {card.message || <span className="opacity-40">Your message will appear here…</span>}
        {card.from && <span className="mt-3 block not-italic text-[#702E32]">— {card.from}</span>}
      </p>
      <div className="relative flex flex-col border-l border-[#3a2a20]/25 pl-4">
        <div className="ml-auto grid aspect-[4/5] w-[38%] place-items-center rounded-[2px] border-2 border-dashed border-[#702E32]/50 bg-[#702E32]/90 p-1">
          <svg viewBox="0 0 40 50" className="h-full w-full" aria-hidden>
            <rect width="40" height="50" fill="#14291F" />
            <path d="M20 10l9 24H11z" fill="#2b4c3d" />
            <path d="M20 6l1.5 3 3.3.4-2.4 2.2.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.2 3.3-.4z" fill="#D6AD69" />
            <text x="20" y="45" textAnchor="middle" fill="#F4F1E9" fontSize="6" fontFamily="serif">24</text>
          </svg>
        </div>
        <svg className="absolute right-[22%] top-[8%] w-[46%] opacity-60" viewBox="0 0 100 60" aria-hidden>
          <circle cx="30" cy="30" r="24" fill="none" stroke="#702E32" strokeWidth="2" />
          <text x="30" y="27" textAnchor="middle" fontSize="7" fill="#702E32" fontFamily="sans-serif" letterSpacing="1">CHRISTMAS</text>
          <text x="30" y="37" textAnchor="middle" fontSize="7" fill="#702E32" fontFamily="sans-serif" letterSpacing="1">VILLE</text>
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M56 ${18 + i * 8} q10 -5 20 0 t20 0`} fill="none" stroke="#702E32" strokeWidth="1.6" />
          ))}
        </svg>
        <div className="mt-auto space-y-3 pb-1">
          <p className="font-serif italic" style={{ fontSize: 'clamp(12px, 3.4cqi, 20px)' }}>
            {card.to ? `To ${card.to}` : <span className="opacity-40">To …</span>}
          </p>
          <div className="h-px bg-[#3a2a20]/30" />
          <div className="h-px bg-[#3a2a20]/30" />
          <p className="text-[9px] uppercase tracking-[0.2em] opacity-60">Somewhere it’s always Christmas</p>
        </div>
      </div>
    </div>
  )
}
