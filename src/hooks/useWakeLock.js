import { useEffect, useRef } from 'react';

/**
 * Mantém a tela ativa usando a Screen Wake Lock API.
 * Reconecta automaticamente quando a aba volta ao foco.
 */
export function useWakeLock() {
  const wakeLockRef = useRef(null);

  const acquire = async () => {
    if (!('wakeLock' in navigator)) return;
    try {
      wakeLockRef.current = await navigator.wakeLock.request('screen');
    } catch {
      // Silencioso — pode falhar se o dispositivo não suportar
    }
  };

  useEffect(() => {
    acquire();

    // Reativa quando a aba volta ao foco (Wake Lock é liberado ao minimizar)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        acquire();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      wakeLockRef.current?.release().catch(() => {});
    };
  }, []);
}