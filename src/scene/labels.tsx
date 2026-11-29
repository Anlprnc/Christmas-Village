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

/** Renders the labels of one scope. Place it over the canvas it belongs to, same size. */
export function LabelLayer({ scope }: { scope: LabelScope }) {
  const labels = useLabels((s) => s.labels)
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Object.values(labels)
        .filter((l) => l.scope === scope && (l.always || l.hover))
        .map((l) => (
          <div
            key={l.id}
            ref={(el) => {
              if (el) labelElements.set(l.id, el)
              else labelElements.delete(l.id)
            }}
            className="absolute left-0 top-0 will-change-transform"
            style={{ visibility: 'hidden' }}
          >
            {l.scope === 'village' ? (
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
        ))}
    </div>
  )
}
