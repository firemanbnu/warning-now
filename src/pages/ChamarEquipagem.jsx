import React from 'react';
import ClockHeader from '@/components/soundboard/ClockHeader';
import ActionButton from '@/components/soundboard/ActionButton';
import SectionLabel from '@/components/soundboard/SectionLabel';
import CancelButton from '@/components/soundboard/CancelButton';
import { useDisparo } from '@/hooks/useDespacho';
import { EQUIPAGENS } from '@/lib/soundButtons';

export default function ChamarEquipagem() {
  const { disparar, ativo } = useDisparo();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <ClockHeader />
      <div className="flex-1 overflow-auto p-4 lg:p-6 space-y-5 w-full">
        <h2 className="text-lg font-bold text-foreground pt-1">Chamar Equipagem</h2>

        <SectionLabel>Selecione a Equipagem</SectionLabel>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
          {EQUIPAGENS.map((e) => (
            <ActionButton
              key={e.id}
              label={e.label}
              icon={e.icon}
              variant={e.id === 'Todas_Equipagens' ? 'danger' : 'accent'}
              onClick={() => disparar(e.id)}
              isActive={ativo === e.id}
              className={e.id === 'Todas_Equipagens' ? 'col-span-2' : ''}
            />
          ))}
        </div>

        <CancelButton />
      </div>
    </div>
  );
}