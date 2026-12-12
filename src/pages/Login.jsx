import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Shield, Mail, Lock, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [operador, setOperador] = useState(true);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (operador) await base44.auth.loginCentral();
      else await base44.auth.loginViaEmailPassword(email, password);
      window.location.href = '/';
    } catch (err) {
      setError(err?.message || 'Erro ao fazer login. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    base44.auth.loginWithProvider('google', '/');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3">
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-xl font-bold text-foreground">Central de Despacho</h1>
          <p className="text-sm text-muted-foreground">{operador ? 'Central: toque para entrar' : 'Administrador: entre com e-mail e senha'}</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm">
              {error}
            </div>
          )}
          {!operador && (
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 bg-secondary border-border" required />
          </div>
          )}
          {!operador && (
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="password" placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 bg-secondary border-border" required />
          </div>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : operador ? 'Entrar como Central' : 'Entrar'}
          </Button>
        </form>

        <button type="button" className="w-full text-sm text-primary hover:underline" onClick={() => { setOperador(v => !v); setError(''); }}>
          {operador ? 'Sou administrador (entrar com senha)' : 'Voltar para o acesso da Central'}
        </button>

        <Button variant="outline" className="w-full gap-2" onClick={handleGoogleLogin}>
          Entrar com Google
        </Button>

        <div className="flex justify-between text-sm">
          <Link to="/register" className="text-primary hover:underline">Criar conta</Link>
          <Link to="/forgot-password" className="text-muted-foreground hover:text-foreground">Esqueceu a senha?</Link>
        </div>
      </div>
    </div>
  );
}