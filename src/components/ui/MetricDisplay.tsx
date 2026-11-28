import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

const animatedOnceKeys = new Set<string>();

/**
 * Counts up from 0 on first presentation only; subsequent filter updates or page revisits
 * display the exact target immediately without replaying distracting rolls.
 */
export function AnimatedNumber({
  value,
  formatter,
  className,
}: {
  value: number;
  formatter: (n: number) => string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const keyRef = useRef<string>(formatter(value));
  const alreadyShown = animatedOnceKeys.has(keyRef.current);
  const hasMountedAnimation = useRef(alreadyShown);
  const [display, setDisplay] = useState(() => (prefersReduced || alreadyShown ? value : 0));

  useEffect(() => {
    if (prefersReduced || hasMountedAnimation.current) {
      setDisplay(value);
      return;
    }

    hasMountedAnimation.current = true;
    animatedOnceKeys.add(keyRef.current);
    const duration = 280;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReduced]);

  return <span className={cn('tnum', className)}>{formatter(display)}</span>;
}

export function SampleBadge({
  status,
  konsul,
}: {
  status: 'Volume Layak' | 'Sampel Kecil';
  konsul: number;
}) {
  if (status === 'Sampel Kecil') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-[5px] border border-warning/30 bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning-text"
        title={`Hanya ${konsul} konsul (< 10 konsul); rasio hanya indikatif`}
      >
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Sampel Kecil</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-[5px] border border-deal/25 bg-deal-soft px-1.5 py-0.5 text-[11px] font-medium text-deal-text">
      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Layak</span>
    </span>
  );
}

export function SectionHeader({
  title,
  subtitle,
  rightSlot,
  className,
}: {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-3', className)}>
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.012em] text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[12.5px] text-ink-secondary">{subtitle}</p>}
      </div>
      {rightSlot && <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>}
    </div>
  );
}

export function ContextNotice({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: 'neutral' | 'warning' | 'info';
  children: React.ReactNode;
  className?: string;
}) {
  const styles =
    tone === 'warning'
      ? 'border-warning/30 bg-warning-soft text-warning-text'
      : tone === 'info'
        ? 'border-konsul/25 bg-konsul-soft text-ink'
        : 'border-border-hairline bg-surface text-ink-secondary';

  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-[10px] border px-3.5 py-2.5 text-[12.5px] leading-relaxed',
        styles,
        className,
      )}
    >
      {tone === 'warning' ? (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-konsul" aria-hidden="true" />
      )}
      <div>{children}</div>
    </div>
  );
}
