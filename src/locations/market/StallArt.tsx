export type StallKind = 'gingerbread' | 'wine' | 'chestnuts' | 'baubles' | 'mittens' | 'candles'

/** A wooden market stall, drawn in SVG, with goods that match what it sells. */
export function StallArt({ kind, roof, lit }: { kind: StallKind; roof: string; lit: boolean }) {
  return (
    <svg viewBox="0 0 240 230" className="h-full w-full overflow-visible" aria-hidden>
      <defs>
        <radialGradient id={`lamp-${kind}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd69a" stopOpacity={lit ? 0.75 : 0.45} />
          <stop offset="1" stopColor="#ffd69a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="booth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a2a20" />
          <stop offset="1" stopColor="#24180f" />
        </linearGradient>
      </defs>
      {/* warm glow from inside */}
      <ellipse cx="120" cy="120" rx="120" ry="80" fill={`url(#lamp-${kind})`} />
      {/* booth */}
      <rect x="32" y="70" width="176" height="110" fill="url(#booth)" />
      <rect x="32" y="70" width="8" height="140" fill="#49372C" />
      <rect x="200" y="70" width="8" height="140" fill="#49372C" />
      {/* roof with snow & scalloped valance */}
      <path d="M14 76 L120 22 L226 76 Z" fill={roof} />
      <path d="M14 76 L120 22 L226 76 L218 72 L120 30 L22 72 Z" fill="#000" opacity="0.18" />
      <path d="M10 78 L120 18 L230 78 L222 70 Q170 46 120 26 Q70 46 18 70 Z" fill="#F4F1E9" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${24 + i * 21.5} 76 a10.75 10 0 0 0 21.5 0 Z`} fill={i % 2 ? '#F4F1E9' : roof} />
      ))}
      {/* sign */}
      <rect x="82" y="40" width="76" height="22" rx="3" fill="#2a1d16" stroke="#D6AD69" strokeWidth="1" />
      {/* lantern */}
      <line x1="120" y1="86" x2="120" y2="96" stroke="#1c1d22" strokeWidth="2" />
      <rect x="113" y="96" width="14" height="18" rx="2" fill="#ffd69a" />
      <circle cx="120" cy="105" r="16" fill="#ffd69a" opacity={lit ? 0.35 : 0.18} />
      {/* fairy lights along the eave */}
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={24 + i * 17.5} cy={82 + Math.sin((i / 11) * Math.PI) * 6} r="2.2" fill={i % 3 ? '#ffd69a' : '#ff9a7a'}>
          <animate attributeName="opacity" values="1;0.45;1" dur={`${1.8 + (i % 4) * 0.4}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {/* goods */}
      <Goods kind={kind} />
      {/* counter */}
      <rect x="26" y="168" width="188" height="14" fill="#7a5a43" />
      <rect x="32" y="182" width="176" height="28" fill="#5a4031" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={40 + i * 24} y="186" width="18" height="20" fill="#49372C" opacity="0.6" />
      ))}
      <path d="M26 168 Q120 160 214 168 L214 166 Q120 156 26 166 Z" fill="#F4F1E9" opacity="0.8" />
    </svg>
  )
}

function Goods({ kind }: { kind: StallKind }) {
  switch (kind) {
    case 'gingerbread':
      return (
        <g>
          {[60, 100, 140, 180].map((x, i) => (
            <g key={x} transform={`translate(${x} ${148 - (i % 2) * 6})`}>
              <path d="M0 6 C-14 -8 -6 -20 0 -10 C6 -20 14 -8 0 6Z" fill="#9a5a32" transform="scale(1.4)" />
              <path d="M0 2 C-9 -6 -4 -14 0 -7 C4 -14 9 -6 0 2Z" fill="none" stroke="#F4F1E9" strokeWidth="1.2" transform="scale(1.4)" />
            </g>
          ))}
          {[78, 120, 162].map((x) => (
            <g key={x} transform={`translate(${x} 120)`}>
              <circle r="9" fill="#9a5a32" />
              <circle r="6" fill="none" stroke="#F4F1E9" strokeDasharray="2 2" />
            </g>
          ))}
        </g>
      )
    case 'wine':
      return (
        <g>
          <ellipse cx="80" cy="150" rx="26" ry="8" fill="#2a1d16" />
          <rect x="54" y="122" width="52" height="30" rx="4" fill="#b8773e" />
          <ellipse cx="80" cy="122" rx="26" ry="7" fill="#5a141a" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${70 + i * 10} 112 q-6 -10 0 -20 q6 -10 0 -18`} stroke="#F4F1E9" strokeOpacity="0.35" strokeWidth="2.5" fill="none">
              <animate attributeName="stroke-opacity" values="0.1;0.45;0.1" dur={`${2.4 + i * 0.5}s`} repeatCount="indefinite" />
            </path>
          ))}
          {[130, 152, 174].map((x, i) => (
            <g key={x}>
              <rect x={x} y={142} width="16" height="22" rx="2" fill={i % 2 ? '#702E32' : '#e9dcc4'} />
              <path d={`M${x + 16} 148 a6 6 0 0 1 0 10`} stroke={i % 2 ? '#702E32' : '#e9dcc4'} strokeWidth="3" fill="none" />
            </g>
          ))}
        </g>
      )
    case 'chestnuts':
      return (
        <g>
          <ellipse cx="120" cy="150" rx="56" ry="12" fill="#1c1d22" />
          <ellipse cx="120" cy="146" rx="52" ry="9" fill="#2a2a30" />
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse key={i} cx={78 + (i % 7) * 14} cy={142 + Math.floor(i / 7) * 5} rx="6" ry="4.5" fill={i % 3 ? '#6a3a24' : '#8a5030'} />
          ))}
          <ellipse cx="120" cy="164" rx="40" ry="5" fill="#ff7a2a" opacity="0.6" />
          {[0, 1].map((i) => (
            <path key={i} d={`M${105 + i * 30} 130 q-5 -12 0 -24`} stroke="#F4F1E9" strokeOpacity="0.3" strokeWidth="3" fill="none" />
          ))}
        </g>
      )
    case 'baubles':
      return (
        <g>
          {[['#702E32', 58, 112], ['#D6AD69', 88, 124], ['#2b4c3d', 118, 110], ['#9fb7d6', 148, 126], ['#D6AD69', 178, 112], ['#702E32', 104, 148], ['#e9dcc4', 136, 150]].map(([c, x, y], i) => (
            <g key={i}>
              <line x1={x as number} y1="88" x2={x as number} y2={(y as number) - 12} stroke="#D6AD69" strokeOpacity="0.6" />
              <circle cx={x as number} cy={y as number} r="11" fill={c as string} />
              <circle cx={(x as number) - 3.5} cy={(y as number) - 4} r="3" fill="#fff" opacity="0.55" />
            </g>
          ))}
        </g>
      )
    case 'mittens':
      return (
        <g>
          <line x1="44" y1="100" x2="196" y2="100" stroke="#D6AD69" strokeOpacity="0.5" />
          {[['#702E32', 60], ['#F4F1E9', 92], ['#2b4c3d', 124], ['#D6AD69', 156], ['#172536', 186]].map(([c, x], i) => (
            <g key={i} transform={`translate(${x} ${104 + (i % 2) * 6}) rotate(${i % 2 ? 6 : -6})`}>
              <path d="M-9 0 h18 v18 q0 14 -9 14 q-9 0 -9 -14 Z M9 10 q8 -2 8 6 q0 6 -6 6" fill={c as string} stroke="#000" strokeOpacity="0.15" />
              <rect x="-9" y="0" width="18" height="5" fill="#F4F1E9" opacity="0.8" />
            </g>
          ))}
          {[70, 110, 150].map((x) => (
            <path key={x} d={`M${x} 160 q20 -14 40 0 v6 h-40Z`} fill={x === 110 ? '#702E32' : '#2b4c3d'} />
          ))}
        </g>
      )
    case 'candles':
      return (
        <g>
          {[[64, 26], [86, 40], [108, 30], [132, 46], [156, 34], [178, 24]].map(([x, h], i) => (
            <g key={i}>
              <rect x={x - 6} y={166 - h} width="12" height={h} rx="2" fill={i % 2 ? '#efe4cc' : '#d6ad69'} />
              <ellipse cx={x} cy={166 - h - 6} rx="3.2" ry="6" fill="#ffd69a">
                <animate attributeName="ry" values="6;7;5.5;6" dur={`${0.9 + i * 0.13}s`} repeatCount="indefinite" />
              </ellipse>
              <circle cx={x} cy={166 - h - 6} r="12" fill="#ffd69a" opacity="0.18" />
            </g>
          ))}
        </g>
      )
  }
}
