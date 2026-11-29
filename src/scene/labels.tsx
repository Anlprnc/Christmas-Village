import { useEffect } from 'react'
import { create } from 'zustand'

/**
 * Floating labels for things in a 3D scene, rendered as ordinary DOM outside
 * the canvas. A projector inside the canvas moves each label to its anchor every
 * frame (see LabelProjector). This file has no three.js import so the entry
 * bundle stays light. (drei's <Html> mounts a React root per label, which React 19 cannot
 * tear down cleanly while a canvas is unmounting.)
 */

export type LabelScope = 'village' | 'interior'

export interface LabelEntry {
  id: string
  scope: LabelScope
  position: [number, number, number]
  title: string
  kicker?: string
  hint?: string
  hover: boolean
  /** show only while hovered (village buildings) or always (interior hotspots) */
  always: boolean
}

interface LabelState {
  labels: Record<string, LabelEntry>
  put: (e: LabelEntry) => void
  patch: (id: string, p: Partial<LabelEntry>) => void
  remove: (id: string) => void
}

export const useLabels = create<LabelState>((set) => ({
  labels: {},
  put: (e) => set((s) => ({ labels: { ...s.labels, [e.id]: e } })),
  patch: (id, p) => set((s) => (s.labels[id] ? { labels: { ...s.labels, [id]: { ...s.labels[id], ...p } } } : s)),
  remove: (id) =>
    set((s) => {
      if (!s.labels[id]) return s
      const labels = { ...s.labels }
      delete labels[id]
      return { labels }
    }),
}))

/** DOM nodes of the rendered labels, keyed by label id. */
export const labelElements = new Map<string, HTMLElement>()

/** Register a label for as long as the calling component is mounted. */
export function useLabel(entry: Omit<LabelEntry, 'hover'> | null) {
  const key = entry ? JSON.stringify(entry) : null
  useEffect(() => {
    if (!entry) return
    useLabels.getState().put({ ...entry, hover: false })
    return () => useLabels.getState().remove(entry.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}

/** What happens when a label is tapped (touch devices), keyed by label id. */
export const labelActions = new Map<string, () => void>()

/** Interior camera requests: turn to face a point (set by the touch hotspot bar). */
export const useFaceRequest = create<{ point: [number, number, number] | null; nonce: number; face: (p: [number, number, number]) => void }>((set) => ({
  point: null,
  nonce: 0,
  face: (point) => set((s) => ({ point, nonce: s.nonce + 1 })),
}))

/**
 * Renders the labels of one scope. Place it over the canvas it belongs to, same size.
 * On touch devices (`touch`), village places show as small tappable name tags
 * while exploring, and interior hotspot labels can be tapped directly.
 */
export function LabelLayer({ scope, touch = false, showAll = false }: { scope: LabelScope; touch?: boolean; showAll?: boolean }) {
  const labels = useLabels((s) => s.labels)
  const tagMode = touch && scope === 'village' && showAll
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden={!touch}>
      {Object.values(labels)
        .filter((l) => l.scope === scope && (l.always || l.hover || tagMode))
        .map((l) => {
          const tappable = touch && (scope === 'interior' || tagMode)
          const onTap = tappable ? () => labelActions.get(l.id)?.() : undefined
          return (
            <div
              key={l.id}
              ref={(el) => {
                if (el) labelElements.set(l.id, el)
                else labelElements.delete(l.id)
              }}
              className="absolute left-0 top-0 will-change-transform"
              style={{ visibility: 'hidden' }}
              data-clamp={(tagMode && !l.hover) || (tappable && scope === 'interior') ? '1' : undefined}
            >
              {tagMode && !l.hover ? (
                <button type="button" onClick={onTap} className="cv-tag cv-focus pointer-events-auto mb-2" aria-label={`Visit ${l.title}`}>
                  <span className="cv-hotspot-dot !h-1.5 !w-1.5" aria-hidden />
                  {l.title}
                </button>
              ) : l.scope === 'village' ? (
                <div className="cv-label mb-5">
                  {l.kicker && <span className="cv-label-kicker">{l.kicker}</span>}
                  <span className="cv-label-name">{l.title}</span>
                  <span className="cv-label-hint">
                    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                      <circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" />
                      <circle cx="5" cy="5" r="1.6" fill="currentColor" />
                    </svg>
                    {l.hint ?? 'Visit'}
                  </span>
                </div>
              ) : tappable ? (
                <button type="button" onClick={onTap} className={`cv-hotspot cv-focus pointer-events-auto -m-2 p-2 ${l.hover ? 'is-hover' : ''}`}>
                  <span className="cv-hotspot-dot" aria-hidden />
                  <span className="cv-hotspot-text text-left">
                    {l.title}
                    {l.hint && <em>{l.hint}</em>}
                  </span>
                </button>
              ) : (
                <div className={`cv-hotspot ${l.hover ? 'is-hover' : ''}`}>
                  <span className="cv-hotspot-dot" />
                  <span className="cv-hotspot-text">
                    {l.title}
                    {l.hint && <em>{l.hint}</em>}
                  </span>
                </div>
              )}
            </div>
          )
        })}
    </div>
  )
}

/**
 * Touch devices: a swipeable row of everything you can interact with in a room.
 * Tapping one turns the view towards it and triggers it, so nothing hides off-screen.
 */
export function HotspotBar() {
  const labels = useLabels((s) => s.labels)
  const list = Object.values(labels).filter((l) => l.scope === 'interior')
  if (!list.length) return null
  return (
    <div className="cv-scroll pointer-events-auto absolute inset-x-0 bottom-0 z-10 flex gap-2 overflow-x-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 [scrollbar-width:none]">
      {list.map((l) => (
        <button
          key={l.id}
          type="button"
          className="cv-chip cv-focus shrink-0"
          onClick={() => {
            useFaceRequest.getState().face(l.position)
            labelActions.get(l.id)?.()
          }}
        >
          {l.title}
        </button>
      ))}
    </div>
  )
}
