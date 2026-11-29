import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { LocationId } from '../data/locations'

export interface Experience {
  /** label of the call-to-action on the arrival card */
  cta: string
  /**
   * overlay: a full-screen interior that covers the village (the 3D world pauses).
   * world: the experience happens in the village itself, with light UI on top.
   */
  mode: 'overlay' | 'world'
  /** play the wooden door when stepping in */
  door?: boolean
  /** a 3D scene worth looking at with the interface hidden */
  canHideUI?: boolean
  Component: LazyExoticComponent<ComponentType>
}

// every interior is code-split and only downloaded when the visitor steps inside
export const EXPERIENCES: Partial<Record<LocationId, Experience>> = {
  cafe: {
    cta: 'Step inside',
    mode: 'overlay',
    door: true,
    canHideUI: true,
    Component: lazy(() => import('./cafe/Cafe')),
  },
  post: {
    cta: 'Write a postcard',
    mode: 'overlay',
    door: true,
    Component: lazy(() => import('./post/PostOffice')),
  },
  workshop: {
    cta: 'Step into the workshop',
    mode: 'overlay',
    door: true,
    canHideUI: true,
    Component: lazy(() => import('./workshop/Workshop')),
  },
  market: {
    cta: 'Wander the stalls',
    mode: 'overlay',
    Component: lazy(() => import('./market/Market')),
  },
  cinema: {
    cta: 'See what’s showing',
    mode: 'overlay',
    door: true,
    Component: lazy(() => import('./cinema/Cinema')),
  },
  lake: {
    cta: 'Stay a while',
    mode: 'world',
    canHideUI: true,
    Component: lazy(() => import('./lake/Lake')),
  },
  giftshop: {
    cta: 'Choose a parcel',
    mode: 'overlay',
    door: true,
    Component: lazy(() => import('./giftshop/GiftShop')),
  },
}
