import { useMemo, useState } from 'react';
import { Filter } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  formatInteger,
  formatPercent,
  formatRatioWithDenominator,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { useDashboard } from '@/state/dashboardStore';
import {
  EChartBox,
  useChartTheme,
} from '@/components/charts/EChartBox';
import { ContextNotice, SectionHeader } from '@/components/ui/MetricDisplay';
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from '@/components/ui/RadixPrimitives';

export function CategoryPage() {
  const { analytics, state, dispatch } = useDashboard();
  const { categoryMetrics } = analytics;
  const [chartView, setChartView] = useState<'treemap' | 'ticket'>('treemap');
  const { colors: chartColors, tooltipStyle } = useChartTheme();

  const selectedCategoryObj = useMemo(() => {
    const found = categoryMetrics.find((c) => c.kategori === state.selectedCategory);
    return found ?? categoryMetrics[0] ?? null;
  }, [categoryMetrics, state.selectedCategory]);

  const treemapOption = useMemo<EChartsCoreOption>(() => {
    const valid = categoryMetrics.filter((c) => c.omzetNet > 0 || c.konsul > 0);
    return {
      tooltip: {
        ...tooltipStyle,
        formatter: (p: unknown) => {
          const item = p as { data?: { meta?: (typeof valid)[number] } };
          const c = item.data?.meta;
          if (!c) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${c.kategori}</div>`,
            `<div>Konsul: <b>${formatInteger(c.konsul)}</b> (${formatPercent(c.shareKonsul, 1)})</div>`,
            `<div>Survey: <b>${formatInteger(c.survey)}</b> · Deal: <b>${formatInteger(c.deal)}</b></div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(c.omzetNet)}</b> (${formatPercent(c.shareOmzet, 1)})</div>`,
            `<div>Ticket Rata2: <b>${c.ticketSize ? formatCurrencyFull(c.ticketSize) : '—'}</b></div>`,
          ].join('');
        },
      },
      series: [
        {
          type: 'treemap',
          roam: false,
          nodeClick: false,
          breadcrumb: { show: false },
          left: 0,
          right: 0,
          top: 4,
          bottom: 4,
          label: {
            show: true,
            color: '#FFFFFF',
            formatter: (params: unknown) => {
              const d = (params as { data?: { meta?: (typeof valid)[number] } }).data?.meta;
              if (!d) return '';
              return `${d.kategori}\n${formatCurrencyCompact(d.omzetNet)}`;
            },
            fontSize: 11.5,
            lineHeight: 16,
          },
          itemStyle: {
            borderColor: chartColors.cellBorder,
            borderWidth: 2,
            borderRadius: 4,
          },
          data: valid.map((c, idx) => ({
            name: c.kategori,
            value: c.omzetNet > 0 ? c.omzetNet : c.konsul * 1_000_000,
            itemStyle: {
              color:
                c.kategori === selectedCategoryObj?.kategori
                  ? chartColors.selectedTileBg
                  : chartColors.treemapPalette[idx % chartColors.treemapPalette.length],
            },
            meta: c,
          })),
        },
      ],
    };
  }, [categoryMetrics, selectedCategoryObj, chartColors, tooltipStyle]);

  const ticketChartOption = useMemo<EChartsCoreOption>(() => {
    const withDeals = [...categoryMetrics]
      .filter((c) => c.dealBerNominal > 0)
      .sort((a, b) => (a.ticketSize ?? 0) - (b.ticketSize ?? 0));

    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const c = withDeals[idx];
          if (!c) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${c.kategori}</div>`,
            `<div>Rata-rata Deal: <b>${formatCurrencyFull(c.ticketSize ?? 0)}</b> (${c.dealBerNominal}/${c.deal} nominal)</div>`,
            `<div>Total Omzet: <b>${formatCurrencyFull(c.omzetNet)}</b></div>`,
            `<div>Deal / Konsul: <b>${formatRatioWithDenominator(c.deal, c.konsul, 2)}</b></div>`,
          ].join('');
        },
      },
      grid: { left: 155, right: 28, top: 12, bottom: 26 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (v: number) => formatCurrencyCompact(v),
        },
      },
      yAxis: {
        type: 'category',
        data: withDeals.map((c) => c.kategori),
        axisLabel: { color: chartColors.textPrimary, fontSize: 11, width: 142, overflow: 'truncate' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: {
            borderRadius: [0, 4, 4, 0],
            color: (params: { dataIndex: number }) =>
              withDeals[params.dataIndex]?.kategori === selectedCategoryObj?.kategori
                ? chartColors.konsul
                : chartColors.deal,
          },
          data: withDeals.map((c) => Math.round(c.ticketSize ?? 0)),
        },
      ],
    };
  }, [categoryMetrics, selectedCategoryObj, chartColors, tooltipStyle]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Master Panel: Charts + Ranking Table (7 cols) */}
        <div className="space-y-5 lg:col-span-7">
          <EChartBox
            title={
              chartView === 'treemap'
                ? 'Peta Kontribusi Omzet & Konsul per Kategori'
                : 'Perbandingan Nilai Rata-rata Deal per Kategori'
            }
            subtitle="Klik salah satu kategori untuk membuka rincian lengkap di panel kanan."
            height={330}
            option={chartView === 'treemap' ? treemapOption : ticketChartOption}
            isEmpty={categoryMetrics.length === 0}
            headerRight={
              <SegmentedTabs
                value={chartView}
                onValueChange={(v) => setChartView(v as 'treemap' | 'ticket')}
              >
                <SegmentedTabsList>
                  <SegmentedTabsTrigger value="treemap">Porsi Omzet</SegmentedTabsTrigger>
                  <SegmentedTabsTrigger value="ticket">Rata-rata Deal</SegmentedTabsTrigger>
                </SegmentedTabsList>
              </SegmentedTabs>
            }
            onChartClick={(p) => {
              if (p.name) {
                dispatch({ type: 'SET_SELECTED_CATEGORY', kategori: p.name });
              }
            }}
            tableFallback={{
              columns: ['Kategori', 'Konsul', 'Porsi', 'Survey', 'Deal', 'Omzet Net', 'Rata-rata Deal'],
              rows: categoryMetrics.map((c) => [
                c.kategori,
                formatInteger(c.konsul),
                formatPercent(c.shareKonsul, 1),
                formatInteger(c.survey),
                formatInteger(c.deal),
                formatCurrencyFull(c.omzetNet),
                c.ticketSize ? formatCurrencyFull(c.ticketSize) : '—',
              ]),
            }}
          />

          <section className="space-y-2.5">
            <SectionHeader
              title={`17 Kategori Kebutuhan Ternormalisasi (${categoryMetrics.length} aktif)`}
              subtitle="Klik baris kategori untuk melihat variasi label asli, wilayah dominan, dan akun dominan."
            />
            <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
              <table className="w-full min-w-[680px] border-collapse text-left text-[12.5px]">
                <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                  <tr className="border-b border-border-hairline">
                    <th className="px-4 py-2.5">Kategori</th>
                    <th className="px-3 py-2.5 text-right">Konsul (Porsi)</th>
                    <th className="px-3 py-2.5 text-right">Survey</th>
                    <th className="px-3 py-2.5 text-right">Deal</th>
                    <th className="px-3 py-2.5 text-right">Deal/Konsul</th>
                    <th className="px-3 py-2.5 text-right">Omzet Net</th>
                    <th className="px-4 py-2.5 text-right">Ticket</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tnum">
                  {categoryMetrics.map((c) => {
                    const active = selectedCategoryObj?.kategori === c.kategori;
                    return (
                      <tr
                        key={c.kategori}
                        onClick={() =>
                          dispatch({ type: 'SET_SELECTED_CATEGORY', kategori: c.kategori })
                        }
                        className={cn(
                          'cursor-pointer transition-colors',
                          active ? 'bg-konsul-soft' : 'hover:bg-surface-muted',
                        )}
                      >
                        <td className="px-4 py-2.5 font-medium text-ink">{c.kategori}</td>
                        <td className="px-3 py-2.5 text-right">
                          <span className="font-medium text-ink">{formatInteger(c.konsul)}</span>{' '}
                          <span className="text-[11px] text-ink-secondary">
                            ({formatPercent(c.shareKonsul, 1)})
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right text-survey-text">
                          {formatInteger(c.survey)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-deal-text">
                          {formatInteger(c.deal)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-ink">
                          {formatPercent(c.dealPerKonsul, 2)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-medium text-ink">
                          {formatCurrencyCompact(c.omzetNet)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-ink-secondary">
                          {c.ticketSize ? formatCurrencyCompact(c.ticketSize) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Sticky Category Inspector (5 cols) */}
        <aside
          aria-label="Detail Kategori Terpilih"
          className="space-y-4 rounded-[12px] border border-border-hairline bg-surface p-5 lg:sticky lg:top-36 lg:col-span-5"
        >
          {selectedCategoryObj ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-hairline pb-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-konsul-text">
                    Inspektur Kategori
                  </div>
                  <h2 className="mt-0.5 text-[18px] font-semibold text-ink">
                    {selectedCategoryObj.kategori}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'SET_CATEGORIES',
                      categories: [selectedCategoryObj.kategori],
                    })
                  }
                  className="pressable inline-flex items-center gap-1.5 rounded-[8px] border border-konsul/30 bg-konsul-soft px-2.5 py-1.5 text-[12px] font-medium text-konsul-text hover:bg-konsul/20"
                >
                  <Filter className="h-3.5 w-3.5" />
                  <span>Filter Global</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[12.5px] tnum">
                <div className="rounded-[9px] bg-surface-muted p-3">
                  <div className="text-[11px] text-ink-secondary">Konsul &amp; Porsi</div>
                  <div className="font-display mt-0.5 text-[16px] font-semibold text-ink">
                    {formatInteger(selectedCategoryObj.konsul)}
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    {formatPercent(selectedCategoryObj.shareKonsul, 2)} dari total
                  </div>
                </div>
                <div className="rounded-[9px] bg-surface-muted p-3">
                  <div className="text-[11px] text-ink-secondary">Omzet Net &amp; Porsi</div>
                  <div className="font-display mt-0.5 text-[16px] font-semibold text-ink">
                    {formatCurrencyCompact(selectedCategoryObj.omzetNet)}
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    {formatPercent(selectedCategoryObj.shareOmzet, 2)} total omzet
                  </div>
                </div>
                <div className="rounded-[9px] bg-surface-muted p-3">
                  <div className="text-[11px] text-ink-secondary">Rasio Deal / Survey</div>
                  <div className="font-display mt-0.5 text-[15px] font-semibold text-deal-text">
                    {formatPercent(selectedCategoryObj.dealPerSurvey, 2)}
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    {formatInteger(selectedCategoryObj.deal)} deal /{' '}
                    {formatInteger(selectedCategoryObj.survey)} survey
                  </div>
                </div>
                <div className="rounded-[9px] bg-surface-muted p-3">
                  <div className="text-[11px] text-ink-secondary">Rata-rata Nilai Deal</div>
                  <div className="font-display mt-0.5 text-[15px] font-semibold text-ink">
                    {selectedCategoryObj.ticketSize
                      ? formatCurrencyCompact(selectedCategoryObj.ticketSize)
                      : '—'}
                  </div>
                  <div className="text-[11px] text-ink-secondary">
                    {selectedCategoryObj.dealBerNominal}/{selectedCategoryObj.deal} deal nominal
                  </div>
                </div>
              </div>

              {(selectedCategoryObj.dealPerSurvey ?? 0) > 1 && (
                <ContextNotice tone="warning">
                  Rasio Deal/Survey melebihi 100% ({formatRatioWithDenominator(selectedCategoryObj.deal, selectedCategoryObj.survey, 1)}) karena sebagian deal berasal langsung dari Rekap Saldo atau status kontrak tanpa catatan survey pada periode yang sama.
                </ContextNotice>
              )}

              <div>
                <h3 className="text-[12px] font-semibold text-ink">
                  Wilayah Dominan (Kota/Kab)
                </h3>
                <ul className="mt-1.5 divide-y divide-border-subtle text-[12px] tnum">
                  {selectedCategoryObj.topCities.length === 0 ? (
                    <li className="py-2 text-ink-secondary">Tidak ada kota terpetakan pada filter ini.</li>
                  ) : (
                    selectedCategoryObj.topCities.map((city) => (
                      <li key={city.name} className="flex items-center justify-between py-1.5">
                        <span className="truncate font-medium text-ink">{city.name}</span>
                        <span className="text-ink-secondary">
                          {formatInteger(city.konsul)} konsul · {city.deal} deal
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div>
                <h3 className="text-[12px] font-semibold text-ink">Akun Dominan</h3>
                <ul className="mt-1.5 divide-y divide-border-subtle text-[12px] tnum">
                  {selectedCategoryObj.topAccounts.map((acc) => (
                    <li key={acc.name} className="flex items-center justify-between py-1.5">
                      <span className="truncate font-medium text-ink">{acc.name}</span>
                      <span className="text-ink-secondary">
                        {formatInteger(acc.konsul)} konsul · {acc.deal} deal (
                        {formatCurrencyCompact(acc.omzetNet)})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[9px] border border-border-hairline bg-surface-muted p-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                  Audit Variasi Label Asli (Sheet 04)
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-ink">
                  {selectedCategoryObj.variasiLabelAsli}
                </p>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-[13px] text-ink-secondary">
              Pilih kategori untuk melihat rincian.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
