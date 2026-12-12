import React, { useState, useContext } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { cn } from '@/lib/utils';

const isMobile = () => window.innerWidth < 768 || ('ontouchstart' in window);

// Context for nested group/item usage
export const MobileSelectContext = React.createContext(null);

export function MobileSelect({ value, onValueChange, children }) {
  const [open, setOpen] = useState(false);

  const handleSelect = (val) => {
    onValueChange?.(val);
    setOpen(false);
  };

  if (!isMobile()) {
    // On desktop, render standard radix select via children as-is
    return (
      <MobileSelectContext.Provider value={{ value, onSelect: handleSelect, mobile: false }}>
        {children}
      </MobileSelectContext.Provider>
    );
  }

  return (
    <MobileSelectContext.Provider value={{ value, onSelect: handleSelect, mobile: true, open, setOpen }}>
      {children}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="max-h-[75vh]">
          <DrawerHeader>
            <DrawerTitle>Selecionar</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto pb-safe px-2 pb-6">
            {React.Children.map(children, (child) => {
              if (child?.type?.displayName === 'MobileSelectContent') return child;
              return null;
            })}
          </div>
        </DrawerContent>
      </Drawer>
    </MobileSelectContext.Provider>
  );
}

export function MobileSelectTrigger({ className, children }) {
  const ctx = React.useContext(MobileSelectContext);
  if (!ctx?.mobile) return children; // fallback — caller handles desktop
  return (
    <button
      type="button"
      onClick={() => ctx.setOpen(true)}
      className={cn(
        'flex items-center justify-between w-full rounded-md border border-input bg-secondary px-3 py-2 text-sm text-foreground shadow-sm',
        className
      )}
    >
      <span className={cn(!ctx.value && 'text-muted-foreground')}>{ctx.value || 'Selecionar...'}</span>
      <ChevronDown className="w-4 h-4 text-muted-foreground ml-2 shrink-0" />
    </button>
  );
}

export function MobileSelectContent({ children }) {
  const ctx = React.useContext(MobileSelectContext);
  if (!ctx?.mobile) return children;
  return <div>{children}</div>;
}
MobileSelectContent.displayName = 'MobileSelectContent';

export function MobileSelectItem({ value, children, className }) {
  const ctx = React.useContext(MobileSelectContext);
  if (!ctx?.mobile) return children;
  const selected = ctx.value === value;
  return (
    <button
      type="button"
      onClick={() => ctx.onSelect(value)}
      className={cn(
        'flex items-center justify-between w-full px-4 py-3.5 text-sm rounded-lg transition-all active:scale-98',
        selected ? 'bg-primary/15 text-primary font-semibold' : 'text-foreground hover:bg-secondary',
        className
      )}
    >
      <span>{children}</span>
      {selected && <Check className="w-4 h-4 text-primary shrink-0" />}
    </button>
  );
}