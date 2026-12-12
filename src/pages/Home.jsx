import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Users, Truck, Radio, Megaphone, Bell, Eye, PlayCircle, TestTube } from 'lucide-react';
import ClockHeader from '@/components/soundboard/ClockHeader';
import ActionButton from '@/components/soundboard/ActionButton';
import CancelButton from '@/components/soundboard/CancelButton';
import SectionLabel from '@/components/soundboard/SectionLabel';
import { chamarPorVoz, stopAllAudio } from '@/lib/audioManager';
import { NativeSelect, NativeSelectItem } from '@/components/ui/NativeSelect';
import { useDisparo } from '@/hooks/useDespacho';
import { useDespacho } from '@/lib/DespachoContext';
import PullToRefresh from '@/components/ui/PullToRefresh';

export default function Home() {
  const [selectedMilitar, setSelectedMilitar] = useState('');
  const { disparar, ativo } = useDisparo();
  const { user } = useDespacho();
  const queryClient = useQueryClient();

  const { data: efetivo = [] } = useQuery({
    queryKey: ['efetivo'],
    queryFn: () => base44.entities.Cadastro_Efetivo.filter({ status_ativo: true })
  });

  const handleRefresh = async () => {
    await queryClient.invalidateQueries();
  };

  const handleTTS = () => {
    if (!selectedMilitar) return;
    stopAllAudio();
    const texto = `${selectedMilitar}, compareça à central`;
    chamarPorVoz(texto);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <ClockHeader />

      <PullToRefresh onRefresh={handleRefresh}>
      <div className="flex-1 overflow-auto p-2 lg:p-4 space-y-3 w-full" data-scroll>
        <SectionLabel>Navegação</SectionLabel>
        









          

        <SectionLabel>Acionamentos Diretos</SectionLabel>

        {/* Layout Mobile */}
        <div className="grid grid-cols-3 gap-3 lg:hidden">
          <ActionButton label="CRS" icon={Megaphone} variant="orange" onClick={() => disparar('CRS')} isActive={ativo === 'CRS'} />
          <ActionButton label="GERAL" icon={Bell} variant="danger" size="lg" onClick={() => disparar('GERAL')} className="row-span-2" isActive={ativo === 'GERAL'} />
          <ActionButton label="Visita" icon={Eye} variant="success" onClick={() => disparar('Visita')} isActive={ativo === 'Visita'} />
          <ActionButton label="Teste Início" icon={TestTube} variant="default" onClick={() => disparar('Teste_Inicio')} isActive={ativo === 'Teste_Inicio'} />
          <ActionButton label="Teste Fim" icon={PlayCircle} variant="default" onClick={() => disparar('Teste_Fim')} isActive={ativo === 'Teste_Fim'} />
        </div>

        {/* Layout Tablet */}
        <div className="hidden lg:flex gap-4">
          {/* Esquerda: CRS, GERAL + TTS abaixo */}
          <div className="flex flex-col gap-3 flex-[2]">
            <div className="flex gap-4 h-64">
              <ActionButton label="CRS" icon={Megaphone} variant="orange" onClick={() => disparar('CRS')} isActive={ativo === 'CRS'} size="lg" className="flex-1 h-full" />
              <ActionButton label="GERAL" icon={Bell} variant="danger" onClick={() => disparar('GERAL')} isActive={ativo === 'GERAL'} size="lg" className="flex-1 h-full" />
            </div>
            {/* TTS abaixo de CRS+GERAL */}
            <SectionLabel>Síntese de Voz (TTS)</SectionLabel>
            <div className="p-4 rounded-xl bg-card border border-border space-y-3">
              <NativeSelect
                  value={selectedMilitar}
                  onValueChange={setSelectedMilitar}
                  placeholder="Selecione o Bombeiro..."
                  title="Selecionar Militar">
                {[...efetivo].sort((a, b) => a.nome_militar.localeCompare(b.nome_militar, 'pt-BR')).map((m) =>
                  <NativeSelectItem key={m.id} value={m.nome_militar}>
                    {m.nome_militar}
                  </NativeSelectItem>
                  )}
              </NativeSelect>
              <button
                  onClick={handleTTS}
                  disabled={!selectedMilitar}
                  className="w-full flex items-center justify-center gap-2 px-4 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 border-2 border-blue-400 text-white font-black text-2xl shadow-[0_0_18px_rgba(37,99,235,0.75)] transition-all disabled:cursor-not-allowed active:scale-95">
                <Megaphone className="w-5 h-5" />
                Acionar Chamado de Voz
              </button>
            </div>
          </div>
          {/* Direita: Visita, Teste Início e Teste Fim empilhados */}
          <div className="flex flex-col gap-3 flex-1">
            <ActionButton label="Visita" icon={Eye} variant="success" onClick={() => disparar('Visita')} isActive={ativo === 'Visita'} className="flex-1" />
            <ActionButton label="Teste Início" icon={TestTube} variant="default" onClick={() => disparar('Teste_Inicio')} isActive={ativo === 'Teste_Inicio'} className="flex-1" />
            <ActionButton label="Teste Fim" icon={PlayCircle} variant="default" onClick={() => disparar('Teste_Fim')} isActive={ativo === 'Teste_Fim'} className="flex-1" />
          </div>
        </div>

        {/* TTS — Mobile only */}
        <div className="lg:hidden">
          <SectionLabel>Síntese de Voz (TTS)</SectionLabel>
          <div className="p-4 rounded-xl bg-card border border-border space-y-3">
            <NativeSelect
                value={selectedMilitar}
                onValueChange={setSelectedMilitar}
                placeholder="Selecione o Bombeiro..."
                title="Selecionar Militar">
              {[...efetivo].sort((a, b) => a.nome_militar.localeCompare(b.nome_militar, 'pt-BR')).map((m) =>
                <NativeSelectItem key={m.id} value={m.nome_militar}>
                  {m.nome_militar}
                </NativeSelectItem>
                )}
            </NativeSelect>
            <button
                onClick={handleTTS}
                disabled={!selectedMilitar}
                className="w-full flex items-center justify-center gap-2 px-4 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 border-2 border-blue-400 text-white font-black text-2xl shadow-[0_0_18px_rgba(37,99,235,0.75)] transition-all disabled:cursor-not-allowed active:scale-95">
              <Megaphone className="w-5 h-5" />
              Acionar Chamado de Voz
            </button>
          </div>
        </div>

        <CancelButton />
      </div>
      </PullToRefresh>
    </div>);

}