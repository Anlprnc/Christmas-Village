export type LocationId =
  | 'tree'
  | 'cafe'
  | 'post'
  | 'workshop'
  | 'giftshop'
  | 'market'
  | 'cinema'
  | 'church'
  | 'lake'

export interface LocationDef {
  id: LocationId
  name: string
  kicker: string
  description: string
  /** world position of the building's footprint centre */
  position: [number, number, number]
  /** interaction hitbox size (local, before rotation) */
  hitbox: [number, number, number]
  /** height of the floating label above the ground */
  labelHeight: number
  /** camera distance & height when focused */
  view: { distance: number; height: number; lookHeight: number }
  /** override facing (radians). Defaults to facing the town square. */
  rotation?: number
}

/** Polar helper: angle in degrees clockwise from north (−Z), radius from the tree. */
export function polar(deg: number, r: number): [number, number, number] {
  const a = (deg * Math.PI) / 180
  return [Math.sin(a) * r, 0, -Math.cos(a) * r]
}

/** Rotation that makes a building at (x, z) face the square (local +Z towards origin). */
export function faceCentre(x: number, z: number) {
  return Math.atan2(-x, -z)
}

export const LOCATIONS: LocationDef[] = [
  {
    id: 'tree',
    name: 'The Great Tree',
    kicker: 'Heart of the village',
    description: 'Every light on this tree was hung by someone who once visited.',
    position: [0, 0, 0],
    hitbox: [7, 15, 7],
    labelHeight: 16.5,
    view: { distance: 25, height: -1.5, lookHeight: 8.8 },
  },
  {
    id: 'cafe',
    name: 'Café Kerzenlicht',
    kicker: 'Hot chocolate & fireside stories',
    description:
      'Steamed windows, cinnamon in the air and a fire that has not gone out since 1891. Pull up a chair.',
    position: polar(318, 17.5),
    hitbox: [8.6, 8.5, 6.6],
    labelHeight: 9.6,
    view: { distance: 13, height: 4, lookHeight: 3 },
  },
  {
    id: 'post',
    name: 'The Old Post Office',
    kicker: 'Letters & postcards',
    description:
      'Brass mailboxes, wax seals and a writing desk by the window. Every letter written here finds its way home.',
    position: polar(40, 17.5),
    hitbox: [9.4, 9.5, 7],
    labelHeight: 10.8,
    view: { distance: 14, height: 4, lookHeight: 3.2 },
  },
  {
    id: 'workshop',
    name: 'Toy Workshop',
    kicker: 'Gears, glue & wonder',
    description:
      'Clockwork mice, wooden trains and a machine nobody quite understands. Mind the sawdust.',
    position: polar(228, 18.5),
    hitbox: [10.6, 10, 8.6],
    labelHeight: 11.5,
    view: { distance: 15, height: 4.5, lookHeight: 3.5 },
  },
  {
    id: 'giftshop',
    name: 'The Gift Shop',
    kicker: 'Ribbons, bows & small surprises',
    description:
      'Shelves of hand-wrapped parcels, each tied with a different ribbon. One of them is meant for you.',
    position: polar(82, 18),
    hitbox: [7.6, 8.5, 6.6],
    labelHeight: 9.6,
    view: { distance: 12, height: 3.5, lookHeight: 3 },
  },
  {
    id: 'market',
    name: 'Christmas Market',
    kicker: 'Mulled wine & roasted chestnuts',
    description:
      'Wooden stalls lit by lanterns: gingerbread, glass baubles, woollen mittens and the warmest drinks in the valley.',
    position: polar(132, 19),
    hitbox: [15, 3.4, 7.5],
    labelHeight: 6.5,
    view: { distance: 16, height: 6, lookHeight: 1.6 },
  },
  {
    id: 'cinema',
    name: 'Lumière Cinema',
    kicker: 'Tonight’s festive screenings',
    description:
      'A tiny picture house with velvet seats and a projector that clicks like a clock. The show starts when you arrive.',
    position: polar(278, 18.5),
    hitbox: [9.6, 9, 7.6],
    labelHeight: 10,
    view: { distance: 14, height: 4, lookHeight: 3.5 },
  },
  {
    id: 'church',
    name: 'St. Nicholas Chapel',
    kicker: 'The bell that rings at midnight',
    description: 'The clock tower has kept the village’s time for three hundred winters.',
    position: [0, 0, -29],
    hitbox: [9, 24, 16],
    labelHeight: 24,
    view: { distance: 24, height: 7, lookHeight: 8 },
  },
  {
    id: 'lake',
    name: 'The Frozen Lake',
    kicker: 'A quiet place under the stars',
    description:
      'The ice sings softly when the wind passes. Lace up your skates, or simply sit and watch the snow fall.',
    position: [-14, 0, 33],
    hitbox: [22, 2, 18],
    labelHeight: 4,
    view: { distance: 18, height: 8, lookHeight: 0 },
  },
]

export const LOCATION_MAP = Object.fromEntries(LOCATIONS.map((l) => [l.id, l])) as Record<
  LocationId,
  LocationDef
>

export function locationRotation(l: LocationDef) {
  return l.rotation ?? faceCentre(l.position[0], l.position[2])
}
