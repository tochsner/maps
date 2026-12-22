import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// letters that are drawn on the canvas do not wait for their font by themselves
const LABEL_FONT = '500 16px Inter'

await document.fonts.load(LABEL_FONT).catch((error) => console.warn('Could not load the font of the labels:', error))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
