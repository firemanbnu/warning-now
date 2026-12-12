import React, { useState, useEffect } from 'react';
import { Clock, Shield, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ClockHeader() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const dateStr = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const timeStr = now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return (
    <div className="flex items-center justify-between px-5 py-3 bg-card/80 backdrop-blur-md border-b border-border">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Shield className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-wide text-foreground uppercase">Central de Despacho</h1>
          <p className="text-xs text-muted-foreground capitalize">{dateStr}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary border border-border">
          <Clock className="w-4 h-4 text-primary" />
          <span className="text-lg font-mono font-bold text-foreground tracking-wider">{timeStr}</span>
        </div>
        <Link to="/perfil" className="p-2 rounded-lg bg-secondary border border-border hover:bg-secondary/80 transition-all">
          <UserCircle className="w-5 h-5 text-muted-foreground" />
        </Link>
      </div>
    </div>
  );
}