import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

export function Select({ value, onValueChange, placeholder = 'Select an option', items, disabled }) {
  return (
    <SelectPrimitive.Root value={value || undefined} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        className="select-trigger flex h-11 w-full items-center justify-between rounded-[12px] border border-white/[.11] bg-[#0c1020]/70 px-3.5 text-left text-sm text-white outline-none shadow-[inset_0_1px_0_rgba(255,255,255,.1)] transition placeholder:text-white/30 hover:border-white/[.2] hover:bg-[#101428]/80 focus:border-violet-300/60 focus:ring-2 focus:ring-violet-300/15 disabled:opacity-50"
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon><ChevronDown size={15} className="text-white/40" /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className="select-content z-[70] max-h-64 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[16px] border border-white/[.13] bg-[#151930]/95 p-1.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_20px_50px_rgba(0,0,0,.65)] backdrop-blur-xl [-webkit-backdrop-filter:blur(20px)]"
        >
          <SelectPrimitive.Viewport>
            {items.map(item => (
              <SelectPrimitive.Item
                key={item.value}
                value={String(item.value)}
                className="relative flex cursor-pointer select-none items-center rounded-[10px] py-2.5 pl-3 pr-9 text-sm outline-none transition data-[highlighted]:bg-white/[.08] data-[highlighted]:text-violet-100 data-[state=checked]:text-violet-200"
              >
                <SelectPrimitive.ItemText>{item.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-3"><Check size={14} /></SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
