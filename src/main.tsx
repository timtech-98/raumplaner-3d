import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import { useStore } from './store'
import { initSync } from './sync'

// Nur im Entwicklungsmodus: Zugriff für Tests in der Browser-Konsole
if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__raumplanerStore = useStore

initSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
