import type { Film, Motif } from './films'

/** Original typographic posters for the Lumière's programme. */
function MotifArt({ motif, ink }: { motif: Motif; ink: string }) {
  const s = { fill: 'none', stroke: ink, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (motif) {
    case 'star':
      return <path d="M60 18l9 22 24 2-18 15 6 23-21-13-21 13 6-23-18-15 24-2z" {...s} />
    case 'bell':
      return (
        <g {...s}>
          <path d="M60 22c-14 0-22 12-22 28v14l-8 10h60l-8-10V50c0-16-8-28-22-28z" />
          <circle cx="60" cy="80" r="5" />
          <path d="M60 14v8" />
        </g>
      )
    case 'house':
      return (
        <g {...s}>
          <path d="M28 52L60 26l32 26v34H28z" />
          <path d="M52 86V66h16v20M38 58h10v10H38zM72 58h10v10H72z" />
          <path d="M76 36v-10h8v16" />
        </g>
      )
    case 'snowflake':
      return (
        <g {...s}>
          {[0, 60, 120].map((a) => (
            <path key={a} transform={`rotate(${a} 60 56)`} d="M60 22v68M52 30l8 8 8-8M52 82l8-8 8 8" />
          ))}
        </g>
      )
    case 'tree':
      return (
        <g {...s}>
          <path d="M60 18l26 34H72l20 26H28l20-26H34z" />
          <path d="M60 78v12" />
        </g>
      )
    case 'train':
      return (
        <g {...s}>
          <path d="M24 78h60V54H50V40H34v38" />
          <path d="M84 62h12v16H84M40 32v8" />
          <circle cx="40" cy="84" r="6" />
          <circle cx="70" cy="84" r="6" />
          <path d="M40 24c4-6 12-6 16 0" />
        </g>
      )
    case 'heart':
      return <path d="M60 86C30 66 22 50 30 38c8-12 24-10 30 2 6-12 22-14 30-2 8 12 0 28-30 48z" {...s} />
    case 'moon':
      return (
        <g {...s}>
          <path d="M72 24a32 32 0 1 0 14 52A26 26 0 0 1 72 24z" />
          <path d="M34 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        </g>
      )
    case 'gift':
      return (
        <g {...s}>
          <path d="M30 48h60v38H30zM26 38h68v10H26zM60 38v48" />
          <path d="M60 38c-6-14-22-14-18-4s18 4 18 4c6-14 22-14 18-4s-18 4-18 4" />
        </g>
      )
    case 'candle':
      return (
        <g {...s}>
          <path d="M48 48h24v40H48z" />
          <path d="M60 22c6 8 6 14 0 18-6-4-6-10 0-18z" />
          <path d="M60 40v8M38 88h44" />
        </g>
      )
    case 'ornament':
      return (
        <g {...s}>
          <circle cx="60" cy="60" r="26" />
          <path d="M54 28h12v6H54zM60 16v12M36 56c16 8 32 8 48 0" />
        </g>
      )
    case 'skyline':
      return (
        <g {...s}>
          <path d="M20 86h80M28 86V58l10-12 10 12v28M58 86V44l8-14 8 14v42M80 86V62h12v24" />
          <circle cx="86" cy="28" r="8" />
        </g>
      )
  }
}

export function Poster({ film, className = '' }: { film: Film; className?: string }) {
  return (
    <div
      className={`relative flex aspect-[2/3] flex-col items-center overflow-hidden rounded-[4px] px-[9%] pb-[8%] pt-[10%] text-center shadow-[0_18px_40px_-14px_rgba(0,0,0,0.8)] ${className}`}
      style={{ background: film.bg, color: film.ink, containerType: 'inline-size' }}
    >
      <div className="pointer-events-none absolute inset-[4%] border" style={{ borderColor: `${film.ink}55` }} />
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:6px_6px]" />
      <span className="relative uppercase" style={{ fontSize: '4.2cqi', letterSpacing: '0.3em', opacity: 0.75 }}>
        Lumière presents
      </span>
      <svg viewBox="0 0 120 104" className="relative mt-[10%] w-[62%]" aria-hidden>
        <MotifArt motif={film.motif} ink={film.ink} />
      </svg>
      <h4 className="relative mt-auto font-serif font-medium leading-[0.98]" style={{ fontSize: film.title.length > 22 ? '10.5cqi' : '13cqi' }}>
        {film.title}
      </h4>
      <span className="relative mt-[5%] uppercase" style={{ fontSize: '4.4cqi', letterSpacing: '0.32em', opacity: 0.8 }}>
        {film.year}
      </span>
    </div>
  )
}
