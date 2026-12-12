import React from 'react';
import { OctagonX } from 'lucide-react';
import { stopAllAudio, playAudio } from '@/lib/audioManager';
import { base44 } from '@/api/base44Client';

export default function CancelButton() {
  const handleCancel = async () => {
    stopAllAudio();
    // Try to play "Comando Cancelado" audio
    try {
      const sons = await base44.entities.Sons_Sistema.filter({ identificador_botao: 'Comando_Cancelado' });
      if (sons.length > 0 && sons[0].arquivo_audio) {
        const audio = new Audio(sons[0].arquivo_audio);
        audio.play().catch(() => {});
      }
    } catch (e) {


      // silently fail
    }};
  return null;








}