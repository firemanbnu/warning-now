/**
 * NativeSelect — uses Radix Select on desktop, Drawer bottom-sheet on mobile.
 * Drop-in replacement: same props as Radix Select (value, onValueChange, placeholder, children).
 * Children should be NativeSelectGroup and NativeSelectItem.
 */
import React, { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { cn } from '@/lib/utils';
import { useMobileDetect } from '@/hooks/useMobileDetect';

// ─── Desktop passthrough ──────────────────────────────────────────────────────
function DesktopSelect({ value, onValueChange, placeholder, className, children }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={cn("bg-secondary border-blue-500 text-white font-semibold text-2xl h-16 py-2 px-4 shadow-[0_0_16px_rgba(59,130,246,0.7)]", className)}>
        <SelectValue placeholder={placeholder || 'Selecionar...'} />
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>);

}

// ─── Mobile Drawer ────────────────────────────────────────────────────────────
function MobileSelectDrawer({ value, onValueChange, placeholder, className, title, children }) {
  const [open, setOpen] = useState(false);

  // Find the label for the current value
  const label = findLabel(children, value);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex items-center justify-between w-full rounded-md border border-blue-500 bg-secondary px-4 py-4 text-2xl font-semibold text-white shadow-[0_0_16px_rgba(59,130,246,0.7)] transition-all active:scale-98',
          className
        )}>
        
        <span className={cn(!value && 'text-muted-foreground')}>{label || placeholder || 'Selecionar...'}</span>
        <ChevronDown className="w-7 h-7 text-muted-foreground ml-2 shrink-0" />
      </button>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="max-h-[80vh]">
          <DrawerHeader className="pb-2">
            <DrawerTitle>{title || placeholder || 'Selecionar'}</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto px-2 pb-6">
            <DrawerItemRenderer value={value} onValueChange={(v) => {onValueChange?.(v);setOpen(false);}}>
              {children}
            </DrawerItemRenderer>
          </div>
        </DrawerContent>
      </Drawer>
    </>);

}

// Recursively render children as drawer items
function DrawerItemRenderer({ children, value, onValueChange }) {
  return React.Children.map(children, (child) => {
    if (!child) return null;
    if (child.type === NativeSelectGroup) {
      return (
        <div>
          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide border-b border-border mt-2 mb-1">
            {child.props.label}
          </div>
          <DrawerItemRenderer value={value} onValueChange={onValueChange}>
            {child.props.children}
          </DrawerItemRenderer>
        </div>);

    }
    if (child.type === NativeSelectItem) {
      const selected = value === child.props.value;
      return (
        <button
          type="button"
          onClick={() => onValueChange(child.props.value)}
          className={cn(
            'flex items-center justify-between w-full px-4 py-3.5 text-sm rounded-lg transition-all active:scale-[0.98]',
            selected ? 'bg-primary/15 text-primary font-semibold' : 'text-foreground hover:bg-secondary'
          )}>
          
          <span>{child.props.children}</span>
          {selected && <Check className="w-4 h-4 text-primary shrink-0" />}
        </button>);

    }
    return child;
  });
}

// Find display label for current value
function findLabel(children, value) {
  let found = null;
  React.Children.forEach(children, (child) => {
    if (!child) return;
    if (child.type === NativeSelectItem && child.props.value === value) {
      found = child.props.children;
    }
    if (child.type === NativeSelectGroup) {
      const inner = findLabel(child.props.children, value);
      if (inner) found = inner;
    }
  });
  return found;
}

// ─── Public API ───────────────────────────────────────────────────────────────
export function NativeSelect({ value, onValueChange, placeholder, className, title, children }) {
  const isMobile = useMobileDetect();
  if (isMobile) {
    return (
      <MobileSelectDrawer
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        className={className}
        title={title}>
        
        {children}
      </MobileSelectDrawer>);

  }
  return (
    <DesktopSelect value={value} onValueChange={onValueChange} placeholder={placeholder} className={className}>
      {/* Convert NativeSelectGroup/Item → Radix SelectItem */}
      <DesktopRenderer>{children}</DesktopRenderer>
    </DesktopSelect>);

}

function DesktopRenderer({ children }) {
  return React.Children.map(children, (child) => {
    if (!child) return null;
    if (child.type === NativeSelectGroup) {
      return (
        <React.Fragment>
          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide border-b border-border mt-1">
            {child.props.label}
          </div>
          <DesktopRenderer>{child.props.children}</DesktopRenderer>
        </React.Fragment>);

    }
    if (child.type === NativeSelectItem) {
      return (
        <SelectItem key={child.props.value} value={child.props.value} className={child.props.className}>
          {child.props.children}
        </SelectItem>);

    }
    return child;
  });
}

export function NativeSelectGroup({ label, children }) {
  // Rendered by parent logic
  return null;
}

export function NativeSelectItem({ value, children, className }) {
  // Rendered by parent logic
  return null;
}