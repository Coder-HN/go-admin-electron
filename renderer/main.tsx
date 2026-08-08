import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setBrandDocumentTitle } from '@config/brand'
import { App } from './App'
import './styles/global.css'

setBrandDocumentTitle('main')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
