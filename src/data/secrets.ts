export type SecretId = 'snowman' | 'cat' | 'fox' | 'present' | 'bell' | 'lamplighter' | 'star' | 'door'

export interface SecretDef {
  id: SecretId
  name: string
  line: string
}

/** Things that reward the patient explorer. Deliberately not listed anywhere in the UI. */
export const SECRETS: Record<SecretId, SecretDef> = {
  snowman: { id: 'snowman', name: 'The Shy Snowman', line: 'He’s been hiding behind that house since the first snowfall. He says hello.' },
  cat: { id: 'cat', name: 'Biscuit, the Café Cat', line: 'Curled up under the warmest window in the village. Purring, mostly.' },
  fox: { id: 'fox', name: 'The Little Fox', line: 'She walks the edge of the forest every night, checking everyone got home.' },
  present: { id: 'present', name: 'The Glowing Present', line: 'Nobody knows who leaves it in the woods. Inside: one perfect snowflake.' },
  bell: { id: 'bell', name: 'The Midnight Bell', line: 'You found the bell in the tower. It only rings this sweetly for those who look up.' },
  lamplighter: { id: 'lamplighter', name: 'The Lamplighter', line: 'Touch a lamp on the square and the light runs all the way round.' },
  star: { id: 'star', name: 'A Falling Star', line: 'You caught it! Hold onto your wish. It’s yours now.' },
  door: { id: 'door', name: 'The Secret Door', line: 'Behind the toy workshop’s parcels: a tiny door, and very tiny footsteps.' },
}

export const SECRET_COUNT = Object.keys(SECRETS).length
