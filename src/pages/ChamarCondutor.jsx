import React from 'react';
import ClockHeader from '@/components/soundboard/ClockHeader';
import ActionButton from '@/components/soundboard/ActionButton';
import CancelButton from '@/components/soundboard/CancelButton';
import SectionLabel from '@/components/soundboard/SectionLabel';
import { useDisparo } from '@/hooks/useDespacho';
import { CONDUTORES } from '@/lib/soundButtons';

export default function ChamarCondutor() {
  const { disparar, ativo } = useDisparo();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <ClockHeader />
      <div className="flex-1 overflow-auto p-4 lg:p-6 space-y-5 w-full">
        <h2 className="text-lg font-bold text-foreground pt-1">Chamar Condutor</h2>

        <SectionLabel>Selecione o Condutor</SectionLabel>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
          {CONDUTORES.map((c) => (
            <ActionButton key={c.id} label={c.label} icon={c.icon} variant="primary" onClick={() => disparar(c.id)} isActive={ativo === c.id} />
          ))}
        </div>

        <CancelButton />
      </div>
    </div>
  );
}