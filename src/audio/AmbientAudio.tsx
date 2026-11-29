import { useEffect } from 'react'
import { useVillage } from '../store/useVillage'
import { audio } from './AudioEngine'

/** Keeps the audio engine in sync with the sound settings in the store. */
export function AmbientAudio() {
  const musicOn = useVillage((s) => s.musicOn)
  const ambientOn = useVillage((s) => s.ambientOn)
  const volume = useVillage((s) => s.volume)
  const started = useVillage((s) => s.audioStarted)

  useEffect(() => audio.setMusic(musicOn), [musicOn, started])
  useEffect(() => audio.setAmbient(ambientOn), [ambientOn, started])
  useEffect(() => audio.setVolume(volume), [volume, started])

  // the chapel clock strikes the real hour
  useEffect(() => {
    if (!started) return
    let lastHour = new Date().getHours()
    const id = window.setInterval(() => {
      const d = new Date()
      if (d.getHours() !== lastHour && d.getMinutes() === 0) {
        lastHour = d.getHours()
        audio.strikeHour(lastHour % 12 || 12)
      }
    }, 15000)
    return () => window.clearInterval(id)
  }, [started])

  // pause everything while the tab is hidden
  useEffect(() => {
    const onVis = () => {
      if (!audio.ctx) return
      if (document.hidden) void audio.ctx.suspend()
      else void audio.ctx.resume()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])
  return null
}
