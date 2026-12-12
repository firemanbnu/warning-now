import React, { useState } from 'react';
import { useDespacho } from '@/lib/DespachoContext';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Trash2, Shield, AlertTriangle, Monitor } from 'lucide-react';

import { toast } from 'sonner';
import ClockHeader from '@/components/soundboard/ClockHeader';

export default function Perfil() {
  const { user } = useDespacho();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const handleLogout = () => {
    base44.auth.logout('/login');
  };

  const handleDeleteAccount = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await base44.entities.User.delete(user.id);
      base44.auth.logout('/login');
    } catch {
      toast.error('Erro ao excluir conta. Tente novamente.');
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <ClockHeader />
      <div className="flex-1 p-4 max-w-2xl mx-auto w-full space-y-5">

        {/* Avatar e info */}
        <div className="flex flex-col items-center gap-3 py-6">
          <div className="w-20 h-20 rounded-full bg-primary/20 border-2 border-primary/40 flex items-center justify-center">
            <User className="w-10 h-10 text-primary" />
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">{user?.full_name || 'Usuário'}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            {user?.role === 'admin' && (
              <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/15 border border-primary/30">
                <Shield className="w-3 h-3 text-primary" />
                <span className="text-xs font-semibold text-primary">Administrador</span>
              </div>
            )}
          </div>
        </div>

        {/* Máquina Principal — status (somente leitura, definido pelo admin) */}
        {user?.is_maquina_principal && (
          <div className="flex items-center gap-3 px-4 py-4 rounded-xl bg-primary/15 border border-primary/40 text-primary">
            <Monitor className="w-5 h-5" />
            <div className="flex-1">
              <p className="font-semibold">Máquina Principal</p>
              <p className="text-xs text-primary/70">Este dispositivo toca os alarmes localmente</p>
            </div>
          </div>
        )}

        {/* Sair */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-4 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-foreground font-medium transition-all active:scale-95"
        >
          <LogOut className="w-5 h-5 text-muted-foreground" />
          Sair da conta
        </button>

        {/* Excluir conta */}
        <div className="space-y-2">
          {confirmDelete && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30">
              <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">
                Tem certeza? Esta ação é <strong>irreversível</strong> e excluirá permanentemente sua conta e todos os dados associados.
              </p>
            </div>
          )}
          <button
            onClick={handleDeleteAccount}
            disabled={deleting}
            className="w-full flex items-center gap-3 px-4 py-4 rounded-xl bg-destructive/10 hover:bg-destructive/20 border border-destructive/30 text-destructive font-medium transition-all active:scale-95 disabled:opacity-50"
          >
            <Trash2 className="w-5 h-5" />
            {deleting ? 'Excluindo...' : confirmDelete ? 'Confirmar exclusão da conta' : 'Excluir minha conta'}
          </button>
          {confirmDelete && (
            <button
              onClick={() => setConfirmDelete(false)}
              className="w-full text-sm text-muted-foreground hover:text-foreground py-2 transition-all"
            >
              Cancelar
            </button>
          )}
        </div>

      </div>
    </div>
  );
}