import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { MapPin, Save, Navigation } from 'lucide-react';
import { toast } from 'sonner';
import { obterPosicao } from '@/lib/geoUtils';

const CHAVE = 'coordenadas_base';

export default function TabConfiguracao() {
  const queryClient = useQueryClient();
  const [salvando, setSalvando] = useState(false);
  const [obtendo, setObtendo] = useState(false);
  const [form, setForm] = useState({ latitude: '', longitude: '', raio_metros: 500 });

  const { data: configs = [] } = useQuery({
    queryKey: ['configuracao_base'],
    queryFn: () => base44.entities.Configuracao.filter({ chave: CHAVE }),
    onSuccess: (data) => {
      if (data.length > 0) {
        const c = data[0];
        setForm({ latitude: c.latitude ?? '', longitude: c.longitude ?? '', raio_metros: c.raio_metros ?? 500 });
      }
    },
  });

  const config = configs[0];

  // Inicializa form quando config carrega
  React.useEffect(() => {
    if (config) {
      setForm({ latitude: config.latitude ?? '', longitude: config.longitude ?? '', raio_metros: config.raio_metros ?? 500 });
    }
  }, [config?.id]);

  const handleUsarLocalizacaoAtual = async () => {
    setObtendo(true);
    try {
      const pos = await obterPosicao();
      setForm((f) => ({ ...f, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
      toast.success('Localização obtida com sucesso!');
    } catch {
      toast.error('Não foi possível obter a localização. Verifique as permissões.');
    } finally {
      setObtendo(false);
    }
  };

  const handleSalvar = async () => {
    if (!form.latitude || !form.longitude) {
      toast.error('Informe latitude e longitude.');
      return;
    }
    setSalvando(true);
    try {
      const dados = {
        chave: CHAVE,
        latitude: parseFloat(form.latitude),
        longitude: parseFloat(form.longitude),
        raio_metros: parseInt(form.raio_metros) || 500,
      };
      if (config) {
        await base44.entities.Configuracao.update(config.id, dados);
      } else {
        await base44.entities.Configuracao.create(dados);
      }
      queryClient.invalidateQueries(['configuracao_base']);
      toast.success('Configuração salva!');
    } catch {
      toast.error('Erro ao salvar.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <MapPin className="w-5 h-5 text-primary" />
        <h3 className="text-base font-bold text-foreground">Localização da Base</h3>
      </div>
      <p className="text-sm text-muted-foreground">
        Defina as coordenadas da base. Apenas usuários dentro do raio configurado poderão acionar alarmes.
      </p>

      <button
        onClick={handleUsarLocalizacaoAtual}
        disabled={obtendo}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary/15 hover:bg-primary/25 border border-primary/30 text-primary font-semibold transition-all disabled:opacity-50"
      >
        <Navigation className="w-4 h-4" />
        {obtendo ? 'Obtendo localização...' : 'Usar Localização Atual como Base'}
      </button>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground font-medium">Latitude</label>
          <input
            type="number"
            step="any"
            value={form.latitude}
            onChange={(e) => setForm((f) => ({ ...f, latitude: e.target.value }))}
            placeholder="-23.5505"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground font-medium">Longitude</label>
          <input
            type="number"
            step="any"
            value={form.longitude}
            onChange={(e) => setForm((f) => ({ ...f, longitude: e.target.value }))}
            placeholder="-46.6333"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs text-muted-foreground font-medium">Raio permitido (metros)</label>
        <input
          type="number"
          value={form.raio_metros}
          onChange={(e) => setForm((f) => ({ ...f, raio_metros: e.target.value }))}
          className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
      </div>

      {config && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
          ✓ Base configurada em {config.latitude?.toFixed(5)}, {config.longitude?.toFixed(5)} — raio: {config.raio_metros}m
        </div>
      )}

      <button
        onClick={handleSalvar}
        disabled={salvando}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold transition-all disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        {salvando ? 'Salvando...' : 'Salvar Configuração'}
      </button>
    </div>
  );
}