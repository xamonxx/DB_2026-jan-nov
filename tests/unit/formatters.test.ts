import { describe, expect, it } from 'vitest';
import {
  canonicalizeGroup,
  formatCurrencyCompact,
  formatCurrencyFull,
  formatInteger,
  formatPercent,
  formatRatioWithDenominator,
} from '@/lib/formatters';
import { sanitizeArchivePath } from '@/data/workbookParser';

describe('formatters & privacy sanitizers', () => {
  it('formats Indonesian integers, currency compact & full, and ratios with denominators', () => {
    expect(formatInteger(13077)).toBe('13.077');
    expect(formatCurrencyCompact(21631226654.5)).toBe('Rp21,63 M');
    expect(formatCurrencyCompact(85612426.25)).toBe('Rp85,61 jt');
    expect(formatCurrencyFull(1466666330)).toContain('1.466.666.330');
    expect(formatPercent(0.147434, 2)).toBe('14,74%');
    expect(formatPercent(null)).toBe('—');
    expect(formatRatioWithDenominator(16, 3, 1)).toBe('533,3% (16/3)');
    expect(formatRatioWithDenominator(0, 0)).toBe('— (0/0)');
  });

  it('canonicalizes case-only group variants and strips absolute Windows user paths', () => {
    expect(canonicalizeGroup('PUTRA CORPORATION')).toBe('Putra Corporation');
    expect(canonicalizeGroup('Putra Corporation')).toBe('Putra Corporation');
    expect(canonicalizeGroup('TEAM A')).toBe('TEAM A');
    expect(
      sanitizeArchivePath(
        'C:\\Users\\Administrator\\Videos\\#BACKUP DATABASE\\#DB ARSIP 2026\\file.xlsx',
      ),
    ).toBe('#BACKUP DATABASE / #DB ARSIP 2026 / file.xlsx');
  });
});
