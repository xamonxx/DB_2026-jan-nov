import { useMemo, useState } from 'react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  formatInteger,
  formatPercent,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { useDashboard } from '@/state/dashboardStore';
import {
  EChartBox,
  useChartTheme,
} from '@/components/charts/EChartBox';
import { ContextNotice, SectionHeader } from '@/components/ui/MetricDisplay';
import { CleanSelect } from '@/components/ui/RadixPrimitives';

type TrendMetricKey =
  | 'konsul'
  | 'uniqueKonsul'
  | 'survey'
  | 'deal'
  | 'omzetNet'
  | 'surveyPerKonsul'
  | 'dealPerKonsul'
  | 'kecamatanCompleteness';

const METRIC_LABELS: Record<TrendMetricKey, string> = {
  konsul: 'Aktivitas Konsul',
  uniqueKonsul: 'Konsumen Unik (Konsul)',
  survey: 'Total Survey',
  deal: 'Total Deal',
  omzetNet: 'Omzet Net (Rp)',
  surveyPerKonsul: '% Survey / Konsul',
  dealPerKonsul: '% Deal / Konsul',
  kecamatanCompleteness: '% Kelengkapan Kecamatan',
};

export function TrendsPage() {
  const { analytics, dispatch } = useDashboard();
  const { monthlySeries } = analytics;
  const { colors: chartColors, tooltipStyle } = useChartTheme();

  const [primaryMetric, setPrimaryMetric] = useState<TrendMetricKey>('konsul');
  const [secondaryMetric, setSecondaryMetric] = useState<TrendMetricKey>('dealPerKonsul');

  const extractVal = (m: (typeof monthlySeries)[number], key: TrendMetricKey): number => {
    const val = m[key];
    if (val === null || val === undefined) return 0;
    if (key === 'surveyPerKonsul' || key === 'dealPerKonsul' || key === 'kecamatanCompleteness') {
      return Number((val * 100).toFixed(2));
    }
    return val;
  };

  const formatMetricVal = (val: number, key: TrendMetricKey): string => {
    if (key === 'omzetNet') return formatCurrencyFull(val);
    if (key === 'surveyPerKonsul' || key === 'dealPerKonsul' || key === 'kecamatanCompleteness') {
      return `${val.toFixed(2)}%`;
    }
    return formatInteger(val);
  };

  const multiChartOption = useMemo<EChartsCoreOption>(() => {
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const pt = monthlySeries[idx];
          if (!pt) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt.bulan}</div>`,
            `<div>${METRIC_LABELS[primaryMetric]}: <b>${formatMetricVal(extractVal(pt, primaryMetric), primaryMetric)}</b></div>`,
            `<div>${METRIC_LABELS[secondaryMetric]}: <b>${formatMetricVal(extractVal(pt, secondaryMetric), secondaryMetric)}</b></div>`,
            `<div style="margin-top:4px;color:${chartColors.textSecondary}">Top Akun: ${pt.topAkun}</div>`,
          ].join('');
        },
      },
      legend: {
        top: 0,
        left: 'center',
        textStyle: { color: chartColors.textSecondary, fontSize: 11.5 },
      },
      grid: { left: 56, right: 56, top: 48, bottom: 28 },
      xAxis: {
        type: 'category',
        data: monthlySeries.map((m) => m.shortLabel),
        axisLabel: { color: chartColors.textSecondary, fontSize: 11.5 },
      },
      yAxis: [
        {
          type: 'value',
          name: METRIC_LABELS[primaryMetric],
          nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
          splitLine: { lineStyle: { color: chartColors.gridLine } },
          axisLabel: {
            color: chartColors.textSecondary,
            fontSize: 11,
            formatter: (v: number) =>
              primaryMetric === 'omzetNet'
                ? formatCurrencyCompact(v)
                : primaryMetric.includes('Per') || primaryMetric === 'kecamatanCompleteness'
                  ? `${v}%`
                  : formatInteger(v),
          },
        },
        {
          type: 'value',
          name: METRIC_LABELS[secondaryMetric],
          alignTicks: true,
          nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: chartColors.textSecondary,
            fontSize: 11,
            formatter: (v: number) =>
              secondaryMetric === 'omzetNet'
                ? formatCurrencyCompact(v)
                : secondaryMetric.includes('Per') || secondaryMetric === 'kecamatanCompleteness'
                  ? `${v}%`
                  : formatInteger(v),
          },
        },
      ],
      series: [
        {
          name: METRIC_LABELS[primaryMetric],
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: { color: chartColors.konsul, borderRadius: [4, 4, 0, 0] },
          data: monthlySeries.map((m) => extractVal(m, primaryMetric)),
        },
        {
          name: METRIC_LABELS[secondaryMetric],
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 7,
          lineStyle: { width: 2.4, color: chartColors.deal },
          itemStyle: { color: chartColors.deal },
          data: monthlySeries.map((m) => extractVal(m, secondaryMetric)),
        },
      ],
    };
  }, [monthlySeries, primaryMetric, secondaryMetric, chartColors, tooltipStyle]);

  const momOption = useMemo<EChartsCoreOption>(() => {
    const sliced = monthlySeries.slice(1);
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: chartColors.textSecondary, fontSize: 11 },
      },
      grid: { left: 48, right: 20, top: 34, bottom: 28 },
      xAxis: {
        type: 'category',
        data: sliced.map((m) => m.shortLabel),
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${v}%`,
        },
      },
      series: [
        {
          name: 'MoM Konsul (%)',
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: { color: chartColors.konsul, borderRadius: [3, 3, 0, 0] },
          data: sliced.map((m) =>
            m.momKonsulPct !== null ? Number((m.momKonsulPct * 100).toFixed(1)) : 0,
          ),
        },
        {
          name: 'MoM Omzet (%)',
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: {
            borderRadius: [3, 3, 0, 0],
            color: (params: { value: number }) =>
              params.value >= 0 ? chartColors.deal : chartColors.negative,
          },
          data: sliced.map((m) =>
            m.momOmzetPct !== null ? Number((m.momOmzetPct * 100).toFixed(1)) : 0,
          ),
        },
      ],
    };
  }, [monthlySeries, chartColors, tooltipStyle]);

  const completenessOption = useMemo<EChartsCoreOption>(() => {
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
      },
      grid: { left: 46, right: 18, top: 20, bottom: 28 },
      xAxis: {
        type: 'category',
        data: monthlySeries.map((m) => m.shortLabel),
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        max: 50,
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (v: number) => `${v}%`,
        },
      },
      series: [
        {
          name: '% Kelengkapan Kecamatan',
          type: 'line',
          smooth: 0.25,
          symbolSize: 6,
          areaStyle: { color: chartColors.warningArea },
          lineStyle: { width: 2.2, color: chartColors.warning },
          itemStyle: { color: chartColors.warning },
          data: monthlySeries.map((m) =>
            m.kecamatanCompleteness !== null
              ? Number((m.kecamatanCompleteness * 100).toFixed(1))
              : 0,
          ),
        },
      ],
    };
  }, [monthlySeries, chartColors, tooltipStyle]);

  return (
    <div className="space-y-6">
      <ContextNotice tone="info">
        Periode laporan bulanan mengikuti aturan resmi workbook: tanggal <b>16 bulan sebelumnya s.d. tanggal 15 bulan berjalan</b> (dengan seluruh isi DB GRUP ALL dipetakan ke November dan TEAM A–F ke Oktober).
      </ContextNotice>

      <EChartBox
        title="Perbandingan Dinamika Bulanan Multi-Metrik (Januari – November 2026)"
        subtitle="Pilih dua metrik untuk dibandingkan bersebelahan. Klik batang bulan untuk cross-filter global."
        height={350}
        option={multiChartOption}
        headerRight={
          <div className="flex flex-wrap items-center gap-2">
            <CleanSelect
              value={primaryMetric}
              onValueChange={(v) => setPrimaryMetric(v as TrendMetricKey)}
              ariaLabel="Pilih metrik utama grafik bulanan"
              options={Object.entries(METRIC_LABELS).map(([value, label]) => ({
                value,
                label: `Batang: ${label}`,
              }))}
            />
            <CleanSelect
              value={secondaryMetric}
              onValueChange={(v) => setSecondaryMetric(v as TrendMetricKey)}
              ariaLabel="Pilih metrik garis pembanding"
              options={Object.entries(METRIC_LABELS).map(([value, label]) => ({
                value,
                label: `Garis: ${label}`,
              }))}
            />
          </div>
        }
        onChartClick={(p) => {
          if (typeof p.dataIndex === 'number') {
            const pt = monthlySeries[p.dataIndex];
            if (pt) dispatch({ type: 'TOGGLE_PERIOD', periode: pt.periode });
          }
        }}
        tableFallback={{
          columns: ['Bulan', 'Konsul', 'Survey', 'Deal', 'Deal/Konsul', 'Omzet Net'],
          rows: monthlySeries.map((m) => [
            m.bulan,
            formatInteger(m.konsul),
            formatInteger(m.survey),
            formatInteger(m.deal),
            formatPercent(m.dealPerKonsul, 2),
            formatCurrencyFull(m.omzetNet),
          ]),
        }}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <EChartBox
          title="Pertumbuhan Bulan ke Bulan (MoM %)"
          subtitle="Perubahan relatif Konsul dan Omzet Net dibanding bulan sebelumnya."
          height={280}
          option={momOption}
        />

        <EChartBox
          title="Kelengkapan Data Kecamatan per Bulan (%)"
          subtitle="Penurunan Agustus–Oktober berkorelasi dengan lonjakan lead iklan tanpa alamat lengkap."
          height={280}
          option={completenessOption}
        />
      </div>

      {/* Monthly Attribution Table */}
      <section className="space-y-3">
        <SectionHeader
          title="Atribusi Bulanan: Kota, Akun, Kategori & Sumber Konsul"
          subtitle="Klik bulan untuk mengunci analisis pada periode tertentu."
        />
        <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
          <table className="w-full min-w-[980px] border-collapse text-left text-[12px]">
            <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr className="border-b border-border-hairline">
                <th className="px-4 py-2.5">Bulan</th>
                <th className="px-3 py-2.5 text-right">Konsul (Unik)</th>
                <th className="px-3 py-2.5 text-right">Survey</th>
                <th className="px-3 py-2.5 text-right">Deal</th>
                <th className="px-3 py-2.5 text-right">Deal/Konsul</th>
                <th className="px-3 py-2.5 text-right">Omzet Net</th>
                <th className="px-3 py-2.5">Kota/Kab Teratas (Sheet 06)</th>
                <th className="px-3 py-2.5">Akun Teratas</th>
                <th className="px-4 py-2.5">Sumber Dominan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle tnum">
              {monthlySeries.map((m) => (
                <tr key={m.periode} className="hover:bg-surface-muted">
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'TOGGLE_PERIOD', periode: m.periode })}
                      className="font-semibold text-ink hover:text-konsul-text"
                    >
                      {m.bulan}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <span className="font-medium text-ink">{formatInteger(m.konsul)}</span>{' '}
                    <span className="text-ink-secondary">({formatInteger(m.uniqueKonsul)})</span>
                  </td>
                  <td className="px-3 py-2.5 text-right text-survey-text">
                    {formatInteger(m.survey)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-deal-text">
                    {formatInteger(m.deal)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <span
                      className={cn(
                        'font-medium',
                        (m.dealPerKonsul ?? 0) >= 0.06 ? 'text-deal-text' : 'text-ink',
                      )}
                    >
                      {formatPercent(m.dealPerKonsul, 2)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium text-ink">
                    {formatCurrencyCompact(m.omzetNet)}
                  </td>
                  <td className="px-3 py-2.5 text-ink">{m.topKotaKab}</td>
                  <td className="px-3 py-2.5 text-ink">{m.topAkun}</td>
                  <td className="max-w-[240px] truncate px-4 py-2.5 text-ink-secondary" title={m.fileSumberKonsul}>
                    {m.fileSumberKonsul}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
