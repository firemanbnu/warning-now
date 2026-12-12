import { useState, useRef } from 'react';
import { playLocalSound } from '@/hooks/usePlaySound';
import { stopAllAudio } from '@/lib/audioManager';
import { base44 } from '@/api/base44Client';
import { useDespacho } from '@/lib/DespachoContext';

// SESSION_ID da máquina principal — criado em todos os dispositivos
const SESSION_ID = typeof window !== 'undefined'
  ? (window.__despacho_session_id ??= Math.random().toString(36).slice(2))
  : 'srv';

function getSupSessionId() {
  if (typeof window === 'undefined') return 'SUP_srv';
  return (window.__supervisor_session_id ??= 'SUP_' + Math.random().toString(36).slice(2));
}

/**
 * @param {boolean} soRemoto - força modo remoto (usado explicitamente pelo Supervisor page)
 * @param {string} sessionIdOverride - SESSION_ID alternativo
 */
export function useDisparo({ soRemoto = false, sessionIdOverride = null } = {}) {
  const { user } = useDespacho();
  // Supervisor dispara remotamente — EXCETO se este usuário for a Máquina Principal (campo do banco)
  const isSupervisor = !!user?.is_supervisor && !user?.is_maquina_principal;
  const effectiveSoRemoto = soRemoto || isSupervisor;
  // SUP_ session ID só é criado (e portanto só existe em window) quando este hook opera em modo remoto
  const effectiveSessionId = sessionIdOverride || (effectiveSoRemoto ? getSupSessionId() : SESSION_ID);
  const [ativo, setAtivo] = useState(null);
  const clearTimerRef = useRef(null);

  const cancelar = () => {
    setAtivo(null);
    clearTimeout(clearTimerRef.current);

    if (effectiveSoRemoto) {
      // Envia cancelamento remoto para a máquina principal
      base44.entities.ComandoRemoto.create({
        tipo: 'Comando_Cancelado',
        enviado_por: effectiveSessionId,
        status: 'pendente',
        maquina_alvo_email: 'BROADCAST',
      }).catch(() => {});
    } else {
      stopAllAudio();
      base44.entities.Sons_Sistema
        .filter({ identificador_botao: 'Comando_Cancelado' })
        .then(sons => {
          if (sons[0]?.arquivo_audio) {
            new Audio(sons[0].arquivo_audio).play().catch(() => {});
          }
        })
        .catch(() => {});
    }
  };

  const disparar = async (identificador) => {
    // Segundo toque → cancela
    if (ativo !== null) {
      cancelar();
      return;
    }

    setAtivo(identificador);
    clearTimerRef.current = setTimeout(() => setAtivo(null), 5000);

    if (!effectiveSoRemoto) {
      // Toca localmente na máquina principal e para de piscar quando terminar
      await playLocalSound(identificador);
      clearTimeout(clearTimerRef.current);
      setAtivo(null);
    }

    // Registra no histórico
    try {
      await base44.entities.Historico_Acionamentos.create({
        tipo_comando: identificador,
        usuario_email: user?.email || 'desconhecido',
        usuario_nome: user?.full_name || 'Desconhecido',
        is_supervisor: !!user?.is_supervisor,
        data_hora: new Date().toISOString(),
      });
    } catch {
      // falha silenciosa
    }

    // Envia broadcast para todos os outros dispositivos
    try {
      await base44.entities.ComandoRemoto.create({
        tipo: identificador,
        enviado_por: effectiveSessionId,
        status: 'pendente',
        maquina_alvo_email: 'BROADCAST',
      });
    } catch {
      // falha silenciosa
    }
  };

  return { disparar, cancelar, ativo };
}