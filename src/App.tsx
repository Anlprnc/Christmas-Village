import { lazy, Suspense, useMemo } from 'react'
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
  if (!webgl) return <Fallback />
  return (
    <>
      <Suspense fallback={null}>
        <VillageScene />
      </Suspense>
      <Intro />
      <HUD />
      <LocationPanel />
      <TreeMessage />
      <LocationExperience />
      <ReceivedPostcard />
      <SecretToast />
      <AmbientAudio />
    </>
  )
}
