import { lazy, Suspense, useMemo } from 'react'
import { MotionConfig } from 'framer-motion'
import { useVillage } from './store/useVillage'
import { LiveAnnouncer } from './ui/A11y'
import { UiToggle } from './ui/UiToggle'
import { DeepLink } from './ui/DeepLink'
import { AnalyticsTracker, ConsentBanner } from './analytics/Consent'
import { LabelLayer } from './scene/labels'
import { useTouchUI } from './utils/useTouchUI'
import { hasWebGL } from './utils/device'
import { Intro } from './ui/Intro'
import { HUD } from './ui/HUD'
import { LocationPanel, TreeMessage } from './ui/LocationPanel'
import { Fallback } from './ui/Fallback'
import { AmbientAudio } from './audio/AmbientAudio'
import { LocationExperience } from './locations/LocationExperience'
import { ReceivedPostcard } from './locations/post/ReceivedPostcard'
import { SecretToast } from './ui/SecretToast'

// the 3D world is code-split so the title screen paints immediately
const VillageScene = lazy(() => import('./scene/VillageScene').then((m) => ({ default: m.VillageScene })))

export default function App() {
  const webgl = useMemo(hasWebGL, [])
  const reducedMotion = useVillage((s) => s.reducedMotion)
  const touch = useTouchUI()
  const browsing = useVillage((s) => s.phase === 'explore' && !s.focused)
  if (!webgl) return <Fallback />
  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>
      <h1 className="sr-only">Christmasville, an interactive 3D Christmas village</h1>
      <Suspense fallback={null}>
        <VillageScene />
      </Suspense>
      <div className="cv-ui pointer-events-none fixed inset-0 z-10">
        <LabelLayer scope="village" touch={touch} showAll={browsing} />
      </div>
      <Intro />
      <HUD />
      <LocationPanel />
      <TreeMessage />
      <LocationExperience />
      <ReceivedPostcard />
      <SecretToast />
      <AmbientAudio />
      <LiveAnnouncer />
      <UiToggle />
      <DeepLink />
      <AnalyticsTracker />
      <ConsentBanner />
    </MotionConfig>
  )
}
