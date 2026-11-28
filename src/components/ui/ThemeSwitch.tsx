import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/state/themeStore';

/**
 * Compact Apple-inspired two-state Light/Dark pill switch.
 * Exposes `role="switch"` and keeps toggle responsiveness isolated from BI data state.
 */
export function ThemeSwitch({ className }: { className?: string }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Aktifkan Mode Gelap"
      title={isDark ? 'Mode Gelap aktif — klik untuk beralih ke Mode Terang' : 'Mode Terang aktif — klik untuk beralih ke Mode Gelap'}
      onClick={toggleTheme}
      className={cn(
        'pressable inline-flex h-8 shrink-0 items-center gap-0.5 rounded-[9px] border border-border-hairline bg-surface-muted p-0.5 text-[11.5px] font-medium text-ink-secondary focus-visible:outline-2 focus-visible:outline-konsul',
        className,
      )}
    >
      <span
        className={cn(
          'inline-flex h-6.5 items-center gap-1 rounded-[7px] px-2 transition-colors',
          !isDark
            ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)] ring-1 ring-border-hairline'
            : 'text-ink-tertiary hover:text-ink',
        )}
      >
        <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Terang</span>
      </span>
      <span
        className={cn(
          'inline-flex h-6.5 items-center gap-1 rounded-[7px] px-2 transition-colors',
          isDark
            ? 'bg-surface-elevated text-ink shadow-[0_1px_2px_rgba(0,0,0,0.35)] ring-1 ring-border-strong'
            : 'text-ink-tertiary hover:text-ink',
        )}
      >
        <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Gelap</span>
      </span>
    </button>
  );
}
