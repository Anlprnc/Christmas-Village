/**
 * The café's record shelf, played on the gramophone as an old parlour piano.
 * Every tune here is in the public domain (melodies only), except the last,
 * which was written for Christmasville.
 *
 * Notes are [midi, beats]; 0 is a rest. Chords are one per bar.
 */

export interface GramophoneRecord {
  id: string
  title: string
  credit: string
  bpm: number
  /** beats per bar */
  bar: number
  /** beats of pickup before the first full bar */
  pickup?: number
  melody: [number, number][]
  chords: string[]
}

const deckLine: [number, number][] = [
  [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1],
  [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [64, 1.5], [62, 0.5], [60, 1], [59, 1], [60, 2],
]

const wenceslasHalf: [number, number][] = [
  [67, 1], [67, 1], [67, 1], [69, 1], [67, 1], [67, 1], [62, 2],
  [64, 1], [62, 1], [64, 1], [66, 1], [67, 2], [67, 2],
]

export const RECORDS: GramophoneRecord[] = [
  {
    id: 'silent-night',
    title: 'Silent Night',
    credit: 'Franz Xaver Gruber, 1818',
    bpm: 150,
    bar: 6,
    melody: [
      [67, 3], [69, 1], [67, 2], [64, 6], [67, 3], [69, 1], [67, 2], [64, 6],
      [74, 4], [74, 2], [71, 6], [72, 4], [72, 2], [67, 6],
      [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6],
      [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6],
      [74, 4], [74, 2], [77, 3], [74, 1], [71, 2], [72, 6], [76, 6],
      [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2], [60, 12],
    ],
    chords: ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G', 'C', 'C', 'C', 'G', 'C', 'C'],
  },
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    credit: 'James Lord Pierpont, 1857',
    bpm: 138,
    bar: 4,
    melody: [
      [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
      [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
      [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
      [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [67, 1], [67, 1], [65, 1], [62, 1], [60, 4],
    ],
    chords: ['C', 'C', 'C', 'C', 'F', 'C', 'D', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'],
  },
  {
    id: 'deck-the-halls',
    title: 'Deck the Halls',
    credit: 'Traditional Welsh',
    bpm: 112,
    bar: 4,
    melody: [
      ...deckLine,
      ...deckLine,
      [62, 1.5], [64, 0.5], [65, 1], [62, 1], [64, 1.5], [65, 0.5], [67, 1], [62, 1],
      [64, 0.5], [66, 0.5], [67, 1], [69, 0.5], [71, 0.5], [72, 1], [71, 1], [69, 1], [67, 2],
      [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1],
      [69, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 2],
    ],
    chords: ['C', 'C', 'G', 'C', 'C', 'C', 'G', 'C', 'G', 'C', 'D', 'G', 'C', 'C', 'F', 'C'],
  },
  {
    id: 'we-wish-you',
    title: 'We Wish You a Merry Christmas',
    credit: 'English traditional',
    bpm: 156,
    bar: 3,
    pickup: 1,
    melody: [
      [62, 1],
      [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5], [64, 1], [64, 1], [64, 1],
      [69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5], [66, 1], [62, 1], [62, 1],
      [71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [67, 1], [64, 1], [62, 0.5], [62, 0.5],
      [64, 1], [69, 1], [66, 1], [67, 3],
    ],
    chords: ['G', 'C', 'A', 'D', 'B', 'Em', 'D', 'G'],
  },
  {
    id: 'good-king-wenceslas',
    title: 'Good King Wenceslas',
    credit: 'Piae Cantiones, 1582',
    bpm: 112,
    bar: 4,
    melody: [
      ...wenceslasHalf,
      ...wenceslasHalf,
      [74, 1], [72, 1], [71, 1], [69, 1], [71, 1], [69, 1], [67, 2],
      [64, 1], [62, 1], [64, 1], [66, 1], [67, 2], [67, 2],
      [62, 1], [62, 1], [64, 1], [66, 1], [67, 1], [67, 1], [69, 2],
      [74, 1], [72, 1], [71, 1], [69, 1], [67, 2], [72, 2], [67, 4],
    ],
    chords: ['G', 'G', 'C', 'G', 'G', 'G', 'C', 'G', 'G', 'G', 'C', 'G', 'D', 'D', 'G', 'C', 'G'],
  },
  {
    id: 'kerzenlicht-waltz',
    title: 'The Kerzenlicht Waltz',
    credit: 'Written for the café',
    bpm: 120,
    bar: 3,
    melody: [
      [69, 1], [66, 1], [69, 1], [74, 2], [73, 1], [71, 2], [66, 1], [71, 1], [67, 1], [71, 1],
      [74, 2], [73, 1], [76, 2], [69, 1], [78, 1.5], [76, 0.5], [74, 1], [69, 2], [71, 1],
      [74, 1], [73, 1], [71, 1], [69, 2], [71, 1], [67, 1], [64, 1], [66, 1], [69, 1.5], [71, 0.5], [73, 1], [74, 3],
    ],
    chords: ['D', 'D', 'Bm', 'G', 'G', 'A', 'A', 'D', 'D', 'Bm', 'G', 'A', 'D'],
  },
]

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** Chord symbol (e.g. "G", "Em", "Bm") → root, third, fifth as MIDI in the octave below middle C. */
export function chordNotes(symbol: string): [number, number, number] {
  const minor = symbol.endsWith('m')
  const root = 48 + NOTE[symbol[0]]
  return [root, root + (minor ? 3 : 4), root + 7]
}
