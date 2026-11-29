import { useSyncExternalStore } from 'react'

const QUERY = '(hover: none) and (pointer: coarse)'

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

/** True on phones and tablets (no hover, coarse pointer); follows device emulation changes live. */
export function useTouchUI() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}
