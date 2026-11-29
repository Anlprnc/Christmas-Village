import { useEffect, useRef } from 'react'

/** Lightweight 2D snowfall for the title screen. */
export function SnowCanvas({ reduced, count = 180, className = 'pointer-events-none absolute inset-0 h-full w-full' }: { reduced: boolean; count?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let raf = 0
    const dpr = Math.min(window.devicePixelRatio, 2)
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() < 0.85 ? 0.6 + Math.random() * 1.2 : 1.8 + Math.random() * 1.6,
      s: 0.15 + Math.random() * 0.35,
      p: Math.random() * Math.PI * 2,
    }))
    const resize = () => {
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
    }
    resize()
    window.addEventListener('resize', resize)
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)
      for (const f of flakes) {
        f.y += (f.s * dt * (reduced ? 0.3 : 1) * (1 + f.r * 0.3)) / 6
        f.x += Math.sin(now / 1800 + f.p) * 0.00015
        if (f.y > 1.02) {
          f.y = -0.02
          f.x = Math.random()
        }
        const a = 0.25 + f.r * 0.18
        ctx.beginPath()
        ctx.fillStyle = `rgba(244,241,233,${Math.min(a, 0.85)})`
        ctx.arc(f.x * w, f.y * h, f.r * dpr, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [reduced, count])
  return <canvas ref={ref} className={className} aria-hidden />
}

