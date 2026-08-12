import '../assets/main.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { TooltipProvider } from '../components/ui/tooltip'
import { ControlApp } from './control-app'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider>
      <ControlApp />
    </TooltipProvider>
  </StrictMode>
)
