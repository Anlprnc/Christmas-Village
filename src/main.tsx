import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { useVillage } from './store/useVillage'

// dev-only handle for poking the village state from the console
if (import.meta.env.DEV) (window as unknown as { __village: typeof useVillage }).__village = useVillage

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
