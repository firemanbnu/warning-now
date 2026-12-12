import React from 'react';
import { Radio } from 'lucide-react';
import ClockHeader from '@/components/soundboard/ClockHeader';
import ActionButton from '@/components/soundboard/ActionButton';
import SectionLabel from '@/components/soundboard/SectionLabel';
import CancelButton from '@/components/soundboard/CancelButton';
import { useDisparo } from '@/hooks/useDespacho';
import { FUNCOES } from '@/lib/soundButtons';



export default function ChamadosDiversos() {
  const { disparar, ativo } = useDisparo();

  const handleFuncaoClick = (funcao) => {
    disparar(funcao.id);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <ClockHeader />
      <div className="flex-1 overflow-auto p-4 lg:p-6 space-y-5 w-full">
        <h2 className="text-lg font-bold text-foreground pt-1">Chamados Diversos</h2>

        <SectionLabel>Selecione a Função</SectionLabel>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
          {FUNCOES.map((f) => (
            <ActionButton key={f.id} label={f.label} icon={f.icon} variant="purple" onClick={() => handleFuncaoClick(f)} />
          ))}
        </div>

        <CancelButton />
      </div>
    </div>
  );
}