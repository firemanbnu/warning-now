import { base44 } from '@/api/base44Client';
import { playAudio, stopAllAudio } from '@/lib/audioManager';

/**
 * Toca um som localmente (usado apenas na máquina principal).
 * Suporta encadeamento: "ID1__ID2"
 */
export async function playLocalSound(identificador) {
  stopAllAudio();
  if (identificador.includes('__')) {
    const [id1, id2] = identificador.split('__');
    const [s1, s2] = await Promise.all([
      base44.entities.Sons_Sistema.filter({ identificador_botao: id1 }),
      base44.entities.Sons_Sistema.filter({ identificador_botao: id2 }),
    ]);
    if (s1.length > 0 && s1[0].arquivo_audio) {
      await new Promise((resolve) => {
        playAudio(s1[0].arquivo_audio, async () => {
          if (s2.length > 0 && s2[0].arquivo_audio) {
            await new Promise((res) => {
              const a2 = new Audio(s2[0].arquivo_audio);
              a2.volume = 0.35;
              a2.onended = res;
              a2.onerror = res;
              a2.play().catch(res);
            });
          }
          resolve();
        });
      });
    }
  } else {
    const sons = await base44.entities.Sons_Sistema.filter({ identificador_botao: identificador });
    if (sons.length > 0 && sons[0].arquivo_audio) {
      await playAudio(sons[0].arquivo_audio);
    }
  }
}