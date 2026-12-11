import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import './styles/variables.css'
import './styles/global.css'
import './styles/rtl.css'
import './styles/theme.css'
import App from './App.jsx'
import './styles/polish.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)