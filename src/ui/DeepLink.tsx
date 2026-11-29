import { useEffect, useRef } from 'react'
import { useVillage } from '../store/useVillage'
import { LOCATION_MAP, type LocationId } from '../data/locations'

/**
 * Links like `/?visit=post` (used by the Christmas postcard, movie and village
 * pages) take the visitor straight to that place once they enter the village.
 */
export function DeepLink() {
  const phase = useVillage((s) => s.phase)
  const target = useRef<LocationId | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const id = params.get('visit')
    if (id && id in LOCATION_MAP) target.current = id as LocationId
  }, [])

  useEffect(() => {
    if (phase !== 'explore' || !target.current) return
    const id = target.current
    target.current = null
    // tidy the address bar, keeping any postcard hash
    const url = new URL(window.location.href)
    url.searchParams.delete('visit')
    history.replaceState(null, '', url.pathname + url.search + url.hash)
    const t = window.setTimeout(() => useVillage.getState().focus(id), 600)
    return () => window.clearTimeout(t)
  }, [phase])

  return null
}
