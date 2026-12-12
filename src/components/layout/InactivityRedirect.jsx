import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const TIMEOUT_MS = 10000;
const EXEMPT_PATHS = ['/', '/login', '/register', '/forgot-password', '/reset-password', '/cadastros', '/perfil', '/supervisor'];

export default function InactivityRedirect() {
  const location = useLocation();
  const navigate = useNavigate();
  const timerRef = useRef(null);

  const isExempt = EXEMPT_PATHS.includes(location.pathname);

  useEffect(() => {
    if (isExempt) return;

    const reset = () => {
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        navigate('/', { replace: true });
      }, TIMEOUT_MS);
    };

    // Inicia o timer ao entrar na tela
    reset();

    const events = ['touchstart', 'pointerdown', 'keydown', 'scroll'];
    events.forEach(e => window.addEventListener(e, reset, { passive: true }));

    return () => {
      clearTimeout(timerRef.current);
      events.forEach(e => window.removeEventListener(e, reset));
    };
  }, [location.pathname, isExempt, navigate]);

  return null;
}