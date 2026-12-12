import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Upload, Trash2, Volume2, Play, CheckCircle } from 'lucide-react';
import SectionLabel from '@/components/soundboard/SectionLabel';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectGroup, NativeSelectItem } from '@/components/ui/NativeSelect';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const GRUPOS = {
  'Acionamentos Diretos': ['GERAL', 'CRS', 'Visita', 'Teste_Inicio', 'Teste_Fim', 'Comando_Cancelado'],
  'Condutores': ['Condutor_CCI_F2', 'Condutor_F3', 'Condutor_Reserva_Tecnica', 'Condutor_CRS', 'Condutor_SME'],
  'Equipagens': ['Equipagem_F2', 'Equipagem_F3', 'Equipagem_Reserva_Tecnica', 'Equipagem_CRS', 'Equipagem_SME', 'Operador_Central_Faisca', 'Todas_Equipagens'],
  'Funções (Chamados Diversos)': ['Chefe_Equipe', 'Lider_Resgate', 'Gerente_Secao', 'Instrucao', 'Atividade_Fisica', 'J4', 'BDS', 'Troca_Turno'],
  'Locais (Chamados Diversos)': ['Sala_Instrucao', 'Patio_Viaturas', 'Patio_Manobras', 'Academia', 'Sala_Chefe_Equipe', 'Sala_Gerencia'],
};

const ALL_IDS = Object.values(GRUPOS).flat();

export default function TabSons() {
  const queryClient = useQueryClient();
  const [selIdentificador, setSelIdentificador] = useState('');
  const [audioFile, setAudioFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [playingId, setPlayingId] = useState(null);

  const { data: sons = [] } = useQuery({
    queryKey: ['sons'],
    queryFn: () => base44.entities.Sons_Sistema.list(),
  });

  const sonMap = Object.fromEntries(sons.map(s => [s.identificador_botao, s]));

  const handleUploadSound = async () => {
    if (!selIdentificador || !audioFile) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: audioFile });
      const existing = sonMap[selIdentificador];
      if (existing) {
        await base44.entities.Sons_Sistema.update(existing.id, { arquivo_audio: file_url });
      } else {
        await base44.entities.Sons_Sistema.create({ identificador_botao: selIdentificador, arquivo_audio: file_url });
      }
      queryClient.invalidateQueries({ queryKey: ['sons'] });
      setAudioFile(null);
      setSelIdentificador('');
      toast.success('Áudio salvo com sucesso!');
    } catch (e) {
      console.error('Falha ao salvar áudio', e);
      toast.error(`Não foi possível salvar o áudio: ${e?.message || 'erro desconhecido'}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    await base44.entities.Sons_Sistema.delete(id);
    queryClient.invalidateQueries({ queryKey: ['sons'] });
    toast.success('Áudio removido.');
  };

  const handlePlay = (id, url) => {
    setPlayingId(id);
    const a = new Audio(url);
    a.play();
    a.onended = () => setPlayingId(null);
  };

  return (
    <div className="space-y-5">
      <SectionLabel>Adicionar / Substituir Áudio</SectionLabel>
      <div className="p-4 rounded-xl bg-card border border-border space-y-3">
        <NativeSelect
          value={selIdentificador}
          onValueChange={setSelIdentificador}
          placeholder="Selecione o botão..."
          title="Selecionar Botão de Áudio"
        >
          {Object.entries(GRUPOS).map(([grupo, ids]) => (
            <NativeSelectGroup key={grupo} label={grupo}>
              {ids.map((id) => (
                <NativeSelectItem key={id} value={id} className="pl-4">
                  {id.replace(/_/g, ' ')}{sonMap[id] ? ' ✓' : ''}
                </NativeSelectItem>
              ))}
            </NativeSelectGroup>
          ))}
        </NativeSelect>

        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Arquivo de áudio (MP3, WAV, OGG)</p>
          <Input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files[0])} className="bg-secondary border-border" />
        </div>

        {audioFile && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-primary/10 border border-primary/20">
            <Volume2 className="w-4 h-4 text-primary" />
            <span className="text-xs text-primary truncate">{audioFile.name}</span>
          </div>
        )}

        <Button onClick={handleUploadSound} disabled={!selIdentificador || !audioFile || uploading} className="w-full gap-2">
          <Upload className="w-4 h-4" />
          {uploading ? 'Enviando...' : 'Salvar Áudio'}
        </Button>
      </div>

      <SectionLabel>Status dos Áudios por Grupo</SectionLabel>
      {Object.entries(GRUPOS).map(([grupo, ids]) => (
        <div key={grupo} className="space-y-2">
          <p className="text-xs font-semibold text-accent uppercase tracking-wider">{grupo}</p>
          {ids.map((id) => {
            const s = sonMap[id];
            return (
              <div key={id} className="flex items-center justify-between p-3 rounded-lg bg-card border border-border">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {s ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-muted shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="text-sm font-medium text-foreground block truncate">{id.replace(/_/g, ' ')}</span>
                    {s ? (
                      <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-500/30 mt-0.5">com áudio</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-muted-foreground mt-0.5">sem áudio</Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  {s?.arquivo_audio && (
                    <button
                      onClick={() => handlePlay(s.id, s.arquivo_audio)}
                      className="p-1.5 rounded hover:bg-primary/20 text-primary transition-all"
                      title="Testar"
                    >
                      <Play className={`w-4 h-4 ${playingId === s.id ? 'animate-pulse' : ''}`} />
                    </button>
                  )}
                  {s && (
                    <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded hover:bg-destructive/20 text-destructive transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}