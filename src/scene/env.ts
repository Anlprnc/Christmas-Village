import * as THREE from 'three'
import type { TimeMode } from '../store/useVillage'

export interface EnvPreset {
  skyTop: string
  skyMid: string
  horizon: string
  fog: string
  fogDensity: number
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  celestialDir: [number, number, number]
  celestialColor: string
  celestialIntensity: number
  /** size & strength of the sun / moon disc in the sky shader */
  discSize: number
  discGlow: number
  windows: number
  lamps: number
  stars: number
  snowTint: string
  exposure: number
}

export const PRESETS: Record<TimeMode, EnvPreset> = {
  night: {
    skyTop: '#03070f',
    skyMid: '#0d1a2c',
    horizon: '#253852',
    fog: '#16243a',
    fogDensity: 0.0125,
    hemiSky: '#5a78b0',
    hemiGround: '#141b28',
    hemiIntensity: 0.55,
    celestialDir: [-0.45, 0.55, -0.7],
    celestialColor: '#a8bfff',
    celestialIntensity: 0.85,
    discSize: 0.9994,
    discGlow: 0.35,
    windows: 2.6,
    lamps: 1,
    stars: 1,
    snowTint: '#c9d6f2',
    exposure: 1.05,
  },
  sunset: {
    skyTop: '#1a2347',
    skyMid: '#5d4468',
    horizon: '#f0a070',
    fog: '#7a5f78',
    fogDensity: 0.0105,
    hemiSky: '#f2b08e',
    hemiGround: '#3b2a36',
    hemiIntensity: 0.7,
    celestialDir: [0.85, 0.09, -0.5],
    celestialColor: '#ffae6e',
    celestialIntensity: 1.7,
    discSize: 0.9985,
    discGlow: 1.0,
    windows: 1.8,
    lamps: 0.75,
    stars: 0.22,
    snowTint: '#f3d9cc',
    exposure: 1.0,
  },
  morning: {
    skyTop: '#5f8fc4',
    skyMid: '#a7c3df',
    horizon: '#f2e4d6',
    fog: '#c5d3e1',
    fogDensity: 0.0085,
    hemiSky: '#e3ecf7',
    hemiGround: '#8b909b',
    hemiIntensity: 1.1,
    celestialDir: [0.55, 0.32, 0.6],
    celestialColor: '#fff0dc',
    celestialIntensity: 2.6,
    discSize: 0.9988,
    discGlow: 0.6,
    windows: 0.55,
    lamps: 0.12,
    stars: 0,
    snowTint: '#ffffff',
    exposure: 0.95,
  },
}

/**
 * Live, interpolated environment values. EnvironmentLighting writes these every
 * frame; every other component reads them in its own useFrame. Mutating a shared
 * object avoids React re-renders during the cinematic transitions.
 */
export const env = {
  skyTop: new THREE.Color(PRESETS.night.skyTop),
  skyMid: new THREE.Color(PRESETS.night.skyMid),
  horizon: new THREE.Color(PRESETS.night.horizon),
  fog: new THREE.Color(PRESETS.night.fog),
  celestialDir: new THREE.Vector3(...PRESETS.night.celestialDir).normalize(),
  celestialColor: new THREE.Color(PRESETS.night.celestialColor),
  discSize: PRESETS.night.discSize,
  discGlow: PRESETS.night.discGlow,
  windows: PRESETS.night.windows,
  lamps: PRESETS.night.lamps,
  stars: PRESETS.night.stars,
  /** 0 → 1 while the tree moment is active */
  treeMoment: 0,
  /** 0 → 1 glow on the hovered building */
  hover: 0,
  /** lamplighter ripple across the fairy lights: x, z, start time, strength */
  ripple: new THREE.Vector4(0, 0, -100, 0),
  /** global wind gust 0..1, slowly varying */
  wind: 0.3,
}
