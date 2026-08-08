import { createRoot } from 'react-dom/client'
import { setBrandDocumentTitle } from '@config/brand'
import { OrbApp } from './OrbApp'

setBrandDocumentTitle('orb')

const el = document.getElementById('root')
if (!el) throw new Error('[Orb] #root missing')

createRoot(el).render(<OrbApp />)
