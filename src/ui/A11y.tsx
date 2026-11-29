import { useEffect, useState } from 'react'
import { useVillage } from '../store/useVillage'
import { LOCATION_MAP } from '../data/locations'
import { EXPERIENCES } from '../locations/registry'

/** the title written in index.html, captured before anything changes it */
const HOME_TITLE = typeof document !== 'undefined' ? document.title : 'Christmasville'

const TIME_NAMES = { morning: 'Winter morning', sunset: 'Christmas sunset', night: 'Magical Christmas night' }

/**
 * Narrates the journey for screen-reader users (the 3D world itself is silent to
 * them) and keeps the tab title in step with where the visitor is.
 */
export function LiveAnnouncer() {
  const phase = useVillage((s) => s.phase)
  const focused = useVillage((s) => s.focused)
  const arrived = useVillage((s) => s.arrived)
  const inside = useVillage((s) => s.inside)
  const time = useVillage((s) => s.time)
  const [msg, setMsg] = useState('')
  const [timeMounted, setTimeMounted] = useState(false)

  useEffect(() => {
    if (phase === 'explore' && !focused) setMsg('You are in the town square of Christmasville. Use the Places menu to visit a building, or the arrow keys to look around.')
  }, [phase, focused])

  useEffect(() => {
    if (!focused || !arrived) return
    const l = LOCATION_MAP[focused]
    const exp = EXPERIENCES[focused]
    setMsg(inside ? `You are inside ${l.name}.` : `Arrived at ${l.name}. ${l.description}${exp ? ` Choose “${exp.cta}” to go in.` : ''}`)
  }, [focused, arrived, inside])

  useEffect(() => {
    if (!timeMounted) {
      setTimeMounted(true)
      return
    }
    setMsg(`The village changes to ${TIME_NAMES[time]}.`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time])

  useEffect(() => {
    // in the square, keep the page's full (search-friendly) title from index.html
    document.title = focused ? `${LOCATION_MAP[focused].name} · Christmasville` : HOME_TITLE
  }, [focused])

  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {msg}
    </div>
  )
}
