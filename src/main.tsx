import { HashRouter } from 'react-router-dom'
import { isMac } from './shared/lib/platform'
import { isTauri } from '@tauri-apps/api/core'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/index.css'
import '@fontsource/zen-old-mincho/600.css'
import './app/styles.css'
import App from './app/App'

const macWindow = isTauri() && isMac
if (macWindow) document.documentElement.classList.add('mac-window')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {macWindow && (
      <div className="titlebar" data-tauri-drag-region>
        Kitsune
      </div>
    )}
    <HashRouter useTransitions={false}>
      <App />
    </HashRouter>
  </StrictMode>,
)
