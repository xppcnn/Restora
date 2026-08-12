import '../assets/main.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { BreakApp } from './break-app'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BreakApp />
  </StrictMode>
)
