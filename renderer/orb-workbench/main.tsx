import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setBrandDocumentTitle } from '@config/brand'
import {
  orbWorkbenchCardWidth,
  orbWorkbenchMaxWidth,
  orbWorkbenchMinWidth,
} from '@config/default'
import { WorkbenchApp } from './WorkbenchApp'

setBrandDocumentTitle('workbench')

const WB_WIDTH_STORAGE_KEY = 'orb-workbench-width'

function readStoredWorkbenchWidth(): number {
  try {
    const raw = window.localStorage.getItem(WB_WIDTH_STORAGE_KEY)
    const n = raw ? Number(raw) : NaN
    if (Number.isFinite(n) && n > 0) {
      return Math.round(Math.min(orbWorkbenchMaxWidth, Math.max(orbWorkbenchMinWidth, n)))
    }
  } catch {
    /* ignore */
  }
  return orbWorkbenchCardWidth
}

void window.orbAPI?.setWorkbenchWidthPref?.(readStoredWorkbenchWidth())

const el = document.getElementById('root')
if (!el) throw new Error('[OrbWorkbench] #root missing')

createRoot(el).render(
  <StrictMode>
    <WorkbenchApp />
  </StrictMode>,
)
