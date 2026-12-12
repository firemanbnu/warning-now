import { useState, useEffect } from 'react';

export function useMobileDetect() {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' && (window.innerWidth < 768 || 'ontouchstart' in window)
  );

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768 || 'ontouchstart' in window);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  return isMobile;
}