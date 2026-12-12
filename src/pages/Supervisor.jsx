import React, { useState, useEffect } from 'react';
import { Bell, Megaphone, Eye, TestTube, PlayCircle, OctagonX, ShieldHalf, AlertTriangle, MapPin, Loader2 } from 'lucide-react';
import ClockHeader from '@/components/soundboard/ClockHeader';
import ActionButton from '@/components/soundboard/ActionButton';
import SectionLabel from '@/components/soundboard/SectionLabel';
import { useDisparo } from '@/hooks/useDespacho';
import { useDespacho } from '@/lib/DespachoContext';
import { Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { NativeSelect, NativeSelectItem } from '@/components/ui/NativeSelect';
import { useGeoValidacao } from '@/hooks/useGeoValidacao';
import { CONDUTORES, EQUIPAGENS, FUNCOES } from '@/lib/soundButtons';

export default function Supervisor() {
  const { user } = useDespacho();
  const { disparar, cancelar, ativo } = useDisparo({ soRemoto: true });
  const [selectedMilitar, setSelectedMilitar] = useState('');
  const { distancia, validado, carregando, erro, raio, precisao, tentarNovamente } = useGeoValidacao();

  const [availableVoices, setAvailableVoices] = useState([]);
  const [showVoices, setShowVoices] = useState(false);

  useEffect(() => {
    const load = () => setAvailableVoices(window.speechSynthesis?.getVoices() || []);
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  const { data: efetivo = [] } = useQuery({
    queryKey: ['efetivo'],
    queryFn: () => base44.entities.Cadastro_Efetivo.filter({ status_ativo: true }),
  });

  // Acesso restrito a supervisores e admins
  if (user && !user.is_supervisor && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const handleTTSRemoto = async () => {
    if (!selectedMilitar) return;
    const texto = `${selectedMilitar}, compareça à sala do Chefe de Equipe`;
    // Reutiliza o mesmo SUP_ SESSION_ID do useDespacho para consistência
    const supId = window.__supervisor_session_id ??= 'SUP_' + Math.random().toString(36).slice(2);
    await base44.entities.ComandoRemoto.create({
      tipo: 'TTS',
      texto_tts: texto,
      enviado_por: supId,
      status: 'pendente',
      maquina_alvo_email: 'BROADCAST',
    });
    setSelectedMilitar('');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <ClockHeader />
      <div className="flex-1 overflow-auto p-4 space-y-5 max-w-2xl mx-auto w-full">

        {/* Banner identificador */}
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-violet-500/10 border border-violet-500/30">
          <ShieldHalf className="w-5 h-5 text-violet-400 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-violet-300">Painel do Supervisor</p>
            <p className="text-xs text-violet-400/70">Comandos enviados remotamente à Máquina Principal</p>
          </div>
        </div>

        {/* Status de Validação Geográfica */}
        {carregando ? (
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-primary/10 border border-primary/30">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <p className="text-xs text-primary/70">Verificando localização...</p>
          </div>
        ) : validado ? (
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
            <MapPin className="w-5 h-5 text-emerald-400 shrink-0" />
            <p className="text-xs text-emerald-300">✓ Localizado próximo à base ({distancia?.toFixed(0)}m). Acionamentos habilitados.</p>
          </div>
        ) : (
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-destructive/10 border border-destructive/30">
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0" />
            <div>
              <p className="text-xs font-semibold text-destructive">Localização Inválida</p>
              <p className="text-xs text-destructive/70">{erro || `Você está a ${distancia?.toFixed(0)}m da base (precisão do GPS: ±${precisao?.toFixed(0)}m). Máximo: ${raio}m. Acionamentos desabilitados.`}</p>
              <button type="button" onClick={tentarNovamente} className="mt-1 text-xs font-semibold text-destructive underline">Tentar novamente</button>
            </div>
          </div>
        )}

        {/* Acionamentos Diretos */}
        <SectionLabel>Acionamentos Diretos</SectionLabel>
        <div className={`grid grid-cols-3 gap-3 ${!validado || carregando ? 'opacity-40 pointer-events-none' : ''}`}>
          <ActionButton label="CRS" icon={Megaphone} variant="orange" onClick={() => disparar('CRS')} isActive={ativo === 'CRS'} disabled={!validado || carregando} />
          <ActionButton label="GERAL" icon={Bell} variant="danger" size="lg" onClick={() => disparar('GERAL')} className="row-span-2" isActive={ativo === 'GERAL'} disabled={!validado || carregando} />
          <ActionButton label="Visita" icon={Eye} variant="success" onClick={() => disparar('Visita')} isActive={ativo === 'Visita'} disabled={!validado || carregando} />
          <ActionButton label="Teste Início" icon={TestTube} variant="default" onClick={() => disparar('Teste_Inicio')} isActive={ativo === 'Teste_Inicio'} disabled={!validado || carregando} />
          <ActionButton label="Teste Fim" icon={PlayCircle} variant="default" onClick={() => disparar('Teste_Fim')} isActive={ativo === 'Teste_Fim'} disabled={!validado || carregando} />
        </div>

        {/* Chamar Condutor */}
        <SectionLabel>Chamar Condutor</SectionLabel>
        <div className={`grid grid-cols-2 lg:grid-cols-3 gap-3 ${!validado || carregando ? 'opacity-40 pointer-events-none' : ''}`}>
          {CONDUTORES.map((c) => (
            <ActionButton key={c.id} label={c.label} icon={c.icon} variant="primary" onClick={() => disparar(c.id)} isActive={ativo === c.id} disabled={!validado || carregando} />
          ))}
        </div>

        {/* Chamar Equipagem */}
        <SectionLabel>Chamar Equipagem</SectionLabel>
        <div className={`grid grid-cols-2 lg:grid-cols-3 gap-3 ${!validado || carregando ? 'opacity-40 pointer-events-none' : ''}`}>
          {EQUIPAGENS.map((e) => (
            <ActionButton key={e.id} label={e.label} icon={e.icon} variant={e.id === 'Todas_Equipagens' ? 'danger' : 'accent'} onClick={() => disparar(e.id)} isActive={ativo === e.id} disabled={!validado || carregando} className={e.id === 'Todas_Equipagens' ? 'col-span-2' : ''} />
          ))}
        </div>

        {/* Chamados Diversos */}
        <SectionLabel>Chamados Diversos</SectionLabel>
        <div className={`grid grid-cols-2 lg:grid-cols-3 gap-3 ${!validado || carregando ? 'opacity-40 pointer-events-none' : ''}`}>
          {FUNCOES.map((f) => (
            <ActionButton key={f.id} label={f.label} icon={f.icon} variant="purple" onClick={() => disparar(f.id)} isActive={ativo === f.id} disabled={!validado || carregando} />
          ))}
        </div>

        {/* Síntese de Voz (TTS) */}
        <SectionLabel>Síntese de Voz (TTS)</SectionLabel>
        <div className="p-4 rounded-xl bg-card border border-border space-y-3">
          <NativeSelect
            value={selectedMilitar}
            onValueChange={setSelectedMilitar}
            placeholder="Selecione o militar..."
            title="Selecionar Militar"
            disabled={!validado || carregando}
          >
            {[...efetivo].sort((a, b) => a.nome_militar.localeCompare(b.nome_militar, 'pt-BR')).map((m) => (
              <NativeSelectItem key={m.id} value={m.nome_militar}>
                {m.nome_militar}
              </NativeSelectItem>
            ))}
          </NativeSelect>
          <ActionButton
            label="Acionar Chamado de Voz"
            icon={Megaphone}
            variant="danger"
            size="lg"
            onClick={handleTTSRemoto}
            disabled={!selectedMilitar || !validado || carregando}
            className="w-full"
          />
        </div>

        {/* Debug: listar vozes disponíveis */}
        <div className="p-3 rounded-xl bg-card border border-border space-y-2">
          <button
            onClick={() => setShowVoices(v => !v)}
            className="w-full text-xs text-muted-foreground underline text-left"
          >
            {showVoices ? '▲ Ocultar vozes' : '▼ Ver vozes disponíveis no dispositivo'}
          </button>
          {showVoices && (
            <div className="space-y-1 max-h-48 overflow-auto">
              {availableVoices.map((v, i) => (
                <div key={i} className="text-xs font-mono text-foreground bg-secondary px-2 py-1 rounded">
                  {v.name} — {v.lang}
                </div>
              ))}
              {availableVoices.length === 0 && (
                <p className="text-xs text-muted-foreground">Nenhuma voz encontrada.</p>
              )}
            </div>
          )}
        </div>

        {/* Cancelar */}
        <button
          onClick={cancelar}
          disabled={!validado || carregando}
          className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl bg-destructive/20 hover:bg-destructive/30 border-2 border-destructive/50 text-destructive font-bold text-base transition-all duration-150 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
        >
          <OctagonX className="w-6 h-6" />
          Cancelar Último Comando
        </button>

      </div>
    </div>
  );
}