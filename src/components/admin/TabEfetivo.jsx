import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Trash2, Plus, Users, Pencil, Check, X } from 'lucide-react';
import SectionLabel from '@/components/soundboard/SectionLabel';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function TabEfetivo() {
  const queryClient = useQueryClient();
  const [novoNome, setNovoNome] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editNome, setEditNome] = useState('');

  const { data: efetivo = [] } = useQuery({
    queryKey: ['efetivo_admin'],
    queryFn: () => base44.entities.Cadastro_Efetivo.list(),
  });

  const sorted = [...efetivo].sort((a, b) => a.nome_militar.localeCompare(b.nome_militar, 'pt-BR'));
  const ativos = sorted.filter(m => m.status_ativo);
  const inativos = sorted.filter(m => !m.status_ativo);

  const handleAdd = async () => {
    const nome = novoNome.trim();
    if (!nome) return;
    const duplicado = efetivo.some(m => m.nome_militar.toLowerCase() === nome.toLowerCase());
    if (duplicado) {
      toast.error('Já existe um militar com esse nome.');
      return;
    }
    await base44.entities.Cadastro_Efetivo.create({ nome_militar: nome, status_ativo: true });
    queryClient.invalidateQueries({ queryKey: ['efetivo_admin'] });
    queryClient.invalidateQueries({ queryKey: ['efetivo'] });
    setNovoNome('');
    toast.success('Militar adicionado.');
  };

  const handleToggle = async (m) => {
    await base44.entities.Cadastro_Efetivo.update(m.id, { status_ativo: !m.status_ativo });
    queryClient.invalidateQueries({ queryKey: ['efetivo_admin'] });
    queryClient.invalidateQueries({ queryKey: ['efetivo'] });
  };

  const handleDelete = async (id) => {
    await base44.entities.Cadastro_Efetivo.delete(id);
    queryClient.invalidateQueries({ queryKey: ['efetivo_admin'] });
    queryClient.invalidateQueries({ queryKey: ['efetivo'] });
    toast.success('Militar removido.');
  };

  const handleEditSave = async (id) => {
    const nome = editNome.trim();
    if (!nome) return;
    const duplicado = efetivo.some(m => m.id !== id && m.nome_militar.toLowerCase() === nome.toLowerCase());
    if (duplicado) {
      toast.error('Já existe um militar com esse nome.');
      return;
    }
    await base44.entities.Cadastro_Efetivo.update(id, { nome_militar: nome });
    queryClient.invalidateQueries({ queryKey: ['efetivo_admin'] });
    queryClient.invalidateQueries({ queryKey: ['efetivo'] });
    setEditingId(null);
    toast.success('Nome atualizado.');
  };

  const MilitarRow = ({ m }) => (
    <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border gap-3">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Users className="w-4 h-4 text-accent shrink-0" />
        {editingId === m.id ? (
          <Input
            value={editNome}
            onChange={(e) => setEditNome(e.target.value)}
            className="bg-secondary border-border h-8 text-sm flex-1"
            onKeyDown={(e) => { if (e.key === 'Enter') handleEditSave(m.id); if (e.key === 'Escape') setEditingId(null); }}
            autoFocus
          />
        ) : (
          <span className="text-sm font-medium text-foreground truncate">{m.nome_militar}</span>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {editingId === m.id ? (
          <>
            <button onClick={() => handleEditSave(m.id)} className="p-1.5 rounded hover:bg-emerald-500/20 text-emerald-400 transition-all"><Check className="w-4 h-4" /></button>
            <button onClick={() => setEditingId(null)} className="p-1.5 rounded hover:bg-secondary text-muted-foreground transition-all"><X className="w-4 h-4" /></button>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">Ativo</Label>
              <Switch checked={m.status_ativo ?? true} onCheckedChange={() => handleToggle(m)} />
            </div>
            <button
              onClick={() => { setEditingId(m.id); setEditNome(m.nome_militar); }}
              className="p-1.5 rounded hover:bg-primary/20 text-primary transition-all"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button onClick={() => handleDelete(m.id)} className="p-1.5 rounded hover:bg-destructive/20 text-destructive transition-all">
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <SectionLabel>Adicionar Militar</SectionLabel>
      <div className="flex gap-2">
        <Input
          placeholder="Nome completo do militar..."
          value={novoNome}
          onChange={(e) => setNovoNome(e.target.value)}
          className="bg-secondary border-border flex-1"
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <Button onClick={handleAdd} disabled={!novoNome.trim()} className="gap-2 shrink-0">
          <Plus className="w-4 h-4" /> Adicionar
        </Button>
      </div>

      <div className="flex gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />{ativos.length} ativos</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-muted-foreground inline-block" />{inativos.length} inativos</span>
      </div>

      <SectionLabel>Militares Ativos ({ativos.length})</SectionLabel>
      <div className="space-y-2">
        {ativos.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhum militar ativo.</p>}
        {ativos.map((m) => <MilitarRow key={m.id} m={m} />)}
      </div>

      {inativos.length > 0 && (
        <>
          <SectionLabel>Militares Inativos ({inativos.length})</SectionLabel>
          <div className="space-y-2 opacity-60">
            {inativos.map((m) => <MilitarRow key={m.id} m={m} />)}
          </div>
        </>
      )}
    </div>
  );
}