import React from 'react';
import { Monitor, Smartphone } from 'lucide-react';

export default function DestinoAlarmeDialog({ onEscolher, onFechar }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
        <h2 className="text-base font-bold text-foreground text-center uppercase tracking-wide">
          Onde tocar o alarme?
        </h2>
        <p className="text-sm text-muted-foreground text-center">
          Escolha se o som deve ser emitido na Central (Máquina Principal) ou apenas neste aparelho.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => onEscolher('central')}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 border-orange-500/50 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 transition-all active:scale-95 font-semibold text-sm"
          >
            <Monitor className="w-8 h-8" />
            Central
          </button>
          <button
            onClick={() => onEscolher('local')}
            className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 border-primary/50 bg-primary/10 text-primary hover:bg-primary/20 transition-all active:scale-95 font-semibold text-sm"
          >
            <Smartphone className="w-8 h-8" />
            Este Aparelho
          </button>
        </div>
        <button
          onClick={onFechar}
          className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}