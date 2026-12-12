import { useState, useRef } from 'react';
import { base44 } from '@/api/base44Client';

// Mesmo SESSION_ID da sessão — deve bater com o do RemotoListener
// Exportado para ser reutilizável
export const SESSION_ID = typeof window !== 'undefined'
  ? (window.__despacho_session_id ??= Math.random().toString(36).slice(2))
  : 'srv';

/**
 * Variante do useDisparo para Supervisor:
 * Envia ComandoRemoto BROADCAST mas NÃO toca localmente.
 * A Máquina Principal receberá via RemotoListener e tocará lá.
 */
export function useSupervisorDisparo() {
  const [ativo, setAtivo] = useState(null);
  const clearTimerRef = useRef(null);

  const cancelar = () => {
    setAtivo(null);
    clearTimeout(clearTimerRef.current);
  };

  const disparar = async (identificador) => {
    // Segundo toque no mesmo estado → cancela
    if (ativo !== null) {
      cancelar();
      return;
    }

    setAtivo(identificador);
    clearTimerRef.current = setTimeout(() => setAtivo(null), 15000);

    try {
      await base44.entities.ComandoRemoto.create({
        tipo: identificador,
        enviado_por: SESSION_ID,
        status: 'pendente',
        maquina_alvo_email: 'BROADCAST',
      });
    } catch {
      // falha silenciosa
    }
  };

  return { disparar, cancelar, ativo };
}