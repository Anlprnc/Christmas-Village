/**
 * Christmasville's sound, synthesised live with the Web Audio API — no audio
 * files to download. Everything routes through three buses (music, ambience,
 * effects) into a master gain, with a shared generated reverb for space.
 *
 * Nothing plays until start() is called from a user gesture, respecting
 * browser autoplay rules.
 */

import { RECORDS, chordNotes } from './records'

type Bus = 'music' | 'ambient' | 'sfx'

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

// An original, gentle music-box tune in D major (I – vi – IV – V), one entry per beat.
const MELODY = [
  69, 66, 69, 74, 73, 71, 66, 0, 71, 67, 71, 74, 73, 76, 69, 0,
  78, 76, 74, 69, 71, 74, 73, 71, 69, 71, 67, 64, 66, 69, 74, 0,
]
const CHORDS = [
  [50, 57, 62, 66], // D
  [47, 54, 59, 62], // Bm
  [43, 50, 55, 59], // G
  [45, 52, 57, 61], // A
]

class AudioEngine {
  ctx: AudioContext | null = null
  private master!: GainNode
  private buses!: Record<Bus, GainNode>
  private reverb!: ConvolverNode
  private reverbSend!: GainNode
  private noise!: AudioBuffer
  private timers: number[] = []
  private beat = 0
  /** the village music box rests while the café gramophone plays */
  private mainPaused = false
  private record = 0
  private recordTimer: number | null = null
  /** called whenever the gramophone moves to another record */
  onRecord: ((index: number) => void) | null = null
  private nextBeatTime = 0
  private musicOn = true
  private ambientOn = true
  private volume = 0.55
  private windGain: GainNode | null = null
  private musicFilter!: BiquadFilterNode
  private ambientFilter!: BiquadFilterNode
  private loops = new Map<string, () => void>()
  private whistle: BiquadFilterNode | null = null

  get started() {
    return !!this.ctx
  }

  start() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)
    this.master.gain.setTargetAtTime(this.volume, ctx.currentTime, 1.5)

    this.reverb = ctx.createConvolver()
    this.reverb.buffer = this.impulse(3.2, 2.6)
    this.reverbSend = ctx.createGain()
    this.reverbSend.gain.value = 0.9
    this.reverbSend.connect(this.reverb)
    this.reverb.connect(this.master)

    this.buses = {
      music: ctx.createGain(),
      ambient: ctx.createGain(),
      sfx: ctx.createGain(),
    }
    this.buses.music.gain.value = this.musicOn ? 0.55 : 0
    this.buses.ambient.gain.value = this.ambientOn ? 1 : 0
    this.buses.sfx.gain.value = 0.8
    this.musicFilter = ctx.createBiquadFilter()
    this.musicFilter.type = 'lowpass'
    this.musicFilter.frequency.value = 20000
    this.buses.music.connect(this.musicFilter).connect(this.master)
    this.ambientFilter = ctx.createBiquadFilter()
    this.ambientFilter.type = 'lowpass'
    this.ambientFilter.frequency.value = 20000
    this.buses.ambient.connect(this.ambientFilter).connect(this.master)
    this.buses.sfx.connect(this.master)

    this.noise = this.noiseBuffer(4)
    this.startWind()
    this.startMusic()
    this.scheduleBells()
    this.scheduleDistantSleigh()
  }

  setVolume(v: number) {
    this.volume = v
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.15)
  }

  setMusic(on: boolean) {
    this.musicOn = on
    if (this.ctx) this.buses.music.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.6)
  }

  setAmbient(on: boolean) {
    this.ambientOn = on
    if (this.ctx) this.buses.ambient.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.6)
  }

  /* ---------------- building blocks ---------------- */

  private noiseBuffer(seconds: number) {
    const ctx = this.ctx!
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    return buf
  }

  private impulse(seconds: number, decay: number) {
    const ctx = this.ctx!
    const len = ctx.sampleRate * seconds
    const buf = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
    }
    return buf
  }

  private noiseSource() {
    const src = this.ctx!.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    src.loopStart = Math.random()
    return src
  }

  /** A struck, decaying tone built from partials. */
  private tone(
    freq: number,
    at: number,
    opts: { bus: Bus; gain: number; decay: number; partials?: [number, number][]; reverb?: number; type?: OscillatorType; attack?: number },
  ) {
    const ctx = this.ctx!
    const out = ctx.createGain()
    out.gain.setValueAtTime(0, at)
    out.gain.linearRampToValueAtTime(opts.gain, at + (opts.attack ?? 0.005))
    out.gain.exponentialRampToValueAtTime(0.0001, at + opts.decay)
    out.connect(this.buses[opts.bus])
    if (opts.reverb) {
      const send = ctx.createGain()
      send.gain.value = opts.reverb
      out.connect(send)
      send.connect(this.reverbSend)
    }
    for (const [ratio, amp] of opts.partials ?? [[1, 1]]) {
      const o = ctx.createOscillator()
      o.type = opts.type ?? 'sine'
      o.frequency.value = freq * ratio
      const g = ctx.createGain()
      g.gain.value = amp
      // higher partials die away faster, like a real music box tine
      if (ratio > 1.5) {
        g.gain.setValueAtTime(amp, at)
        g.gain.exponentialRampToValueAtTime(0.0001, at + opts.decay / (ratio * 0.8))
      }
      o.connect(g)
      g.connect(out)
      o.start(at)
      o.stop(at + opts.decay + 0.05)
    }
  }

  /* ---------------- ambience ---------------- */

  private startWind() {
    const ctx = this.ctx!
    // low rumble of wind through the valley
    const low = this.noiseSource()
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 380
    const lowGain = ctx.createGain()
    lowGain.gain.value = 0.16
    low.connect(lp).connect(lowGain).connect(this.buses.ambient)
    low.start()
    this.windGain = lowGain

    // a soft whistle around the eaves
    const hi = this.noiseSource()
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 700
    bp.Q.value = 9
    const hiGain = ctx.createGain()
    hiGain.gain.value = 0.035
    hi.connect(bp).connect(hiGain).connect(this.buses.ambient)
    hi.start()
    this.whistle = bp

    // the faint hiss of falling snow
    const snow = this.noiseSource()
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 5200
    const snowGain = ctx.createGain()
    snowGain.gain.value = 0.012
    snow.connect(hp).connect(snowGain).connect(this.buses.ambient)
    snow.start()

    const gust = () => {
      if (!this.ctx) return
      const t = this.ctx.currentTime
      const k = Math.random()
      this.windGain?.gain.setTargetAtTime(0.08 + k * 0.2, t, 1.8)
      hiGain.gain.setTargetAtTime(0.012 + k * k * 0.05, t, 1.5)
      this.whistle?.frequency.setTargetAtTime(520 + Math.random() * 520, t, 2.2)
    }
    this.timers.push(window.setInterval(gust, 2600))
  }

  private scheduleBells() {
    const ring = () => {
      this.bells(3)
      this.timers.push(window.setTimeout(ring, 70000 + Math.random() * 60000))
    }
    this.timers.push(window.setTimeout(ring, 14000))
  }

  /** The chapel bell: inharmonic partials of a large cast bell, very far away. */
  bells(strikes = 3, near = false) {
    if (!this.ctx) return
    const t = this.ctx.currentTime + 0.05
    const partials: [number, number][] = [
      [0.5, 0.5], [1, 1], [1.183, 0.6], [1.506, 0.4], [2, 0.35], [2.514, 0.2], [2.662, 0.15], [3.011, 0.1],
    ]
    for (let i = 0; i < strikes; i++) {
      this.tone(near ? 262 : 233, t + i * 2.4, {
        bus: near ? 'sfx' : 'ambient', gain: near ? 0.09 : 0.035, decay: 6.5, partials, reverb: 1.2,
      })
    }
  }

  private scheduleDistantSleigh() {
    const jingle = () => {
      if (this.ctx) {
        const t = this.ctx.currentTime
        for (let i = 0; i < 14; i++) {
          const at = t + i * 0.11 + Math.random() * 0.05
          this.tone(2600 + Math.random() * 900, at, {
            bus: 'ambient', gain: 0.004 + Math.random() * 0.004, decay: 0.35, partials: [[1, 1], [2.76, 0.4]], reverb: 1.5,
          })
        }
      }
      this.timers.push(window.setTimeout(jingle, 30000 + Math.random() * 40000))
    }
    this.timers.push(window.setTimeout(jingle, 22000))
  }

  /* ---------------- music ---------------- */

  private startMusic() {
    const ctx = this.ctx!
    const spb = 60 / 64 // seconds per beat
    this.nextBeatTime = ctx.currentTime + 1.2
    const box: [number, number][] = [[1, 1], [2, 0.32], [4.02, 0.12], [5.4, 0.05]]
    const tick = () => {
      if (!this.ctx) return
      if (this.mainPaused) {
        this.nextBeatTime = this.ctx.currentTime + 0.6
        return
      }
      while (this.nextBeatTime < this.ctx.currentTime + 0.4) {
        const b = this.beat
        const at = this.nextBeatTime
        const bar = Math.floor(b / 4) % 8
        const chord = CHORDS[bar % 4]
        const m = MELODY[b % MELODY.length]
        if (m) this.tone(midi(m + 12), at, { bus: 'music', gain: 0.05, decay: 2.2, partials: box, reverb: 0.7 })
        // broken-chord accompaniment in eighth notes
        for (let e = 0; e < 2; e++) {
          const note = chord[(b * 2 + e) % 4] + 12
          this.tone(midi(note), at + e * spb * 0.5, { bus: 'music', gain: 0.022, decay: 1.6, partials: box, reverb: 0.8 })
        }
        // a warm low pad at the start of each bar
        if (b % 4 === 0) {
          this.tone(midi(chord[0] - 12), at, { bus: 'music', gain: 0.03, decay: spb * 4.5, type: 'triangle', attack: 0.6, reverb: 0.5 })
          this.tone(midi(chord[1]), at, { bus: 'music', gain: 0.012, decay: spb * 4.2, type: 'triangle', attack: 0.9, reverb: 0.6 })
        }
        this.beat++
        this.nextBeatTime += spb
        // breathe: a two-bar rest after every full pass of the tune
        if (this.beat % MELODY.length === 0) this.nextBeatTime += spb * 8
      }
    }
    this.timers.push(window.setInterval(tick, 120))
  }

  /* ---------------- interaction sounds ---------------- */

  hover() {
    if (!this.ctx) return
    this.tone(1976, this.ctx.currentTime, { bus: 'sfx', gain: 0.018, decay: 0.6, partials: [[1, 1], [2.4, 0.3]], reverb: 0.6 })
  }

  /** Footsteps crunching through snow. */
  steps(n = 4) {
    if (!this.ctx) return
    const ctx = this.ctx
    for (let i = 0; i < n; i++) {
      const at = ctx.currentTime + 0.15 + i * 0.42 + Math.random() * 0.04
      const src = this.noiseSource()
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 900 + Math.random() * 700
      bp.Q.value = 0.9
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, at)
      g.gain.linearRampToValueAtTime(0.09, at + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22)
      src.connect(bp).connect(g).connect(this.buses.sfx)
      src.start(at)
      src.stop(at + 0.3)
    }
  }

  select(id: string) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    if (id === 'tree') {
      // a rising shimmer of bells
      ;[74, 78, 81, 86, 90, 93].forEach((n, i) =>
        this.tone(midi(n + 12), t + i * 0.12, { bus: 'sfx', gain: 0.03, decay: 2.8, partials: [[1, 1], [2, 0.3], [3.01, 0.1]], reverb: 1.2 }),
      )
      return
    }
    if (id === 'church') this.bells(2, true)
    this.steps(4)
  }


  /* ---------------- location sounds ---------------- */

  /** Muffle the outdoor ambience while the visitor is indoors. */
  indoor(on: boolean) {
    if (!this.ctx) return
    this.ambientFilter.frequency.setTargetAtTime(on ? 520 : 20000, this.ctx.currentTime, 0.5)
  }

  /** A single music-box / glockenspiel note (MIDI number). */
  note(n: number, gain = 0.05, decay = 1.8) {
    if (!this.ctx) return
    this.tone(midi(n), this.ctx.currentTime, { bus: 'sfx', gain, decay, partials: [[1, 1], [2, 0.3], [4.02, 0.1]], reverb: 0.8 })
  }

  /** Short filtered noise burst — the base of crunches, pops, paper and sizzles. */
  private burst(at: number, o: { freq: number; q?: number; gain: number; decay: number; type?: BiquadFilterType; attack?: number }) {
    const ctx = this.ctx!
    const src = this.noiseSource()
    const f = ctx.createBiquadFilter()
    f.type = o.type ?? 'bandpass'
    f.frequency.value = o.freq
    f.Q.value = o.q ?? 1
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(o.gain, at + (o.attack ?? 0.004))
    g.gain.exponentialRampToValueAtTime(0.0001, at + o.decay)
    src.connect(f).connect(g).connect(this.buses.sfx)
    src.start(at)
    src.stop(at + o.decay + 0.05)
    return f
  }

  /** Old wooden door: a creak, then the latch. */
  door() {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(70, t)
    o.frequency.linearRampToValueAtTime(110, t + 0.5)
    o.frequency.linearRampToValueAtTime(85, t + 0.9)
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 900
    f.Q.value = 6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.03, t + 0.15)
    g.gain.linearRampToValueAtTime(0.02, t + 0.6)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0)
    o.connect(f).connect(g).connect(this.buses.sfx)
    o.start(t)
    o.stop(t + 1.05)
    this.burst(t + 1.05, { freq: 2400, q: 3, gain: 0.08, decay: 0.08 })
    this.burst(t + 1.12, { freq: 900, q: 2, gain: 0.06, decay: 0.12 })
    // a little bell above the door
    ;[88, 93].forEach((n, i) => this.tone(midi(n), t + 0.05 + i * 0.09, { bus: 'sfx', gain: 0.02, decay: 1.2, partials: [[1, 1], [2.76, 0.4]], reverb: 0.8 }))
  }

  /** Crackling fireplace (looped until stopped). Intensity 0..1 can be raised by stoking. */
  fire(on: boolean) {
    if (!this.ctx) return
    this.stopLoop('fire')
    if (!on) return
    const ctx = this.ctx
    const rumble = this.noiseSource()
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 260
    const g = ctx.createGain()
    g.gain.value = 0
    g.gain.setTargetAtTime(0.12, ctx.currentTime, 0.8)
    rumble.connect(lp).connect(g).connect(this.buses.sfx)
    rumble.start()
    let alive = true
    const crackle = () => {
      if (!alive || !this.ctx) return
      const t = this.ctx.currentTime
      const n = 1 + Math.floor(Math.random() * 3)
      for (let i = 0; i < n; i++) {
        this.burst(t + Math.random() * 0.08, { freq: 1800 + Math.random() * 3500, q: 1.5, gain: 0.03 + Math.random() * 0.06 * this.fireLevel, decay: 0.03 + Math.random() * 0.05 })
      }
      window.setTimeout(crackle, 60 + Math.random() * 380 / this.fireLevel)
    }
    crackle()
    this.loops.set('fire', () => {
      alive = false
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.3)
      rumble.stop(ctx.currentTime + 1.2)
    })
  }

  private fireLevel = 1
  stoke() {
    if (!this.ctx) return
    this.fireLevel = 2.2
    const t = this.ctx.currentTime
    this.burst(t, { freq: 400, q: 0.7, gain: 0.12, decay: 0.9, attack: 0.08 })
    window.setTimeout(() => (this.fireLevel = 1), 2500)
  }

  /**
   * Gramophone: the village music box rests, a record plays on an old parlour
   * piano, muffled and crackling. Records advance on their own.
   */
  gramophone(on: boolean, record = this.record) {
    if (!this.ctx) return
    const ctx = this.ctx
    this.musicFilter.frequency.setTargetAtTime(on ? 2600 : 20000, ctx.currentTime, 0.4)
    this.stopLoop('vinyl')
    this.stopRecord()
    this.mainPaused = on
    if (!on) return
    let alive = true
    const tick = () => {
      if (!alive || !this.ctx) return
      this.burst(this.ctx.currentTime, { freq: 3000 + Math.random() * 3000, q: 2, gain: 0.006 + Math.random() * 0.01, decay: 0.02 })
      window.setTimeout(tick, 40 + Math.random() * 220)
    }
    tick()
    this.loops.set('vinyl', () => (alive = false))
    this.playRecord(record)
  }

  get currentRecord() {
    return this.record
  }

  /** Drop the needle on a record (by index into RECORDS). */
  playRecord(index: number) {
    if (!this.ctx) return
    this.stopRecord()
    const ctx = this.ctx
    const rec = RECORDS[((index % RECORDS.length) + RECORDS.length) % RECORDS.length]
    this.record = RECORDS.indexOf(rec)
    this.onRecord?.(this.record)
    const spb = 60 / rec.bpm
    const start = ctx.currentTime + 0.9
    const pickup = rec.pickup ?? 0
    const piano: [number, number][] = [[1, 1], [2, 0.42], [3, 0.16], [4.01, 0.07], [5.02, 0.03]]

    // build the whole score up front: melody + "oom-pah" accompaniment
    const events: { t: number; f: () => void }[] = []
    let t = 0
    for (const [n, d] of rec.melody) {
      const at = t
      if (n) events.push({ t: at, f: () => this.tone(midi(n + 12), start + at * spb, { bus: 'music', gain: 0.06, decay: Math.min(3.2, d * spb * 1.8 + 0.5), partials: piano, reverb: 0.45 }) })
      t += d
    }
    const end = t
    rec.chords.forEach((c, bar) => {
      const [root, third, fifth] = chordNotes(c)
      for (let beat = 0; beat < rec.bar; beat++) {
        const at = pickup + bar * rec.bar + beat
        const strong = beat === 0 || (rec.bar === 4 && beat === 2)
        if (strong) {
          events.push({ t: at, f: () => this.tone(midi(root - 12), start + at * spb, { bus: 'music', gain: 0.045, decay: spb * 1.6, partials: piano, reverb: 0.3 }) })
        } else if (rec.bar === 6 ? beat === 3 : true) {
          events.push({
            t: at,
            f: () => [third, fifth, root + 12].forEach((n) => this.tone(midi(n), start + at * spb, { bus: 'music', gain: 0.014, decay: spb * 0.9, partials: piano, reverb: 0.3 })),
          })
        }
      }
    })
    events.sort((a, b) => a.t - b.t)

    // schedule a little ahead of time, like a real sequencer
    let k = 0
    const timer = window.setInterval(() => {
      if (!this.ctx) return
      const horizon = (this.ctx.currentTime + 0.5 - start) / spb
      while (k < events.length && events[k].t <= horizon) events[k++].f()
      if ((this.ctx.currentTime - start) / spb > end + 3 / spb + 2) {
        // a short pause between records, then the next one
        this.playRecord(this.record + 1)
      }
    }, 100)
    this.recordTimer = timer
  }

  private stopRecord() {
    if (this.recordTimer !== null) window.clearInterval(this.recordTimer)
    this.recordTimer = null
  }

  /** Cinema projector: a soft mechanical flutter. */
  projector(on: boolean) {
    if (!this.ctx) return
    this.stopLoop('projector')
    if (!on) return
    let alive = true
    const tick = () => {
      if (!alive || !this.ctx) return
      this.burst(this.ctx.currentTime, { freq: 1400, q: 4, gain: 0.012, decay: 0.03 })
      window.setTimeout(tick, 1000 / 18)
    }
    tick()
    this.loops.set('projector', () => (alive = false))
  }

  private stopLoop(name: string) {
    this.loops.get(name)?.()
    this.loops.delete(name)
  }

  stopAllLoops() {
    for (const name of [...this.loops.keys()]) this.stopLoop(name)
    this.stopRecord()
    this.mainPaused = false
    if (this.ctx) this.musicFilter.frequency.setTargetAtTime(20000, this.ctx.currentTime, 0.3)
  }

  pop() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.burst(t, { freq: 700, q: 1.2, gain: 0.12, decay: 0.09 })
    this.tone(520, t, { bus: 'sfx', gain: 0.04, decay: 0.12 })
  }

  paper() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    for (let i = 0; i < 3; i++) this.burst(t + i * 0.06, { freq: 3500 + i * 800, q: 0.6, gain: 0.03, decay: 0.18, attack: 0.03 })
  }

  stamp() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.tone(90, t, { bus: 'sfx', gain: 0.18, decay: 0.25 })
    this.burst(t, { freq: 600, q: 0.8, gain: 0.1, decay: 0.12 })
  }

  /** A little steam-train whistle. */
  toot() {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    for (const f of [587, 740, 880]) {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = f
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 6
      const lg = ctx.createGain()
      lg.gain.value = 6
      lfo.connect(lg).connect(o.frequency)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.025, t + 0.05)
      g.gain.setValueAtTime(0.025, t + 0.55)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8)
      o.connect(g).connect(this.buses.sfx)
      o.start(t)
      lfo.start(t)
      o.stop(t + 0.85)
      lfo.stop(t + 0.85)
    }
    this.burst(t, { freq: 5000, q: 0.5, gain: 0.03, decay: 0.7, attack: 0.05 })
  }

  /** Spring "boing" for the jack-in-the-box. */
  boing() {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(180, t)
    o.frequency.exponentialRampToValueAtTime(620, t + 0.08)
    o.frequency.exponentialRampToValueAtTime(240, t + 0.5)
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 22
    const lg = ctx.createGain()
    lg.gain.value = 40
    lfo.connect(lg).connect(o.frequency)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.07, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6)
    o.connect(g).connect(this.buses.sfx)
    o.start(t)
    lfo.start(t)
    o.stop(t + 0.65)
    lfo.stop(t + 0.65)
  }

  /** Wind-up key clicks. */
  windup(n = 5) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    for (let i = 0; i < n; i++) this.burst(t + i * 0.11, { freq: 3200, q: 6, gain: 0.05, decay: 0.03 })
  }

  sizzle(seconds = 1.2) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    for (let i = 0; i < seconds * 30; i++) this.burst(t + Math.random() * seconds, { freq: 4000 + Math.random() * 3000, q: 1, gain: 0.015, decay: 0.03 })
  }

  /** Ice skates carving a curve. */
  skate() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const f = this.burst(t, { freq: 2500, q: 2.5, gain: 0.035, decay: 1.1, attack: 0.25 })
    f.frequency.setValueAtTime(1800, t)
    f.frequency.linearRampToValueAtTime(3800, t + 1.0)
  }

  /** Sitting down in an old wooden chair: a creak and a soft settle. */
  creak() {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(140, t)
    o.frequency.linearRampToValueAtTime(95, t + 0.32)
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 1100
    f.Q.value = 7
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.025, t + 0.06)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38)
    o.connect(f).connect(g).connect(this.buses.sfx)
    o.start(t)
    o.stop(t + 0.4)
    this.burst(t + 0.28, { freq: 260, q: 0.7, gain: 0.08, decay: 0.25, attack: 0.02 })
  }

  /* ---------------- secrets ---------------- */

  /** A sparkling, descending-then-rising celesta flourish for a discovery. */
  secret() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    ;[93, 90, 86, 90, 98].forEach((n, i) =>
      this.tone(midi(n), t + i * 0.09, { bus: 'sfx', gain: 0.03, decay: 2.4, partials: [[1, 1], [2, 0.25], [3.01, 0.08]], reverb: 1.3 }),
    )
  }

  /** A contented cat. */
  purr(seconds = 2.4) {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = this.noiseSource()
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 180
    const am = ctx.createGain()
    am.gain.value = 0
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 24
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 0.5
    lfo.connect(lfoGain).connect(am.gain)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(0.5, t + 0.3)
    // two breaths: in, out
    env.gain.linearRampToValueAtTime(0.2, t + seconds * 0.45)
    env.gain.linearRampToValueAtTime(0.5, t + seconds * 0.6)
    env.gain.linearRampToValueAtTime(0, t + seconds)
    src.connect(lp).connect(am).connect(env).connect(this.buses.sfx)
    src.start(t)
    lfo.start(t)
    src.stop(t + seconds + 0.1)
    lfo.stop(t + seconds + 0.1)
  }

  /** Something small moving through snowy undergrowth. */
  rustle() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    for (let i = 0; i < 6; i++) this.burst(t + i * 0.09 + Math.random() * 0.05, { freq: 1500 + Math.random() * 1500, q: 0.8, gain: 0.04, decay: 0.12 })
  }

  /** The chapel strikes the hour (1–12 strikes), heard across the village. */
  strikeHour(n: number) {
    if (!this.ctx) return
    const t = this.ctx.currentTime + 0.05
    const partials: [number, number][] = [[0.5, 0.5], [1, 1], [1.183, 0.6], [1.506, 0.4], [2, 0.35], [2.514, 0.2], [2.662, 0.15]]
    for (let i = 0; i < n; i++) this.tone(220, t + i * 2.1, { bus: 'ambient', gain: 0.045, decay: 6, partials, reverb: 1.3 })
  }

  back() {
    this.steps(3)
  }
}

export const audio = new AudioEngine()
