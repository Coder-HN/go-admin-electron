import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setBrandDocumentTitle } from '@config/brand'
import { LoginScreen } from './LoginScreen'
import '../styles/global.css'

setBrandDocumentTitle('login')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LoginScreen />
  </StrictMode>,
)
