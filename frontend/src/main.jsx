import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import keycloak from './keycloak'

keycloak.init({
  onLoad: 'check-sso',
  pkceMethod: 'S256',
}).then((authenticated) => {
  console.log('Keycloak initialized:', authenticated)
  console.log('User authenticated:', keycloak.authenticated)
  
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}).catch((error) => {
  console.error('Keycloak initialization failed:', error)
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
