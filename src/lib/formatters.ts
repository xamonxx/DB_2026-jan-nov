const INT_FORMATTER = new Intl.NumberFormat('id-ID');
const DECIMAL_FORMATTER = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});
const CURRENCY_FULL_FORMATTER = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatInteger(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return INT_FORMATTER.format(Math.round(value));
}

export function formatCurrencyFull(value: number): string {
  if (!Number.isFinite(value)) return 'Rp0';
  return CURRENCY_FULL_FORMATTER.format(value);
}

/**
 * Compact Indonesian Rupiah notation (rb / jt / M) while keeping precision for tooltips.
 */
export function formatCurrencyCompact(value: number): string {
  if (!Number.isFinite(value) || value === 0) return 'Rp0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp${DECIMAL_FORMATTER.format(abs / 1_000_000_000)} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${DECIMAL_FORMATTER.format(abs / 1_000_000)} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp${INT_FORMATTER.format(Math.round(abs / 1_000))} rb`;
  }
  return `${sign}Rp${INT_FORMATTER.format(abs)}`;
}

export function formatPercent(ratio: number | null | undefined, digits = 2): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) return '—';
  return `${(ratio * 100).toLocaleString('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

export function formatRatioWithDenominator(
  numerator: number,
  denominator: number,
  digits = 2,
): string {
  if (denominator <= 0) return `— (${formatInteger(numerator)}/0)`;
  return `${formatPercent(numerator / denominator, digits)} (${formatInteger(numerator)}/${formatInteger(denominator)})`;
}

export const PERIOD_LABELS: Record<string, string> = {
  '2026-01': 'Januari 2026',
  '2026-02': 'Februari 2026',
  '2026-03': 'Maret 2026',
  '2026-04': 'April 2026',
  '2026-05': 'Mei 2026',
  '2026-06': 'Juni 2026',
  '2026-07': 'Juli 2026',
  '2026-08': 'Agustus 2026',
  '2026-09': 'September 2026',
  '2026-10': 'Oktober 2026',
  '2026-11': 'November 2026',
};

export const PERIOD_SHORT_LABELS: Record<string, string> = {
  '2026-01': 'Jan',
  '2026-02': 'Feb',
  '2026-03': 'Mar',
  '2026-04': 'Apr',
  '2026-05': 'Mei',
  '2026-06': 'Jun',
  '2026-07': 'Jul',
  '2026-08': 'Agu',
  '2026-09': 'Sep',
  '2026-10': 'Okt',
  '2026-11': 'Nov',
};

export const OFFICIAL_PERIODS = Object.keys(PERIOD_LABELS);

/**
 * Normalizes group variants that differ only by letter case or extraneous spacing
 * while keeping distinct business team/group labels intact.
 */
export function canonicalizeGroup(rawGroup: string | null | undefined): string {
  const cleaned = (rawGroup ?? '').trim();
  if (!cleaned) return '(Tanpa Grup)';
  const upper = cleaned.toUpperCase();
  if (upper === 'PUTRA CORPORATION') return 'Putra Corporation';
  return cleaned;
}
