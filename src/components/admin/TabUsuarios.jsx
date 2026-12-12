import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { ShieldCheck, ShieldOff, User, RefreshCw, Monitor, Eye, UserPlus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import SectionLabel from '@/components/soundboard/SectionLabel';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function TabUsuarios({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [novo, setNovo] = useState({ full_name: '', email: '', password: '', operator: true });
  const [criando, setCriando] = useState(false);

  const handleCriar = async (e) => {
    e.preventDefault();
    setCriando(true);
    try {
      await base44.functions.invoke('createUser', novo);
      toast.success(`Usuário "${novo.email}" criado.`);
      setNovo({ full_name: '', email: '', password: '', operator: true });
      setShowForm(false);
      await loadUsers();
    } catch (err) {
      toast.error(err?.message || 'Não foi possível criar o usuário.');
    } finally {
      setCriando(false);
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    const list = await base44.entities.User.list();
    setUsers(list);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleAdmin = async (u) => {
    if (u.id === currentUser?.id) {
      toast.error('Você não pode alterar sua própria permissão.');
      return;
    }
    const novoRole = u.role === 'admin' ? 'user' : 'admin';
    await base44.entities.User.update(u.id, { role: novoRole });
    setUsers(prev => prev.map(x => x.id === u.id ? { ...x, role: novoRole } : x));
    toast.success(novoRole === 'admin' ? 'Acesso admin concedido.' : 'Acesso admin revogado.');
  };

  const handleToggleMaquina = async (u) => {
    const novoValor = !u.is_maquina_principal;
    await base44.entities.User.update(u.id, { is_maquina_principal: novoValor });
    setUsers(prev => prev.map(x => x.id === u.id ? { ...x, is_maquina_principal: novoValor } : x));
    toast.success(novoValor ? `"${u.email}" definido como Máquina Principal.` : `"${u.email}" removido das Máquinas Principais.`);
  };

  const handleToggleSupervisor = async (u) => {
    const novoValor = !u.is_supervisor;
    await base44.entities.User.update(u.id, { is_supervisor: novoValor });
    setUsers(prev => prev.map(x => x.id === u.id ? { ...x, is_supervisor: novoValor } : x));
    toast.success(novoValor ? `"${u.email}" definido como Supervisor.` : `"${u.email}" removido dos Supervisores.`);
  };

  const admins = users.filter(u => u.role === 'admin');
  const regulares = users.filter(u => u.role !== 'admin');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-6 h-6 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const UserRow = ({ u }) => (
    <div className="flex items-center justify-between p-3 rounded-lg bg-card border border-border gap-3">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="w-8 h-8 rounded-full bg-secondary border border-border flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{u.full_name || '(sem nome)'}</p>
          <p className="text-xs text-muted-foreground truncate">{u.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0 flex-wrap justify-end">
        {u.id === currentUser?.id && (
          <Badge variant="outline" className="text-xs text-primary border-primary/30">Você</Badge>
        )}
        {u.is_maquina_principal && (
          <Badge className="text-xs bg-orange-500/20 text-orange-400 border-orange-500/30">Máquina Principal</Badge>
        )}
        {u.is_supervisor && (
          <Badge className="text-xs bg-violet-500/20 text-violet-400 border-violet-500/30">Supervisor</Badge>
        )}
        <div className="flex items-center gap-1.5">
          <Label className="text-xs text-muted-foreground">Admin</Label>
          <Switch
            checked={u.role === 'admin'}
            onCheckedChange={() => handleToggleAdmin(u)}
            disabled={u.id === currentUser?.id}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Label className="text-xs text-muted-foreground">Supervisor</Label>
          <Switch
            checked={!!u.is_supervisor}
            onCheckedChange={() => handleToggleSupervisor(u)}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Label className="text-xs text-muted-foreground">Máq. Principal</Label>
          <Switch
            checked={!!u.is_maquina_principal}
            onCheckedChange={() => handleToggleMaquina(u)}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-sm text-primary flex-1 mr-3">
          <p className="font-semibold">Gestão de Acesso</p>
          <p className="text-xs mt-1 text-primary/70">Usuários com admin ativado acessam esta área de cadastros.</p>
        </div>
        <div className="flex flex-col gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={loadUsers} className="gap-2">
            <RefreshCw className="w-4 h-4" /> Atualizar
          </Button>
          <Button size="sm" onClick={() => setShowForm(v => !v)} className="gap-2">
            <UserPlus className="w-4 h-4" /> Novo usuário
          </Button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCriar} className="p-4 rounded-xl bg-card border border-border space-y-3">
          <p className="text-sm font-semibold text-foreground">Criar usuário</p>
          <Input placeholder="Nome completo" value={novo.full_name} onChange={e => setNovo({ ...novo, full_name: e.target.value })} required />
          <Input type="email" placeholder="E-mail" value={novo.email} onChange={e => setNovo({ ...novo, email: e.target.value })} required />
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" checked={novo.operator} onChange={e => setNovo({ ...novo, operator: e.target.checked })} />
            Operador de central (entra só com o e-mail, sem senha)
          </label>
          {!novo.operator && (
            <Input type="text" placeholder="Senha (mín. 8 caracteres)" value={novo.password} onChange={e => setNovo({ ...novo, password: e.target.value })} minLength={8} required />
          )}
          <p className="text-xs text-muted-foreground">Operador entra só com o e-mail. Quem for administrador deve ser criado com senha ou receber a permissão Admin depois (e então passa a exigir senha).</p>
          <div className="flex gap-2">
            <Button type="submit" disabled={criando}>{criando ? 'Criando...' : 'Criar'}</Button>
            <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancelar</Button>
          </div>
        </form>
      )}

      <div className="flex gap-4 text-sm text-muted-foreground flex-wrap">
        <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-primary" />{admins.length} admins</span>
        <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-violet-400" />{users.filter(u => u.is_supervisor).length} supervisores</span>
        <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5" />{regulares.length} usuários</span>
      </div>

      <SectionLabel>Administradores ({admins.length})</SectionLabel>
      <div className="space-y-2">
        {admins.length === 0 && <p className="text-sm text-muted-foreground text-center py-2">Nenhum admin.</p>}
        {admins.map(u => <UserRow key={u.id} u={u} />)}
      </div>

      <SectionLabel>Usuários Regulares ({regulares.length})</SectionLabel>
      <div className="space-y-2">
        {regulares.length === 0 && <p className="text-sm text-muted-foreground text-center py-2">Nenhum usuário regular.</p>}
        {regulares.map(u => <UserRow key={u.id} u={u} />)}
      </div>
    </div>
  );
}