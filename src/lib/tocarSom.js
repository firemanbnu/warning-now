import { base44 } from '@/api/base44Client';
import { stopAllAudio, playOne, speakPromise, getStopToken } from '@/lib/audioManager';
import { falaDoBotao } from '@/lib/soundLabels';

/**
 * Toca o som de um botão. Se não houver arquivo de áudio cadastrado, fala o nome do botão
 * com a voz sintetizada do aparelho. Aceita encadeamento "ID1__ID2".
 */
export async function tocarSom(identificador) {
  stopAllAudio();
  const token = getStopToken();
  for (const id of String(identificador).split('__')) {
    if (token !== getStopToken()) return; // cancelado no meio da sequência
    let url = null;
    try {
      const sons = await base44.entities.Sons_Sistema.filter({ identificador_botao: id });
      url = sons[0]?.arquivo_audio || null;
    } catch { /* sem rede: cai na voz */ }
    if (token !== getStopToken()) return;
    if (url) await playOne(url);
    else await speakPromise(falaDoBotao(id));
  }
}
