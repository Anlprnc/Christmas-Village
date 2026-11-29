import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useVillage } from '../store/useVillage'
import { EXPERIENCES } from '../locations/registry'
import { useTouchUI } from '../utils/useTouchUI'
import { Eye } from './icons'

/**
 * One small button that hides every other button and panel, for simply looking
 * at the scene; press again (or H) to bring them back. Anything marked `cv-ui`
 * fades out. Offered only where there is a 3D view to enjoy.
 */
export function UiToggle() {
  const hidden = useVillage((s) => s.uiHidden)
  const setHidden = useVillage((s) => s.setUiHidden)
  const available = useVillage((s) => s.phase === 'explore' && (!s.inside || !!(s.focused && EXPERIENCES[s.focused]?.canHideUI)))
  const touch = useTouchUI()
  const inside = useVillage((s) => s.inside)

  // the page-level switch every `cv-ui` element listens to
  useEffect(() => {
    document.documentElement.classList.toggle('cv-ui-hidden', hidden && available)
  }, [hidden, available])

  // never leave the interface hidden somewhere the toggle isn't offered
  useEffect(() => {
    if (!available && hidden) setHidden(false)
  }, [available, hidden, setHidden])

  useEffect(() => {
    if (!available) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest('input, textarea, select, [contenteditable="true"]')) return
      if (e.key === 'h' || e.key === 'H') setHidden(!useVillage.getState().uiHidden)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [available, setHidden])

  const label = hidden ? 'Show the interface' : 'Hide the interface'
  return (
    <AnimatePresence>
      {available && (
        <motion.button
          key="ui-toggle"
          type="button"
          onClick={() => setHidden(!hidden)}
          aria-pressed={hidden}
          aria-label={`${label} (H)`}
          title={`${label} (H)`}
          className={`cv-icon-btn cv-focus fixed z-50 border border-snow/15 bg-[rgba(12,20,32,0.55)] backdrop-blur-md transition-opacity ${
            !touch
              ? 'bottom-6 right-6'
              : inside
                ? // phones inside a location: beside the back button, clear of the bottom controls
                  'right-[4.6rem] top-[max(1.25rem,env(safe-area-inset-top))]'
                : // phones in the village: just above the row of places
                  'bottom-[max(4.9rem,calc(env(safe-area-inset-bottom)+4.3rem))] right-4'
          } ${hidden ? 'opacity-55 hover:opacity-100' : 'opacity-100'}`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: hidden ? 0.55 : 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.35 }}
        >
          <Eye off={!hidden} />
        </motion.button>
      )}
    </AnimatePresence>
  )
}
