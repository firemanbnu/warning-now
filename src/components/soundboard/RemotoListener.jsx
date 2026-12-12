import { useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { playLocalSound } from '@/hooks/usePlaySound';
import { stopAllAudio, speakText } from '@/lib/audioManager';

const SESSION_ID = typeof window !== 'undefined'
  ? (window.__despacho_session_id ??= Math.random().toString(36).slice(2))
  : 'srv';

const POLL_INTERVAL = 15000; // 15 segundos
const RECENT_THRESHOLD_MS = 10 * 60 * 1000; // 10 minutos

/**
 * Escuta comandos remotos broadcast e executa o áudio APENAS na Máquina Principal.
 * Funciona igual em APK instalado e no navegador online:
 * - Assinatura em tempo real para resposta imediata
 * - Polling a cada 15s como fallback (navegador em segundo plano pode perder a assinatura)
 * - Ao montar, processa comandos pendentes recentes em vez de ignorá-los
 * - Dispara polling extra quando a aba volta ao foco
 */
export default function RemotoListener({ userEmail }) {
  const processedIds = useRef(new Set());
  const unsubscribeRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const visibilityHandlerRef = useRef(null);

  useEffect(() => {
    const processCommand = async (cmd, user) => {
      if (!cmd) return;
      if (cmd.maquina_alvo_email !== 'BROADCAST') return;
      if (cmd.status !== 'pendente') return;
      if (processedIds.current.has(cmd.id)) return;
      if (cmd.enviado_por === SESSION_ID) return;

      processedIds.current.add(cmd.id);

      // Comandos antigos demais — marca como executado sem tocar
      const createdDate = new Date(cmd.created_date);
      const ageMs = Date.now() - createdDate.getTime();
      if (ageMs > RECENT_THRESHOLD_MS) {
        base44.entities.ComandoRemoto.update(cmd.id, { status: 'executado' }).catch(() => {});
        return;
      }

      // Só a Máquina Principal toca áudio
      if (!user?.is_maquina_principal) return;

      if (cmd.tipo === 'Comando_Cancelado') {
        stopAllAudio();
        try {
          const sons = await base44.entities.Sons_Sistema.filter({ identificador_botao: 'Comando_Cancelado' });
          if (sons[0]?.arquivo_audio) {
            const ac = new Audio(sons[0].arquivo_audio);
            ac.volume = 0.35;
            ac.play().catch(() => {});
          }
        } catch {}
      } else if (cmd.tipo === 'TTS' && cmd.texto_tts) {
        speakText(cmd.texto_tts);
      } else {
        playLocalSound(cmd.tipo);
      }

      base44.entities.ComandoRemoto.update(cmd.id, { status: 'executado' }).catch(() => {});
    };

    const pollPending = async () => {
      try {
        const user = await base44.auth.me();
        if (!user) return;

        const pending = await base44.entities.ComandoRemoto.filter({
          maquina_alvo_email: 'BROADCAST',
          status: 'pendente'
        });

        for (const cmd of pending) {
          if (!processedIds.current.has(cmd.id)) {
            await processCommand(cmd, user);
          }
        }
      } catch {}
    };

    const initListener = async () => {
      try {
        const user = await base44.auth.me();
        if (!user) return;

        // Processa comandos pendentes recentes ao montar (não ignora)
        await pollPending();

        // Assinatura em tempo real para resposta imediata
        if (unsubscribeRef.current) {
          unsubscribeRef.current();
        }
        unsubscribeRef.current = base44.entities.ComandoRemoto.subscribe(async (event) => {
          if (event.type !== 'create') return;
          try {
            const u = await base44.auth.me();
            await processCommand(event.data, u);
          } catch {}
        });

        // Polling como fallback para navegador em segundo plano
        pollIntervalRef.current = setInterval(pollPending, POLL_INTERVAL);

        // Poll extra quando a aba volta ao foco
        visibilityHandlerRef.current = () => {
          if (document.visibilityState === 'visible') {
            pollPending();
          }
        };
        document.addEventListener('visibilitychange', visibilityHandlerRef.current);
        window.addEventListener('focus', visibilityHandlerRef.current);
      } catch (err) {
        console.error('[RemotoListener] Falha ao inicializar:', err);
      }
    };

    initListener();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
      if (visibilityHandlerRef.current) {
        document.removeEventListener('visibilitychange', visibilityHandlerRef.current);
        window.removeEventListener('focus', visibilityHandlerRef.current);
      }
    };
  }, []);

  return null;
}