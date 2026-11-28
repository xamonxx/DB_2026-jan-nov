import { useMemo, useState } from 'react';
import { ArrowUpDown, Check, Search } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  formatInteger,
  formatPercent,
  formatRatioWithDenominator,
  PERIOD_SHORT_LABELS,
  OFFICIAL_PERIODS,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { AccountMetric } from '@/data/aggregator';
import { useDashboard } from '@/state/dashboardStore';
import {
  EChartBox,
  useChartTheme,
} from '@/components/charts/EChartBox';
import { SectionHeader } from '@/components/ui/MetricDisplay';
import {
  CleanSelect,
  ModalDialog,
} from '@/components/ui/RadixPrimitives';

type AccSortField =
  | 'konsul'
  | 'survey'
  | 'deal'
  | 'dealPerKonsul'
  | 'omzetNet'
  | 'ticketSize';

export function AccountsPage() {
  const { analytics, state, dispatch } = useDashboard();
  const { accountMetrics } = analytics;
  const { colors: chartColors, tooltipStyle } = useChartTheme();
  const compareColors = chartColors.comparePalette;

  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<AccSortField>('konsul');
  const [sortDesc, setSortDesc] = useState(true);
  const [compareMetric, setCompareMetric] = useState<'konsul' | 'survey' | 'deal' | 'omzet'>('konsul');

  const highVolumeLowDeal = useMemo(() => {
    return [...accountMetrics]
      .filter((a) => a.konsul >= 200)
      .sort((a, b) => (a.dealPerKonsul ?? 0) - (b.dealPerKonsul ?? 0))
      .slice(0, 5);
  }, [accountMetrics]);

  const topOmzetAccounts = useMemo(() => {
    return [...accountMetrics].sort((a, b) => b.omzetNet - a.omzetNet).slice(0, 5);
  }, [accountMetrics]);

  const scatterOption = useMemo<EChartsCoreOption>(() => {
    const pts = accountMetrics.filter((a) => a.konsul > 0);
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'item',
        formatter: (p: unknown) => {
          const acc = (p as { data?: { acc: AccountMetric } }).data?.acc;
          if (!acc) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${acc.akun}</div>`,
            `<div>Konsul: <b>${formatInteger(acc.konsul)}</b> · Survey: <b>${formatInteger(acc.survey)}</b> · Deal: <b>${formatInteger(acc.deal)}</b></div>`,
            `<div>Deal/Konsul: <b>${formatRatioWithDenominator(acc.deal, acc.konsul, 2)}</b></div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(acc.omzetNet)}</b></div>`,
            `<div>Ticket Rata-rata: <b>${acc.ticketSize ? formatCurrencyFull(acc.ticketSize) : '—'}</b></div>`,
          ].join('');
        },
      },
      grid: { left: 52, right: 24, top: 22, bottom: 38 },
      xAxis: {
        type: 'value',
        name: 'Total Konsul',
        nameLocation: 'middle',
        nameGap: 25,
        nameTextStyle: { color: chartColors.textSecondary, fontSize: 11.5 },
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: '% Deal/Konsul',
        nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${v}%`,
        },
      },
      series: [
        {
          type: 'scatter',
          data: pts.map((a) => {
            const dealPct = a.dealPerKonsul !== null ? a.dealPerKonsul * 100 : 0;
            const isLowPerfHighVol = a.konsul >= 250 && dealPct < 1.5;
            return {
              value: [a.konsul, Number(dealPct.toFixed(2))],
              symbolSize: Math.max(9, Math.min(36, Math.sqrt(a.omzetNet / 40_000_000) + 7)),
              itemStyle: {
                color: isLowPerfHighVol
                  ? chartColors.scatterNegativeFill
                  : chartColors.scatterPositiveFill,
                borderColor: isLowPerfHighVol ? chartColors.negative : chartColors.deal,
                borderWidth: 1,
              },
              acc: a,
            };
          }),
        },
      ],
    };
  }, [accountMetrics, chartColors, tooltipStyle]);

  const comparedList = useMemo(() => {
    return state.comparedAccounts
      .map((name) => accountMetrics.find((a) => a.akun === name))
      .filter((x): x is AccountMetric => Boolean(x));
  }, [state.comparedAccounts, accountMetrics]);

  const compareChartOption = useMemo<EChartsCoreOption>(() => {
    const months = OFFICIAL_PERIODS.map((p) => PERIOD_SHORT_LABELS[p] ?? p);
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
      },
      legend: {
        top: 0,
        left: 'center',
        textStyle: { color: chartColors.textSecondary, fontSize: 11 },
      },
      grid: { left: 52, right: 20, top: 44, bottom: 26 },
      xAxis: {
        type: 'category',
        data: months,
        axisLine: { lineStyle: { color: chartColors.axisLine } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (v: number) =>
            compareMetric === 'omzet' ? formatCurrencyCompact(v) : formatInteger(v),
        },
      },
      series: comparedList.map((acc, idx) => ({
        name: acc.akun,
        type: 'line',
        smooth: 0.25,
        symbolSize: 6,
        lineStyle: { width: 2.2, color: compareColors[idx % compareColors.length] },
        itemStyle: { color: compareColors[idx % compareColors.length] },
        data:
          compareMetric === 'konsul'
            ? acc.monthlyKonsul
            : compareMetric === 'survey'
              ? acc.monthlySurvey
              : compareMetric === 'deal'
                ? acc.monthlyDeal
                : acc.monthlyOmzet,
      })),
    };
  }, [comparedList, compareMetric, compareColors, chartColors, tooltipStyle]);

  const filteredTableAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? accountMetrics.filter(
          (a) =>
            a.akun.toLowerCase().includes(q) ||
            a.grupAsalGabungan.toLowerCase().includes(q) ||
            a.variasiNamaAsli.toLowerCase().includes(q),
        )
      : accountMetrics;

    return [...list].sort((a, b) => {
      const va = a[sortField] ?? -1;
      const vb = b[sortField] ?? -1;
      return sortDesc ? vb - va : va - vb;
    });
  }, [accountMetrics, searchQuery, sortField, sortDesc]);

  const inspectedAccount = useMemo(
    () =>
      state.selectedAccountDetail
        ? accountMetrics.find((a) => a.akun === state.selectedAccountDetail) ?? null
        : null,
    [state.selectedAccountDetail, accountMetrics],
  );

  const toggleSort = (field: AccSortField) => {
    if (sortField === field) setSortDesc((d) => !d);
    else {
      setSortField(field);
      setSortDesc(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Diagnostic Split: Quadrant (7) + Watchlist Ledger (5) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EChartBox
            title="Matriks Efisiensi Akun: Volume Konsul vs % Deal/Konsul"
            subtitle="Ukuran gelembung mewakili Omzet Net. Titik merah menandai akun volume tinggi (>=250 konsul) dengan rasio deal < 1,5%."
            height={340}
            option={scatterOption}
            isEmpty={accountMetrics.length === 0}
            onChartClick={(p) => {
              const acc = (p.data as { acc?: AccountMetric })?.acc;
              if (acc) dispatch({ type: 'SET_SELECTED_ACCOUNT_DETAIL', akun: acc.akun });
            }}
          />
        </div>

        <div className="flex flex-col divide-y divide-border-hairline rounded-[12px] border border-border-hairline bg-surface lg:col-span-5">
          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-deal-text">
              Performa Omzet Teratas
            </div>
            <ul className="mt-2 divide-y divide-border-subtle text-[12.5px] tnum">
              {topOmzetAccounts.map((acc) => (
                <li key={acc.akun} className="flex items-center justify-between gap-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'SET_SELECTED_ACCOUNT_DETAIL', akun: acc.akun })}
                    className="truncate text-left font-medium text-ink hover:text-konsul-text"
                  >
                    {acc.akun}
                  </button>
                  <span className="shrink-0 text-ink-secondary">
                    <b className="text-ink">{formatCurrencyCompact(acc.omzetNet)}</b> ·{' '}
                    {acc.deal} deal
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-negative-text">
              Perhatian: Volume Besar (&ge;200 Konsul), Deal Rendah
            </div>
            <ul className="mt-2 divide-y divide-border-subtle text-[12.5px] tnum">
              {highVolumeLowDeal.map((acc) => (
                <li key={acc.akun} className="flex items-center justify-between gap-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'SET_SELECTED_ACCOUNT_DETAIL', akun: acc.akun })}
                    className="truncate text-left font-medium text-ink hover:text-konsul-text"
                  >
                    {acc.akun}
                  </button>
                  <span className="shrink-0 text-ink-secondary">
                    {formatInteger(acc.konsul)} konsul ·{' '}
                    <b className="text-negative-text">{acc.deal} deal</b> (
                    {formatPercent(acc.dealPerKonsul, 2)})
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Multi-Account Comparator */}
      <section className="space-y-3">
        <SectionHeader
          title="Perbandingan Multi-Akun (Hingga 4 Akun)"
          subtitle="Centang kolom Bandingkan di tabel bawah untuk menukar akun yang dibandingkan secara langsung."
          rightSlot={
            <CleanSelect
              value={compareMetric}
              onValueChange={(v) => setCompareMetric(v as typeof compareMetric)}
              ariaLabel="Metrik tren perbandingan akun"
              options={[
                { value: 'konsul', label: 'Tren: Konsul' },
                { value: 'survey', label: 'Tren: Survey' },
                { value: 'deal', label: 'Tren: Deal' },
                { value: 'omzet', label: 'Tren: Omzet Net' },
              ]}
            />
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <EChartBox
              title="Trajektori Bulanan Akun Terpilih"
              height={280}
              option={compareChartOption}
              isEmpty={comparedList.length === 0}
              emptyMessage="Pilih minimal 1 akun dari tabel di bawah untuk membandingkan tren bulanan."
            />
          </div>

          <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface p-4 lg:col-span-5">
            <table className="w-full border-collapse text-left text-[12px] tnum">
              <thead>
                <tr className="border-b border-border-hairline text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                  <th className="py-2 pr-2">Akun</th>
                  <th className="px-2 py-2 text-right">Konsul</th>
                  <th className="px-2 py-2 text-right">Deal/K</th>
                  <th className="px-2 py-2 text-right">Rata2 Deal</th>
                  <th className="py-2 pl-2 text-right">Omzet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {comparedList.map((acc, idx) => (
                  <tr key={acc.akun}>
                    <td className="py-2 pr-2">
                      <div className="flex items-center gap-1.5 font-medium text-ink">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: compareColors[idx % compareColors.length] }}
                        />
                        <span className="truncate max-w-[140px]" title={acc.akun}>
                          {acc.akun}
                        </span>
                      </div>
                      <div className="pl-3.5 text-[10.5px] text-ink-secondary">{acc.kategoriTeratas}</div>
                    </td>
                    <td className="px-2 py-2 text-right text-ink">{formatInteger(acc.konsul)}</td>
                    <td className="px-2 py-2 text-right font-medium text-deal-text">
                      {formatPercent(acc.dealPerKonsul, 2)}
                    </td>
                    <td className="px-2 py-2 text-right text-ink-secondary">
                      {acc.ticketSize ? formatCurrencyCompact(acc.ticketSize) : '—'}
                    </td>
                    <td className="py-2 pl-2 text-right font-semibold text-ink">
                      {formatCurrencyCompact(acc.omzetNet)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Full Account Matrix */}
      <section className="space-y-3">
        <SectionHeader
          title={`Daftar Lengkap Akun Ternormalisasi (${filteredTableAccounts.length} akun)`}
          subtitle="Akun identik lintas grup (PC/NPP/TEAM/PRIBADI/INSIP/MITRA) telah digabungkan. Klik nama akun untuk detail lengkap."
          rightSlot={
            <div className="flex items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari akun atau grup asal..."
                aria-label="Cari akun"
                className="w-52 bg-transparent text-[12.5px] text-ink placeholder:text-ink-tertiary focus:outline-none"
              />
            </div>
          }
        />

        <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
          <table className="w-full min-w-[960px] border-collapse text-left text-[12.5px]">
            <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr className="border-b border-border-hairline">
                <th className="px-3 py-2.5">Banding</th>
                <th className="px-3 py-2.5">Akun Ternormalisasi</th>
                <th className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => toggleSort('konsul')} className="inline-flex items-center gap-1 hover:text-ink">
                    <span>Konsul (Unik)</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => toggleSort('survey')} className="inline-flex items-center gap-1 hover:text-ink">
                    <span>Survey</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => toggleSort('deal')} className="inline-flex items-center gap-1 hover:text-ink">
                    <span>Deal</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => toggleSort('dealPerKonsul')} className="inline-flex items-center gap-1 hover:text-ink">
                    <span>Deal/Konsul</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => toggleSort('omzetNet')} className="inline-flex items-center gap-1 hover:text-ink">
                    <span>Omzet Net</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5 text-right">
                  <button type="button" onClick={() => toggleSort('ticketSize')} className="inline-flex items-center gap-1 hover:text-ink">
                    <span>Rata-rata Deal</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5">Kategori &amp; Puncak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle tnum">
              {filteredTableAccounts.map((acc) => {
                const compared = state.comparedAccounts.includes(acc.akun);
                return (
                  <tr key={acc.akun} className="hover:bg-surface-muted">
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'TOGGLE_COMPARE_ACCOUNT', akun: acc.akun })}
                        aria-pressed={compared}
                        aria-label={`Bandingkan ${acc.akun}`}
                        className={cn(
                          'inline-flex h-5 w-5 items-center justify-center rounded-[5px] border transition-colors',
                          compared
                            ? 'border-konsul-solid bg-konsul-solid text-white'
                            : 'border-border-strong bg-surface text-transparent hover:border-konsul',
                        )}
                      >
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </button>
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => dispatch({ type: 'SET_SELECTED_ACCOUNT_DETAIL', akun: acc.akun })}
                        className="text-left font-medium text-ink hover:text-konsul-text"
                      >
                        {acc.akun}
                      </button>
                      <div className="max-w-[260px] truncate text-[11px] text-ink-secondary" title={acc.grupAsalGabungan}>
                        Grup: {acc.grupAsalGabungan}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="font-medium text-ink">{formatInteger(acc.konsul)}</span>{' '}
                      <span className="text-[11px] text-ink-secondary">({formatInteger(acc.uniqueKonsul)})</span>
                    </td>
                    <td className="px-3 py-2.5 text-right text-survey-text">
                      {formatInteger(acc.survey)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-deal-text">
                      {formatInteger(acc.deal)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-ink">
                      {formatPercent(acc.dealPerKonsul, 2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium text-ink">
                      {formatCurrencyCompact(acc.omzetNet)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-ink-secondary">
                      {acc.ticketSize !== null ? formatCurrencyCompact(acc.ticketSize) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-[11.5px] text-ink-secondary">
                      <div className="text-ink">{acc.kategoriTeratas}</div>
                      <div>Puncak: {acc.bulanKonsulTertinggi}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Account Detail Modal Dialog */}
      <ModalDialog
        open={inspectedAccount !== null}
        onOpenChange={(open) => {
          if (!open) dispatch({ type: 'SET_SELECTED_ACCOUNT_DETAIL', akun: null });
        }}
        title={inspectedAccount?.akun ?? 'Detail Akun'}
        description={
          inspectedAccount ? `Grup asal tergabung: ${inspectedAccount.grupAsalGabungan}` : undefined
        }
      >
        {inspectedAccount && (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-2 gap-3 rounded-[10px] border border-border-hairline bg-surface-muted p-3.5 sm:grid-cols-4 tnum">
              <div>
                <div className="text-[11px] text-ink-secondary">Konsul (Unik)</div>
                <div className="font-semibold text-ink">
                  {formatInteger(inspectedAccount.konsul)} ({formatInteger(inspectedAccount.uniqueKonsul)})
                </div>
              </div>
              <div>
                <div className="text-[11px] text-ink-secondary">Survey / Konsul</div>
                <div className="font-semibold text-survey-text">
                  {formatRatioWithDenominator(inspectedAccount.survey, inspectedAccount.konsul, 1)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-ink-secondary">Deal / Survey</div>
                <div className="font-semibold text-deal-text">
                  {formatRatioWithDenominator(inspectedAccount.deal, inspectedAccount.survey, 1)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-ink-secondary">Omzet Net</div>
                <div className="font-semibold text-ink">
                  {formatCurrencyFull(inspectedAccount.omzetNet)}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-[12.5px]">
              <div>
                <span className="font-medium text-ink-secondary">Variasi Nama Asli di Sumber:</span>{' '}
                <span className="text-ink">{inspectedAccount.variasiNamaAsli}</span>
              </div>
              <div>
                <span className="font-medium text-ink-secondary">Kategori Teratas:</span>{' '}
                <span className="text-ink">{inspectedAccount.kategoriTeratas}</span> ·{' '}
                <span className="font-medium text-ink-secondary">Kelengkapan Kecamatan:</span>{' '}
                <span className="tnum text-ink">
                  {formatPercent(inspectedAccount.kecamatanCompleteness, 1)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: 'SET_ACCOUNTS', accounts: [inspectedAccount.akun] });
                  dispatch({ type: 'SET_SELECTED_ACCOUNT_DETAIL', akun: null });
                }}
                className="pressable rounded-[8px] bg-konsul-solid px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#005BB5]"
              >
                Terapkan Sebagai Filter Global
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
