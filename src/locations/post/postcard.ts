export type DesignId = 'village' | 'tree' | 'pines' | 'bauble'

export interface Postcard {
  design: DesignId
  to: string
  message: string
  from: string
}

export const DESIGNS: { id: DesignId; name: string }[] = [
  { id: 'village', name: 'Village at night' },
  { id: 'tree', name: 'The Great Tree' },
  { id: 'pines', name: 'Moonlit pines' },
  { id: 'bauble', name: 'Golden bauble' },
]

export const LIMITS = { to: 40, from: 40, message: 280 }

function toBase64Url(s: string) {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4))
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/** The postcard travels entirely inside the link — nothing is stored on a server. */
export function encodePostcard(p: Postcard) {
  return toBase64Url(JSON.stringify({ d: p.design, t: p.to, m: p.message, f: p.from }))
}

export function decodePostcard(raw: string): Postcard | null {
  try {
    const o = JSON.parse(fromBase64Url(raw)) as Record<string, unknown>
    const design = DESIGNS.some((d) => d.id === o.d) ? (o.d as DesignId) : 'village'
    const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
    const card = { design, to: str(o.t, LIMITS.to), message: str(o.m, LIMITS.message), from: str(o.f, LIMITS.from) }
    return card.message || card.to ? card : null
  } catch {
    return null
  }
}

export function postcardLink(p: Postcard) {
  const url = new URL(window.location.href)
  url.hash = `postcard=${encodePostcard(p)}`
  return url.toString()
}

export function readPostcardFromHash(): Postcard | null {
  const m = window.location.hash.match(/postcard=([A-Za-z0-9_-]+)/)
  return m ? decodePostcard(m[1]) : null
}
