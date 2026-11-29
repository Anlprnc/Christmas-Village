import { create } from 'zustand'
import type { LocationId } from '../data/locations'
import type { SecretId } from '../data/secrets'
import { detectQuality, prefersReducedMotion } from '../utils/device'

export type Phase = 'intro' | 'flyin' | 'explore'
export type TimeMode = 'morning' | 'sunset' | 'night'
export type Quality = 'high' | 'low'

export interface Bauble {
  color: string
  accent: string
  pattern: 'plain' | 'band' | 'stars' | 'frost'
}

const SECRET_KEY = 'christmasville:secrets'
function loadSecrets(): SecretId[] {
  try {
    const v = JSON.parse(localStorage.getItem(SECRET_KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

const BAUBLE_KEY = 'christmasville:baubles'
function loadBaubles(): Bauble[] {
  try {
    const raw = localStorage.getItem(BAUBLE_KEY)
    const v = raw ? (JSON.parse(raw) as Bauble[]) : []
    return Array.isArray(v) ? v.slice(-24) : []
  } catch {
    return []
  }
}

interface VillageState {
  phase: Phase
  /** the 3D village has loaded and its shaders are compiled */
  sceneReady: boolean
  setSceneReady: (v: boolean) => void
  time: TimeMode
  hovered: LocationId | null
  focused: LocationId | null
  /** true once the camera has finished travelling to the focused location */
  arrived: boolean
  /** true while the visitor is inside a location's experience */
  inside: boolean
  /** incremented to ask the camera to skip the fly-in */
  skipToken: number

  quality: Quality
  reducedMotion: boolean

  audioStarted: boolean
  musicOn: boolean
  ambientOn: boolean
  volume: number

  /** the visitor has hidden the interface to just look at the scene */
  uiHidden: boolean
  setUiHidden: (v: boolean) => void
  /** hidden things the visitor has discovered (remembered between visits) */
  secrets: SecretId[]
  /** the most recent discovery, for the toast */
  lastSecret: { id: SecretId; at: number } | null
  findSecret: (id: SecretId) => boolean
  /** the visitor has joined the skaters on the frozen lake */
  skating: boolean
  setSkating: (v: boolean) => void
  /** ornaments the visitor made at the market and hung on the Great Tree */
  baubles: Bauble[]
  hangBauble: (b: Bauble) => void

  setPhase: (p: Phase) => void
  setTime: (t: TimeMode) => void
  setHovered: (id: LocationId | null) => void
  focus: (id: LocationId) => void
  setArrived: (v: boolean) => void
  setInside: (v: boolean) => void
  clearFocus: () => void
  skipIntro: () => void
  setQuality: (q: Quality) => void
  setReducedMotion: (v: boolean) => void
  setAudioStarted: (v: boolean) => void
  setMusicOn: (v: boolean) => void
  setAmbientOn: (v: boolean) => void
  setVolume: (v: number) => void
}

export const useVillage = create<VillageState>((set) => ({
  phase: 'intro',
  sceneReady: false,
  setSceneReady: (sceneReady) => set({ sceneReady }),
  time: 'night',
  hovered: null,
  focused: null,
  arrived: false,
  inside: false,
  skipToken: 0,

  quality: detectQuality(),
  reducedMotion: prefersReducedMotion(),

  audioStarted: false,
  musicOn: true,
  ambientOn: true,
  volume: 0.55,

  uiHidden: false,
  setUiHidden: (uiHidden) => set({ uiHidden }),
  secrets: loadSecrets(),
  lastSecret: null,
  findSecret: (id) => {
    const s = useVillage.getState()
    if (s.secrets.includes(id)) return false
    const secrets = [...s.secrets, id]
    try {
      localStorage.setItem(SECRET_KEY, JSON.stringify(secrets))
    } catch {
      /* keep for this visit only */
    }
    set({ secrets, lastSecret: { id, at: Date.now() } })
    return true
  },
  skating: false,
  setSkating: (skating) => set({ skating }),
  baubles: loadBaubles(),
  hangBauble: (b) =>
    set((s) => {
      const baubles = [...s.baubles, b].slice(-24)
      try {
        localStorage.setItem(BAUBLE_KEY, JSON.stringify(baubles))
      } catch {
        /* private mode: keep them for this visit only */
      }
      return { baubles }
    }),

  setPhase: (phase) => set({ phase }),
  setTime: (time) => set({ time }),
  setHovered: (hovered) => set({ hovered }),
  focus: (id) => set({ focused: id, arrived: false, inside: false, hovered: null }),
  setArrived: (arrived) => set({ arrived }),
  setInside: (inside) => set(inside ? { inside } : { inside, skating: false }),
  clearFocus: () => set({ focused: null, arrived: false, inside: false, skating: false }),
  skipIntro: () => set((s) => ({ skipToken: s.skipToken + 1 })),
  setQuality: (quality) => set({ quality }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setAudioStarted: (audioStarted) => set({ audioStarted }),
  setMusicOn: (musicOn) => set({ musicOn }),
  setAmbientOn: (ambientOn) => set({ ambientOn }),
  setVolume: (volume) => set({ volume }),
}))
