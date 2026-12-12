import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ActionButton({ label, icon: Icon = Volume2, variant = 'default', onClick, className, size = 'default', isActive = false }) {
  const [pressed, setPressed] = useState(false);

  const variants = {
    default: 'bg-secondary hover:bg-secondary/60 border-border/80 text-foreground',
    primary: 'bg-primary/30 hover:bg-primary/45 border-primary/60 text-primary',
    accent: 'bg-accent/30 hover:bg-accent/45 border-accent/60 text-accent',
    danger: 'bg-red-600 hover:bg-red-500 border-red-400 text-white shadow-[0_0_20px_rgba(239,68,68,0.6)]',
    success: 'bg-emerald-500/30 hover:bg-emerald-500/45 border-emerald-500/60 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.2)]',
    orange: 'bg-orange-500 hover:bg-orange-400 border-orange-400 text-white shadow-[0_0_18px_rgba(249,115,22,0.55)]',
    purple: 'bg-violet-500/30 hover:bg-violet-500/45 border-violet-500/60 text-violet-300 shadow-[0_0_12px_rgba(139,92,246,0.2)]'
  };

  const sizes = {
    default: 'px-4 py-4 text-2xl font-bold',
    lg: 'px-5 py-5 text-4xl font-black',
    sm: 'px-3 py-3 text-base font-semibold'
  };

  return (
    <button
      className={cn(
        "relative flex flex-col items-center justify-center gap-2 border-2 transition-all duration-150 active:scale-95 rounded-xl px-5 py-2",
        variants[variant],
        sizes[size],
        pressed && 'ring-2 ring-primary/50 scale-95',
        isActive && 'ring-2 ring-destructive animate-pulse',
        className
      )}
      onClick={() => {
        setPressed(true);
        setTimeout(() => setPressed(false), 200);
        onClick?.();
      }}>
      
      <Icon className={cn('w-7 h-7', size === 'sm' && 'w-5 h-5', size === 'lg' && 'w-9 h-9')} />
      <span className="text-center leading-tight">{label}</span>
    </button>);

}