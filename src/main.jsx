import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

// Entra em tela cheia automaticamente no primeiro toque/clique (necessário para Chrome)
function requestFullscreenOnInteraction() {
  const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
  if (!isChrome) return;

  const tryFullscreen = () => {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
    document.removeEventListener('click', tryFullscreen);
    document.removeEventListener('touchstart', tryFullscreen);
  };

  document.addEventListener('click', tryFullscreen);
  document.addEventListener('touchstart', tryFullscreen);
}

requestFullscreenOnInteraction();

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)