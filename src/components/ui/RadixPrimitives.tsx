import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Tooltip Provider & Tooltip                                                 */
/* -------------------------------------------------------------------------- */

export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={240} skipDelayDuration={350}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

export function InfoTooltip({
  content,
  children,
  side = 'top',
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
}) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          collisionPadding={12}
          className="z-layer-tooltip max-w-xs rounded-[8px] border border-border-hairline bg-[#1D1D1F] px-3 py-2 text-[12px] leading-relaxed text-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] dark:border-border-strong dark:bg-surface-elevated dark:text-ink dark:shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
        >
          {content}
          <TooltipPrimitive.Arrow className="fill-[#1D1D1F] dark:fill-[#222227]" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* CleanSelect (Non-scroll-locking Radix Popover + Full Listbox Keyboard Nav) */
/* -------------------------------------------------------------------------- */

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export function CleanSelect({
  value,
  onValueChange,
  options,
  placeholder = 'Pilih...',
  ariaLabel,
  className,
  menuTitle,
  variant = 'standalone',
}: {
  value: string;
  onValueChange: (val: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  menuTitle?: string;
  variant?: 'standalone' | 'segmented';
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((o) => o.value === value);

  useEffect(() => {
    if (open) {
      const idx = options.findIndex((o) => o.value === value);
      setActiveIndex(idx >= 0 ? idx : 0);
    }
  }, [open, options, value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(Math.max(0, options.length - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const chosen = options[activeIndex];
      if (chosen) {
        onValueChange(chosen.value);
        setOpen(false);
      }
    }
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={ariaLabel}
          onKeyDown={handleKeyDown}
          className={cn(
            'pressable inline-flex h-8 items-center justify-between gap-1.5 text-[12px] font-medium text-ink transition-colors focus-visible:outline-2 focus-visible:outline-konsul disabled:opacity-50',
            variant === 'standalone'
              ? 'min-w-[100px] rounded-[8px] border border-border-hairline bg-surface px-2.5 hover:border-border-strong'
              : 'px-2.5 hover:bg-surface-hover first:rounded-l-[8px] last:rounded-r-[8px]',
            open && variant === 'segmented' && 'bg-konsul-soft text-konsul-text',
            className,
          )}
        >
          <span className="truncate">{selectedOption?.label ?? placeholder}</span>
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 shrink-0 text-ink-secondary transition-transform duration-150',
              open && 'rotate-180 text-konsul',
            )}
            aria-hidden="true"
          />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={14}
          onKeyDown={handleKeyDown}
          className="radix-popover-surface z-layer-dropdown max-h-80 min-w-[230px] max-w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-[12px] border border-border-hairline bg-surface-elevated p-1.5 shadow-[0_14px_36px_rgba(0,0,0,0.13),0_2px_6px_rgba(0,0,0,0.06)] dark:border-border-strong dark:shadow-[0_18px_44px_rgba(0,0,0,0.68)]"
        >
          {menuTitle && (
            <div className="mb-1 border-b border-border-subtle px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              {menuTitle}
            </div>
          )}
          <div ref={listRef} role="listbox" aria-label={ariaLabel} className="max-h-68 space-y-0.5 overflow-y-auto">
            {options.map((opt, idx) => {
              const selected = opt.value === value;
              const highlighted = idx === activeIndex;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onValueChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-start justify-between gap-2.5 rounded-[7px] px-2.5 py-2 text-left transition-colors',
                    highlighted ? 'bg-surface-hover' : 'bg-transparent',
                    selected && 'bg-konsul-soft',
                  )}
                >
                  <div className="min-w-0">
                    <div
                      className={cn(
                        'text-[12.5px] leading-snug',
                        selected ? 'font-semibold text-konsul-text' : 'font-medium text-ink',
                      )}
                    >
                      {opt.label}
                    </div>
                    {opt.description && (
                      <div className="mt-0.5 text-[11px] leading-snug text-ink-secondary">
                        {opt.description}
                      </div>
                    )}
                  </div>
                  {selected && (
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-konsul" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Multi-Select Searchable Filter Popover                                     */
/* -------------------------------------------------------------------------- */

export function MultiFilterPopover({
  label,
  options,
  selected,
  onChange,
  formatOption,
  placeholder = 'Cari...',
  widthClass = 'w-72',
  variant = 'standalone',
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  formatOption?: (val: string) => string;
  placeholder?: string;
  widthClass?: string;
  variant?: 'standalone' | 'segmented';
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  // Reset search query when popover closes so next open always shows full options
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => (formatOption ? formatOption(o) : o).toLowerCase().includes(q));
  }, [options, query, formatOption]);

  const toggleItem = (item: string) => {
    if (selected.includes(item)) {
      onChange(selected.filter((x) => x !== item));
    } else {
      onChange([...selected, item]);
    }
  };

  const count = selected.length;

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          aria-expanded={open}
          aria-label={`Filter ${label}`}
          className={cn(
            'pressable inline-flex h-8 items-center gap-1 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-konsul',
            variant === 'standalone'
              ? cn(
                  'rounded-[8px] border px-2.5',
                  count > 0
                    ? 'border-konsul/40 bg-konsul-soft text-konsul-text'
                    : 'border-border-hairline bg-surface text-ink hover:border-border-strong',
                )
              : cn(
                  'px-2.5 first:rounded-l-[8px] last:rounded-r-[8px]',
                  count > 0
                    ? 'bg-konsul-soft text-konsul-text'
                    : 'text-ink hover:bg-surface-hover',
                ),
          )}
        >
          <span className="max-w-[132px] truncate">
            {count === 0
              ? label
              : count === 1
                ? `${label}: ${formatOption ? formatOption(selected[0]!) : selected[0]}`
                : `${label} (${count})`}
          </span>
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150',
              open && 'rotate-180 text-konsul opacity-100',
            )}
            aria-hidden="true"
          />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={14}
          className={cn(
            'radix-popover-surface z-layer-dropdown max-w-[calc(100vw-24px)] rounded-[12px] border border-border-hairline bg-surface-elevated p-2 shadow-[0_14px_36px_rgba(0,0,0,0.13),0_2px_6px_rgba(0,0,0,0.06)] dark:border-border-strong dark:shadow-[0_18px_44px_rgba(0,0,0,0.68)]',
            widthClass,
          )}
        >
          <div className="mb-2 flex items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface-muted px-2.5 py-1.5 focus-within:border-konsul/60 focus-within:bg-surface">
            <Search className="h-3.5 w-3.5 shrink-0 text-ink-secondary" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              aria-label={`Cari opsi ${label}`}
              className="w-full bg-transparent text-[12.5px] text-ink placeholder:text-ink-tertiary focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Bersihkan pencarian"
                className="rounded p-0.5 text-ink-tertiary hover:text-ink"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] text-ink-secondary">
            <span>
              {filtered.length === options.length
                ? `${options.length} tersedia`
                : `${filtered.length} dari ${options.length}`}
            </span>
            {count > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="font-medium text-konsul-text hover:underline"
              >
                Hapus pilihan ({count})
              </button>
            )}
          </div>

          <div className="max-h-60 space-y-0.5 overflow-y-auto pr-0.5">
            {filtered.length === 0 ? (
              <div className="py-5 text-center text-[12px] text-ink-secondary">
                Tidak ada hasil untuk &ldquo;{query}&rdquo;
              </div>
            ) : (
              filtered.map((item) => {
                const checked = selected.includes(item);
                const text = formatOption ? formatOption(item) : item;
                return (
                  <label
                    key={item}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12.5px] text-ink hover:bg-surface-hover',
                      checked && 'bg-konsul-soft font-medium text-konsul-text',
                    )}
                  >
                    <CheckboxPrimitive.Root
                      checked={checked}
                      onCheckedChange={() => toggleItem(item)}
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                        checked
                          ? 'border-konsul-solid bg-konsul-solid text-white'
                          : 'border-border-strong bg-surface',
                      )}
                    >
                      <CheckboxPrimitive.Indicator>
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </CheckboxPrimitive.Indicator>
                    </CheckboxPrimitive.Root>
                    <span className="truncate" title={text}>
                      {text}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Single-Select Searchable Popover (ideal for Provinsi / Kota / Kecamatan)   */
/* -------------------------------------------------------------------------- */

export function SingleSearchPopover({
  label,
  value,
  options,
  onChange,
  disabled = false,
  allLabel = 'Semua',
  widthClass = 'w-72',
  variant = 'standalone',
}: {
  label: string;
  value: string | null;
  options: string[];
  onChange: (val: string | null) => void;
  disabled?: boolean;
  allLabel?: string;
  widthClass?: string;
  variant?: 'standalone' | 'segmented';
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-label={`Filter ${label}`}
          className={cn(
            'pressable inline-flex h-8 items-center gap-1 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-konsul disabled:cursor-not-allowed disabled:opacity-45',
            variant === 'standalone'
              ? cn(
                  'rounded-[8px] border px-2.5',
                  value !== null
                    ? 'border-konsul/40 bg-konsul-soft text-konsul-text'
                    : 'border-border-hairline bg-surface text-ink hover:border-border-strong',
                )
              : cn(
                  'px-2.5 first:rounded-l-[8px] last:rounded-r-[8px]',
                  value !== null
                    ? 'bg-konsul-soft text-konsul-text'
                    : 'text-ink hover:bg-surface-hover',
                ),
          )}
        >
          <span className="max-w-[140px] truncate">
            {value === null ? label : `${label}: ${value}`}
          </span>
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150',
              open && 'rotate-180 text-konsul opacity-100',
            )}
            aria-hidden="true"
          />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={14}
          className={cn(
            'radix-popover-surface z-layer-dropdown max-w-[calc(100vw-24px)] rounded-[12px] border border-border-hairline bg-surface-elevated p-2 shadow-[0_14px_36px_rgba(0,0,0,0.13),0_2px_6px_rgba(0,0,0,0.06)] dark:border-border-strong dark:shadow-[0_18px_44px_rgba(0,0,0,0.68)]',
            widthClass,
          )}
        >
          <div className="mb-2 flex items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface-muted px-2.5 py-1.5 focus-within:border-konsul/60 focus-within:bg-surface">
            <Search className="h-3.5 w-3.5 shrink-0 text-ink-secondary" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Cari ${label.toLowerCase()}...`}
              aria-label={`Cari ${label}`}
              className="w-full bg-transparent text-[12.5px] text-ink placeholder:text-ink-tertiary focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Bersihkan pencarian"
                className="rounded p-0.5 text-ink-tertiary hover:text-ink"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="max-h-64 space-y-0.5 overflow-y-auto pr-0.5">
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-[6px] px-2 py-1.5 text-left text-[12.5px] hover:bg-surface-hover',
                value === null ? 'bg-konsul-soft font-semibold text-konsul-text' : 'text-ink',
              )}
            >
              <span>{allLabel}</span>
              {value === null && <Check className="h-3.5 w-3.5 text-konsul" />}
            </button>
            {filtered.length === 0 ? (
              <div className="py-5 text-center text-[12px] text-ink-secondary">
                Tidak ada hasil untuk &ldquo;{query}&rdquo;
              </div>
            ) : (
              filtered.map((item) => {
                const active = value === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      onChange(item);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-left text-[12.5px] hover:bg-surface-hover',
                      active ? 'bg-konsul-soft font-semibold text-konsul-text' : 'text-ink',
                    )}
                  >
                    <span className="truncate" title={item}>
                      {item}
                    </span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-konsul" />}
                  </button>
                );
              })
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Modal Dialog with Focus Trap, Escape & Focus Restoration                   */
/* -------------------------------------------------------------------------- */

export function ModalDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidthClass = 'max-w-2xl',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="z-layer-modal fixed inset-0 bg-black/32 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out dark:bg-black/62" />
        <DialogPrimitive.Content
          className={cn(
            'radix-dialog-surface z-layer-modal fixed top-1/2 left-1/2 max-h-[88vh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[14px] border border-border-hairline bg-surface-elevated shadow-[0_24px_60px_rgba(0,0,0,0.22)] focus:outline-none dark:border-border-strong dark:shadow-[0_28px_72px_rgba(0,0,0,0.75)]',
            maxWidthClass,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-border-hairline px-5 py-4">
            <div>
              <DialogPrimitive.Title className="font-display text-[16px] font-semibold tracking-[-0.015em] text-ink">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-0.5 text-[12.5px] text-ink-secondary">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                aria-label="Tutup dialog"
                className="pressable inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-ink-secondary hover:bg-surface-hover hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </DialogPrimitive.Close>
          </div>
          <div className="max-h-[calc(88vh-76px)] overflow-y-auto px-5 py-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Clean Segmented Tabs                                                       */
/* -------------------------------------------------------------------------- */

export const SegmentedTabs = TabsPrimitive.Root;

export function SegmentedTabsList({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <TabsPrimitive.List
      className={cn(
        'inline-flex flex-wrap items-center gap-0.5 rounded-[9px] border border-border-subtle bg-track p-0.5',
        className,
      )}
    >
      {children}
    </TabsPrimitive.List>
  );
}

export function SegmentedTabsTrigger({
  value,
  children,
}: {
  value: string;
  children: React.ReactNode;
}) {
  return (
    <TabsPrimitive.Trigger
      value={value}
      className="pressable rounded-[7px] px-3 py-1 text-[12.5px] font-medium text-ink-secondary transition-colors hover:text-ink data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:shadow-[0_1px_2px_rgba(0,0,0,0.08)] dark:data-[state=active]:ring-1 dark:data-[state=active]:ring-border-hairline"
    >
      {children}
    </TabsPrimitive.Trigger>
  );
}

export const SegmentedTabsContent = TabsPrimitive.Content;
