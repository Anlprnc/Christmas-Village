/**
 * Google Analytics 4, loaded only with the visitor's consent.
 *
 * - Nothing is loaded and nothing is sent until the visitor accepts.
 * - The choice is remembered (localStorage) and can be changed in Settings.
 * - Google Signals and ad personalisation are off: we only count visits and
 *   which places in the village people enjoy.
 * - With no measurement ID configured (VITE_GA_ID), analytics is fully off and
 *   no banner is shown.
 */

export const GA_ID: string = (import.meta.env.VITE_GA_ID ?? '').trim()
export const analyticsConfigured = /^G-[A-Z0-9]+$/i.test(GA_ID)

export type Consent = 'granted' | 'denied' | null
const KEY = 'christmasville:analytics-consent'

type Gtag = (...args: unknown[]) => void
declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: Gtag
  }
}

export function getConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'granted' || v === 'denied' ? v : null
  } catch {
    return null
  }
}

let loaded = false
const listeners = new Set<(c: Consent) => void>()

export function onConsentChange(fn: (c: Consent) => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function setConsent(c: 'granted' | 'denied') {
  try {
    localStorage.setItem(KEY, c)
  } catch {
    /* private mode: the choice lasts for this visit */
  }
  if (c === 'granted') load()
  else if (loaded) {
    // stop collecting straight away; the page will not load GA next time
    window.gtag?.('consent', 'update', { analytics_storage: 'denied' })
    ;(window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = true
  }
  listeners.forEach((fn) => fn(c))
}

/** Load gtag.js (once) — only ever called after consent. */
function load() {
  if (!analyticsConfigured) return
  ;(window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = false
  if (loaded) {
    window.gtag?.('consent', 'update', { analytics_storage: 'granted' })
    return
  }
  loaded = true
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    // gtag expects the real `arguments` object
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  const gtag = window.gtag
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  gtag('js', new Date())
  gtag('config', GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: true,
  })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
  document.head.appendChild(s)
}

/** Start analytics on page load if the visitor already agreed on an earlier visit. */
export function initAnalytics() {
  if (analyticsConfigured && getConsent() === 'granted') load()
}

/** Send an event (silently ignored without consent). */
export function track(event: string, params: Record<string, string | number | boolean> = {}) {
  if (!loaded || getConsent() !== 'granted') return
  window.gtag?.('event', event, params)
}

/**
 * The village is a single page; each place is reported as its own "page" so the
 * Pages report shows which buildings people visit most.
 */
export function trackPlace(path: string, title: string) {
  track('page_view', { page_path: path, page_title: title, page_location: `${location.origin}${path}` })
}
