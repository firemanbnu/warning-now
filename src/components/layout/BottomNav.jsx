import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Truck, Users, Radio, Settings, ShieldHalf } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDespacho } from '@/lib/DespachoContext';

const NAV_ITEMS = [
  { path: '/', icon: Home, label: 'Início' },
  { path: '/condutor', icon: Truck, label: 'Condutor' },
  { path: '/equipagem', icon: Users, label: 'Equipagem' },
  { path: '/chamados', icon: Radio, label: 'Chamados' },
];

export default function BottomNav() {
  const location = useLocation();
  const { user } = useDespacho();

  // Supervisor puro: só vê a tela Supervisor
  if (user?.is_supervisor && user?.role !== 'admin') {
    return (
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-t border-border flex"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Link
          to="/supervisor"
          className="flex-1 flex flex-col items-center justify-center py-3 gap-1 text-xs font-medium text-primary"
        >
          <ShieldHalf className="w-5 h-5 scale-110" />
          <span>Supervisor</span>
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
        </Link>
      </nav>
    );
  }

  let items = [...NAV_ITEMS];
  if (user?.role === 'admin') {
    items = [...items, { path: '/supervisor', icon: ShieldHalf, label: 'Supervisor' }];
    items = [...items, { path: '/cadastros', icon: Settings, label: 'Admin' }];
  }

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-t border-border flex"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {items.map(({ path, icon: Icon, label }) => {
        const active = location.pathname === path;
        return (
          <Link
            key={path}
            to={path}
            className={cn(
              'flex-1 flex flex-col items-center justify-center py-4 gap-1.5 text-sm font-semibold transition-all duration-150',
              active
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon className={cn('w-7 h-7 transition-transform duration-150', active && 'scale-110')} />
            <span>{label}</span>
            {active && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}