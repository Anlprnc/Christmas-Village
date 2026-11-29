import { StarMark } from './icons'

/** Shown when WebGL is unavailable: a quiet, static postcard of the village. */
export function Fallback() {
  return (
    <main
      className="flex min-h-full flex-col items-center justify-center px-6 py-16 text-center"
      style={{ background: 'radial-gradient(120% 80% at 50% 110%, #283a56 0%, #0b1422 60%, #070d17 100%)' }}
    >
      <StarMark width={44} height={44} className="mb-6 text-gold" />
      <h1 className="font-serif tracking-[0.16em] text-snow" style={{ fontSize: 'clamp(1.6rem, 7.2vw, 3.75rem)' }}>CHRISTMASVILLE</h1>
      <div className="my-6 h-px w-24 bg-gradient-to-r from-transparent via-gold/70 to-transparent" />
      <p className="font-serif text-2xl italic text-snow/80">Somewhere in the world, it’s always Christmas.</p>
      <p className="mt-10 max-w-md text-sm leading-relaxed text-snow/55">
        The village is lit with 3D graphics your browser can’t display right now. Try a recent version of Chrome,
        Safari, Firefox or Edge with hardware acceleration turned on, and the lamps will be waiting.
      </p>
    </main>
  )
}
