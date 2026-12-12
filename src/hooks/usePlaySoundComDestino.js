import { useState, useRef, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { playAudio, stopAllAudio } from '@/lib/audioManager';

export function usePlaySoundComDestino({ user, maquinas = [] }) {
  const [pendente, setPendente] = useState(null);

  // Refs para sempre ter valores atuais dentro dos callbacks
  const userRef = useRef(user);
  const maquinasRef = useRef(maquinas);

  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { maquinasRef.current = maquinas; }, [maquinas]);

  const playLocal = async (identificador) => {
    stopAllAudio();
    if (identificador.includes('__')) {
      const [id1, id2] = identificador.split('__');
      const [s1, s2] = await Promise.all([
        base44.entities.Sons_Sistema.filter({ identificador_botao: id1 }),
        base44.entities.Sons_Sistema.filter({ identificador_botao: id2 }),
      ]);
      if (s1.length > 0 && s1[0].arquivo_audio) {
        playAudio(s1[0].arquivo_audio, () => {
          if (s2.length > 0 && s2[0].arquivo_audio) {
            new Audio(s2[0].arquivo_audio).play().catch(() => {});
          }
        });
      }
    } else {
      const sons = await base44.entities.Sons_Sistema.filter({ identificador_botao: identificador });
      if (sons.length > 0 && sons[0].arquivo_audio) {
        playAudio(sons[0].arquivo_audio);
      }
    }
  };

  const enviarParaCentral = async (identificador) => {
    const u = userRef.current;
    const ms = maquinasRef.current;
    for (const maquina of ms) {
      await base44.entities.ComandoRemoto.create({
        tipo: identificador,
        enviado_por: u?.email || 'desconhecido',
        status: 'pendente',
        maquina_alvo_email: maquina.email,
      });
    }
  };

  const play = (identificador) => {
    const u = userRef.current;
    const ms = maquinasRef.current;
    const devePerguntar = ms.length > 0 && !u?.is_maquina_principal;

    if (devePerguntar) {
      setPendente({ identificador });
    } else {
      playLocal(identificador);
    }
  };

  const confirmar = async (destino) => {
    if (!pendente) return;
    if (destino === 'central') {
      await enviarParaCentral(pendente.identificador);
    } else {
      await playLocal(pendente.identificador);
    }
    setPendente(null);
  };

  const cancelar = () => setPendente(null);

  return { play, pendente, confirmar, cancelar };
}