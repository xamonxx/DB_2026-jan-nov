import { useMemo, useState } from 'react';
import { ArrowUpRight, Info } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  formatInteger,
  formatPercent,
  formatRatioWithDenominator,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { MISSING_REGION_LABEL } from '@/data/schemas';
import { useDashboard } from '@/state/dashboardStore';
import {
  EChartBox,
  useChartTheme,
} from '@/components/charts/EChartBox';
import {
  AnimatedNumber,
  ContextNotice,
  SectionHeader,
} from '@/components/ui/MetricDisplay';
import {
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from '@/components/ui/RadixPrimitives';

export function OverviewPage() {
  const { analytics, dataset, state, dispatch } = useDashboard();
  const { summary, monthlySeries, provinsiMetrics, kotaMetrics, accountMetrics, categoryMetrics, directInsights } =
    analytics;
  const chart = useChartTheme();
  const { colors: chartColors, tooltipStyle } = chart;

  const [trendMode, setTrendMode] = useState<'volume' | 'rates'>('volume');
  const [regionRankLevel, setRegionRankLevel] = useState<'provinsi' | 'kota'>('kota');

  const trendOption = useMemo<EChartsCoreOption>(() => {
    const labels = monthlySeries.map((m) => m.shortLabel);

    if (trendMode === 'volume') {
      return {
        tooltip: {
          ...tooltipStyle,
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: unknown) => {
            const list = Array.isArray(params) ? params : [];
            const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
            const pt = monthlySeries[idx];
            if (!pt) return '';
            return [
              `<div style="font-weight:600;margin-bottom:4px">${pt.bulan}</div>`,
              `<div>Konsul: <b>${formatInteger(pt.konsul)}</b> (${formatInteger(pt.uniqueKonsul)} unik)</div>`,
              `<div>Survey: <b>${formatInteger(pt.survey)}</b> (${formatPercent(pt.surveyPerKonsul, 1)})</div>`,
              `<div>Deal: <b>${formatInteger(pt.deal)}</b> (${formatPercent(pt.dealPerKonsul, 2)})</div>`,
              `<div>Omzet Net: <b>${formatCurrencyFull(pt.omzetNet)}</b></div>`,
            ].join('');
          },
        },
        legend: {
          top: 0,
          left: 'center',
          itemWidth: 10,
          itemHeight: 10,
          textStyle: { color: chartColors.textSecondary, fontSize: 11.5 },
        },
        grid: { left: 48, right: 56, top: 48, bottom: 28 },
        xAxis: {
          type: 'category',
          data: labels,
          axisLine: { lineStyle: { color: chartColors.axisLine } },
          axisLabel: { color: chartColors.textSecondary, fontSize: 11.5 },
        },
        yAxis: [
          {
            type: 'value',
            name: 'Konsul',
            nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
            splitLine: { lineStyle: { color: chartColors.gridLine } },
            axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
          },
          {
            type: 'value',
            name: 'Survey & Deal',
            alignTicks: true,
            nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
            splitLine: { show: false },
            axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
          },
        ],
        series: [
          {
            name: 'Konsul',
            type: 'bar',
            barMaxWidth: 24,
            itemStyle: { color: chartColors.konsul, borderRadius: [4, 4, 0, 0] },
            data: monthlySeries.map((m) => m.konsul),
          },
          {
            name: 'Survey',
            type: 'line',
            yAxisIndex: 1,
            smooth: false,
            symbolSize: 6,
            lineStyle: { width: 2.2, color: chartColors.survey },
            itemStyle: { color: chartColors.survey },
            data: monthlySeries.map((m) => m.survey),
          },
          {
            name: 'Deal',
            type: 'line',
            yAxisIndex: 1,
            smooth: false,
            symbolSize: 6,
            lineStyle: { width: 2.2, color: chartColors.deal },
            itemStyle: { color: chartColors.deal },
            data: monthlySeries.map((m) => m.deal),
          },
        ],
      };
    }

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
            `<div>Survey / Konsul: <b>${formatRatioWithDenominator(pt.survey, pt.konsul, 2)}</b></div>`,
            `<div>Deal / Konsul: <b>${formatRatioWithDenominator(pt.deal, pt.konsul, 2)}</b></div>`,
            `<div>Deal / Survey: <b>${formatRatioWithDenominator(pt.deal, pt.survey, 2)}</b></div>`,
            `<div>Kelengkapan Kec.: <b>${formatPercent(pt.kecamatanCompleteness, 1)}</b></div>`,
          ].join('');
        },
      },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: chartColors.textSecondary, fontSize: 11.5 },
      },
      grid: { left: 48, right: 20, top: 48, bottom: 28 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: chartColors.axisLine } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11.5 },
      },
      yAxis: {
        type: 'value',
        name: 'Rasio (%)',
        nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (val: number) => `${val}%`,
        },
      },
      series: [
        {
          name: 'Survey / Konsul',
          type: 'line',
          smooth: false,
          symbolSize: 6,
          lineStyle: { width: 2.2, color: chartColors.survey },
          itemStyle: { color: chartColors.survey },
          data: monthlySeries.map((m) =>
            m.surveyPerKonsul !== null ? Number((m.surveyPerKonsul * 100).toFixed(2)) : 0,
          ),
        },
        {
          name: 'Deal / Konsul',
          type: 'line',
          smooth: false,
          symbolSize: 6,
          lineStyle: { width: 2.2, color: chartColors.deal },
          itemStyle: { color: chartColors.deal },
          data: monthlySeries.map((m) =>
            m.dealPerKonsul !== null ? Number((m.dealPerKonsul * 100).toFixed(2)) : 0,
          ),
        },
        {
          name: 'Deal / Survey',
          type: 'line',
          smooth: false,
          symbolSize: 6,
          lineStyle: { width: 1.8, type: 'dashed', color: chartColors.warning },
          itemStyle: { color: chartColors.warning },
          data: monthlySeries.map((m) =>
            m.dealPerSurvey !== null ? Number((m.dealPerSurvey * 100).toFixed(2)) : 0,
          ),
        },
      ],
    };
  }, [monthlySeries, trendMode, chartColors, tooltipStyle]);

  const omzetOption = useMemo<EChartsCoreOption>(() => {
    const activeMonths = monthlySeries.filter((m) => m.omzetNet > 0);
    const avgOmzet =
      activeMonths.length > 0
        ? activeMonths.reduce((s, m) => s + m.omzetNet, 0) / activeMonths.length
        : 0;

    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const pt = monthlySeries[idx];
          if (!pt) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt.bulan}</div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(pt.omzetNet)}</b></div>`,
            `<div>Total Deal: <b>${formatInteger(pt.deal)}</b> (${formatInteger(pt.dealBerNominal)} ber-nominal)</div>`,
            `<div>Rata-rata Deal: <b>${pt.ticketSize !== null ? formatCurrencyFull(pt.ticketSize) : '—'}</b></div>`,
          ].join('');
        },
      },
      grid: { left: 56, right: 24, top: 28, bottom: 26 },
      xAxis: {
        type: 'category',
        data: monthlySeries.map((m) => m.shortLabel),
        axisLine: { lineStyle: { color: chartColors.axisLine } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11.5 },
      },
      yAxis: {
        type: 'value',
        name: 'Omzet Net (Rp)',
        nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (v: number) => formatCurrencyCompact(v),
        },
      },
      series: [
        {
          name: 'Omzet Net',
          type: 'bar',
          barMaxWidth: 34,
          itemStyle: { color: chartColors.omzetBar, borderRadius: [5, 5, 0, 0] },
          data: monthlySeries.map((m) => m.omzetNet),
          markLine:
            avgOmzet > 0
              ? {
                  silent: true,
                  symbol: 'none',
                  lineStyle: { type: 'dashed', color: chartColors.textTertiary, width: 1.3 },
                  label: {
                    formatter: `Rata-rata: ${formatCurrencyCompact(avgOmzet)}`,
                    position: 'insideEndTop',
                    color: chartColors.textSecondary,
                    fontSize: 11,
                  },
                  data: [{ yAxis: avgOmzet }],
                }
              : undefined,
        },
      ],
    };
  }, [monthlySeries, chartColors, tooltipStyle]);

  const funnelOption = useMemo<EChartsCoreOption>(() => {
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'item',
        formatter: (p: unknown) => {
          const item = p as { name?: string; value?: number };
          if (item.name === 'Konsul') {
            return `<b>Konsul</b><br/>Aktivitas: ${formatInteger(summary.konsul)}<br/>Konsumen unik: ${formatInteger(summary.uniqueKonsul)}`;
          }
          if (item.name === 'Survey') {
            return `<b>Survey</b><br/>Aktivitas: ${formatInteger(summary.survey)}<br/>Konsumen unik: ${formatInteger(summary.uniqueSurvey)}<br/>Rasio Survey/Konsul: ${formatRatioWithDenominator(summary.survey, summary.konsul)}`;
          }
          return `<b>Deal</b><br/>Aktivitas: ${formatInteger(summary.deal)}<br/>Konsumen unik: ${formatInteger(summary.uniqueDeal)}<br/>Deal/Konsul: ${formatRatioWithDenominator(summary.deal, summary.konsul)}<br/>Deal/Survey: ${formatRatioWithDenominator(summary.deal, summary.survey)}<br/><span style="color:${chartColors.textSecondary}">Termasuk ${formatInteger(summary.rekapSaldoDeals)} deal Rekap Saldo tanpa lead</span>`;
        },
      },
      series: [
        {
          name: 'Funnel',
          type: 'funnel',
          left: '6%',
          right: '6%',
          top: 12,
          bottom: 12,
          minSize: '14%',
          maxSize: '96%',
          sort: 'descending',
          gap: 6,
          label: {
            show: true,
            position: 'inside',
            formatter: (params: unknown) => {
              const p = params as { name: string; value: number };
              return `${p.name}: ${formatInteger(p.value)}`;
            },
            color: '#FFFFFF',
            fontWeight: 600,
            fontSize: 12.5,
            textShadowColor: 'rgba(0,0,0,0.28)',
            textShadowBlur: 3,
          },
          itemStyle: { borderWidth: 0, borderRadius: 6 },
          data: [
            {
              value: summary.konsul,
              name: 'Konsul',
              itemStyle: { color: chartColors.konsulFill },
            },
            {
              value: summary.survey,
              name: 'Survey',
              itemStyle: { color: chartColors.surveyFill },
            },
            {
              value: summary.deal,
              name: 'Deal',
              itemStyle: { color: chartColors.dealFill },
            },
          ],
        },
      ],
    };
  }, [summary, chartColors, tooltipStyle]);

  const topRegions = useMemo(() => {
    const source = regionRankLevel === 'provinsi' ? provinsiMetrics : kotaMetrics;
    return source
      .filter((r) =>
        regionRankLevel === 'provinsi'
          ? r.provinsi !== MISSING_REGION_LABEL
          : r.kotaKab !== MISSING_REGION_LABEL,
      )
      .slice(0, 6);
  }, [regionRankLevel, provinsiMetrics, kotaMetrics]);

  const topAccounts = useMemo(() => accountMetrics.slice(0, 6), [accountMetrics]);
  const topCategories = useMemo(() => categoryMetrics.slice(0, 6), [categoryMetrics]);

  const maxRegionKonsul = topRegions[0]?.konsul || 1;
  const maxAccKonsul = topAccounts[0]?.konsul || 1;
  const maxCatKonsul = topCategories[0]?.konsul || 1;

  return (
    <div className="space-y-6">
      {/* Editorial Period Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-hairline pb-3">
        <div>
          <div className="text-[12px] font-medium text-ink-secondary">
            {dataset.benchmarks.periodCoverage}
          </div>
          <div className="mt-0.5 text-[11.5px] text-ink-tertiary">
            Basis kalkulasi aktif:{' '}
            <span className="font-medium text-ink">
              {state.filter.periodBasis === 'official_stage'
                ? 'Periode Resmi per Tahapan (16 bln lalu – 15 bln berjalan; GRUP ALL = Nov, TEAM A–F = Okt)'
                : `Kohort ${state.filter.periodBasis.replace('periode_', 'Tgl ')}`}
            </span>
          </div>
        </div>
        <div className="text-[11.5px] text-ink-secondary tnum">
          Digenerate workbook: {dataset.benchmarks.generatedAt}
        </div>
      </div>

      {/* Editorial KPI Hairline Strip (NOT 5 heavy cards!) */}
      <section
        aria-label="Indikator Kinerja Utama"
        className="grid grid-cols-1 divide-y divide-border-hairline rounded-[12px] border border-border-hairline bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x"
      >
        <div className="p-4 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0 border-border-hairline">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-konsul" aria-hidden="true" />
            <span>Total Konsul</span>
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-ink">
            <AnimatedNumber value={summary.konsul} formatter={formatInteger} />
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            <span className="font-medium text-ink">{formatInteger(summary.uniqueKonsul)}</span>{' '}
            konsumen unik
          </div>
        </div>

        <div className="p-4 sm:border-b lg:border-b-0 border-border-hairline">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-survey" aria-hidden="true" />
            <span>Total Survey</span>
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-ink">
            <AnimatedNumber value={summary.survey} formatter={formatInteger} />
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            <span className="font-medium text-survey-text">
              {formatPercent(summary.surveyPerKonsul, 2)}
            </span>{' '}
            dari konsul · {formatInteger(summary.uniqueSurvey)} unik
          </div>
        </div>

        <div className="p-4 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0 border-border-hairline">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-deal" aria-hidden="true" />
            <span>Total Deal</span>
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-ink">
            <AnimatedNumber value={summary.deal} formatter={formatInteger} />
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            <span className="font-medium text-deal-text">
              {formatPercent(summary.dealPerKonsul, 2)}
            </span>{' '}
            konsul · <span className="font-medium text-ink">{formatPercent(summary.dealPerSurvey, 2)}</span> survey
          </div>
        </div>

        <div className="p-4 sm:border-b lg:border-b-0 border-border-hairline">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-omzet" aria-hidden="true" />
            <span>Omzet Net Deal</span>
          </div>
          <div
            className="font-display mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-ink"
            title={formatCurrencyFull(summary.omzetNet)}
          >
            <AnimatedNumber value={summary.omzetNet} formatter={formatCurrencyCompact} />
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            Rata-rata Deal{' '}
            <span className="font-medium text-ink">
              {summary.ticketSize !== null ? formatCurrencyCompact(summary.ticketSize) : '—'}
            </span>{' '}
            ({formatInteger(summary.dealBerNominal)}/{formatInteger(summary.deal)} nominal)
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
            <span>Kelengkapan Kecamatan</span>
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-ink">
            <AnimatedNumber
              value={(summary.kecamatanCompleteness ?? 0) * 100}
              formatter={(v) => `${v.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`}
            />
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            {formatInteger(summary.kecamatanCompleteCount)}/{formatInteger(summary.konsul)} terpetakan
          </div>
        </div>
      </section>

      {/* Transparency Note: Activities vs Unique + Rekap Saldo */}
      {summary.rekapSaldoDeals > 0 && (
        <ContextNotice tone="info">
          <span className="font-medium text-ink">Catatan Integritas Funnel:</span> Angka di atas membedakan{' '}
          <span className="font-medium text-ink">jumlah aktivitas</span> ({formatInteger(summary.konsul)} konsul) dari{' '}
          <span className="font-medium text-ink">konsumen unik</span> ({formatInteger(summary.uniqueKonsul)} hash WA). Selain itu, terdapat{' '}
          <span className="font-medium text-ink">{formatInteger(summary.rekapSaldoDeals)} deal Rekap Saldo tanpa lead</span> (senilai{' '}
          {formatCurrencyCompact(summary.rekapSaldoOmzet)}) yang menambah total Deal &amp; Omzet tetapi tidak menambah Konsul maupun Survey.
        </ContextNotice>
      )}

      {/* 7:5 Asymmetric Split: Monthly Performance + Funnel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EChartBox
            title="Tren Aktivitas Bulanan (Januari – November 2026)"
            subtitle="Konsul (sumbu kiri) serta Survey & Deal (sumbu kanan sejajar). Klik bulan untuk filter."
            height={340}
            option={trendOption}
            isEmpty={monthlySeries.every((m) => m.konsul === 0 && m.survey === 0 && m.deal === 0)}
            headerRight={
              <SegmentedTabs
                value={trendMode}
                onValueChange={(v) => setTrendMode(v as 'volume' | 'rates')}
              >
                <SegmentedTabsList>
                  <SegmentedTabsTrigger value="volume">Aktivitas Funnel</SegmentedTabsTrigger>
                  <SegmentedTabsTrigger value="rates">Rasio Konversi %</SegmentedTabsTrigger>
                </SegmentedTabsList>
              </SegmentedTabs>
            }
            onChartClick={(p) => {
              if (typeof p.dataIndex === 'number') {
                const pt = monthlySeries[p.dataIndex];
                if (pt) dispatch({ type: 'TOGGLE_PERIOD', periode: pt.periode });
              }
            }}
            tableFallback={{
              columns: ['Bulan', 'Konsul', 'Unik', 'Survey', 'Deal', 'Deal/Konsul', 'Omzet Net'],
              rows: monthlySeries.map((m) => [
                m.bulan,
                formatInteger(m.konsul),
                formatInteger(m.uniqueKonsul),
                formatInteger(m.survey),
                formatInteger(m.deal),
                formatPercent(m.dealPerKonsul, 2),
                formatCurrencyFull(m.omzetNet),
              ]),
            }}
          />
        </div>

        <div className="lg:col-span-5">
          <EChartBox
            title="Funnel Konsul → Survey → Deal"
            subtitle="Menampilkan volume aktivitas dan rasio antar tahapan beserta denominator resmi."
            height={252}
            option={funnelOption}
            isEmpty={summary.konsul === 0 && summary.survey === 0 && summary.deal === 0}
            tableFallback={{
              columns: ['Tahap', 'Aktivitas', 'Konsumen Unik', 'Rasio'],
              rows: [
                ['Konsul', formatInteger(summary.konsul), formatInteger(summary.uniqueKonsul), '100%'],
                [
                  'Survey',
                  formatInteger(summary.survey),
                  formatInteger(summary.uniqueSurvey),
                  formatRatioWithDenominator(summary.survey, summary.konsul),
                ],
                [
                  'Deal',
                  formatInteger(summary.deal),
                  formatInteger(summary.uniqueDeal),
                  formatRatioWithDenominator(summary.deal, summary.konsul),
                ],
              ],
            }}
          />
          <div className="mt-2.5 grid grid-cols-3 divide-x divide-border-hairline rounded-[10px] border border-border-hairline bg-surface py-2.5 text-center text-[11.5px] tnum">
            <div className="px-2">
              <div className="text-ink-secondary">Survey / Konsul</div>
              <div className="mt-0.5 font-semibold text-survey-text">
                {formatPercent(summary.surveyPerKonsul, 2)}
              </div>
              <div className="text-[10.5px] text-ink-tertiary">
                {formatInteger(summary.survey)}/{formatInteger(summary.konsul)}
              </div>
            </div>
            <div className="px-2">
              <div className="text-ink-secondary">Deal / Survey</div>
              <div className="mt-0.5 font-semibold text-deal-text">
                {formatPercent(summary.dealPerSurvey, 2)}
              </div>
              <div className="text-[10.5px] text-ink-tertiary">
                {formatInteger(summary.deal)}/{formatInteger(summary.survey)}
              </div>
            </div>
            <div className="px-2">
              <div className="text-ink-secondary">Deal / Konsul</div>
              <div className="mt-0.5 font-semibold text-ink">
                {formatPercent(summary.dealPerKonsul, 2)}
              </div>
              <div className="text-[10.5px] text-ink-tertiary">
                {formatInteger(summary.deal)}/{formatInteger(summary.konsul)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width Monthly Revenue Chart */}
      <EChartBox
        title="Grafik Omzet Net Deal Bulanan (Januari – November 2026)"
        subtitle="Nilai Omzet Net per bulan berdasarkan Periode Deal resmi. Klik batang bulan untuk cross-filter."
        height={240}
        option={omzetOption}
        isEmpty={monthlySeries.every((m) => m.omzetNet === 0)}
        onChartClick={(p) => {
          if (typeof p.dataIndex === 'number') {
            const pt = monthlySeries[p.dataIndex];
            if (pt) dispatch({ type: 'TOGGLE_PERIOD', periode: pt.periode });
          }
        }}
        tableFallback={{
          columns: ['Bulan', 'Deal', 'Deal Nominal', 'Omzet Net', 'Rata-rata Deal'],
          rows: monthlySeries.map((m) => [
            m.bulan,
            formatInteger(m.deal),
            formatInteger(m.dealBerNominal),
            formatCurrencyFull(m.omzetNet),
            m.ticketSize !== null ? formatCurrencyFull(m.ticketSize) : '—',
          ]),
        }}
      />

      {/* 3-Column Editorial Ranking Strip */}
      <section aria-label="Peringkat Cepat Lintas Dimensi" className="space-y-3">
        <SectionHeader
          title="Peringkat Lintas Dimensi"
          subtitle="Klik baris mana pun untuk langsung melakukan drill-down dan memfilter modul terkait."
        />

        <div className="grid grid-cols-1 divide-y divide-border-hairline rounded-[12px] border border-border-hairline bg-surface lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {/* Wilayah Ranking */}
          <div className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-[13.5px] font-semibold text-ink">Wilayah Teratas</h3>
              <div className="inline-flex rounded-[7px] border border-border-hairline bg-track p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setRegionRankLevel('kota')}
                  className={cn(
                    'rounded-[5px] px-2 py-0.5 font-medium',
                    regionRankLevel === 'kota'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary',
                  )}
                >
                  Kota/Kab
                </button>
                <button
                  type="button"
                  onClick={() => setRegionRankLevel('provinsi')}
                  className={cn(
                    'rounded-[5px] px-2 py-0.5 font-medium',
                    regionRankLevel === 'provinsi'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-secondary',
                  )}
                >
                  Provinsi
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {topRegions.map((reg) => {
                const name = regionRankLevel === 'provinsi' ? reg.provinsi : reg.kotaKab;
                const pctWidth = Math.max(4, (reg.konsul / maxRegionKonsul) * 100);
                return (
                  <button
                    key={reg.key}
                    type="button"
                    onClick={() => {
                      if (regionRankLevel === 'provinsi') {
                        dispatch({ type: 'SET_PROVINSI', provinsi: reg.provinsi });
                      } else {
                        dispatch({
                          type: 'SET_REGION_PATH',
                          provinsi: reg.provinsi,
                          kotaKab: reg.kotaKab,
                          kecamatan: null,
                        });
                      }
                      dispatch({ type: 'SET_ROUTE', route: 'regional' });
                    }}
                    className="group block w-full text-left"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                      <span className="truncate font-medium text-ink group-hover:text-konsul-text">
                        {name}
                      </span>
                      <span className="shrink-0 text-ink-secondary tnum">
                        <b className="font-semibold text-ink">{formatInteger(reg.konsul)}</b>{' '}
                        · {reg.deal} deal
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-track">
                      <div
                        className="h-full rounded-full bg-konsul transition-[width] duration-300"
                        style={{ width: `${pctWidth}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account Ranking */}
          <div className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-[13.5px] font-semibold text-ink">Akun Teratas</h3>
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_ROUTE', route: 'accounts' })}
                className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-konsul-text hover:underline"
              >
                <span>Semua 69 akun</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-2.5">
              {topAccounts.map((acc) => {
                const pctWidth = Math.max(4, (acc.konsul / maxAccKonsul) * 100);
                return (
                  <button
                    key={acc.akun}
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'SET_ACCOUNTS', accounts: [acc.akun] });
                      dispatch({ type: 'SET_ROUTE', route: 'accounts' });
                    }}
                    className="group block w-full text-left"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                      <span className="truncate font-medium text-ink group-hover:text-konsul-text">
                        {acc.akun}
                      </span>
                      <span className="shrink-0 text-ink-secondary tnum">
                        <b className="font-semibold text-ink">{formatInteger(acc.konsul)}</b>{' '}
                        · {acc.deal} deal ({formatPercent(acc.dealPerKonsul, 1)})
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-track">
                      <div
                        className="h-full rounded-full bg-survey transition-[width] duration-300"
                        style={{ width: `${pctWidth}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Ranking */}
          <div className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-[13.5px] font-semibold text-ink">Distribusi Kategori</h3>
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_ROUTE', route: 'categories' })}
                className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-konsul-text hover:underline"
              >
                <span>Analisis kategori</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-2.5">
              {topCategories.map((cat) => {
                const pctWidth = Math.max(4, (cat.konsul / maxCatKonsul) * 100);
                return (
                  <button
                    key={cat.kategori}
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'SET_SELECTED_CATEGORY', kategori: cat.kategori });
                      dispatch({ type: 'SET_ROUTE', route: 'categories' });
                    }}
                    className="group block w-full text-left"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                      <span className="truncate font-medium text-ink group-hover:text-konsul-text">
                        {cat.kategori}
                      </span>
                      <span className="shrink-0 text-ink-secondary tnum">
                        <b className="font-semibold text-ink">{formatInteger(cat.konsul)}</b>{' '}
                        · {formatCurrencyCompact(cat.omzetNet)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-track">
                      <div
                        className="h-full rounded-full bg-deal transition-[width] duration-300"
                        style={{ width: `${pctWidth}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Direct Business Answers Ledger */}
      <section aria-label="Ringkasan Jawaban Pertanyaan Bisnis" className="space-y-3">
        <SectionHeader
          title="Jawaban Langsung Pertanyaan Bisnis"
          subtitle="Dihitung dinamis dari data aktual pada filter yang sedang aktif."
        />
        <div className="divide-y divide-border-hairline rounded-[12px] border border-border-hairline bg-surface">
          {directInsights.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[11.5px] font-semibold uppercase tracking-[0.03em] text-ink-secondary">
                  {item.title}
                </div>
                <div className="font-display mt-0.5 text-[14px] font-semibold text-ink">
                  {item.headline}
                </div>
                <p className="mt-0.5 text-[12.5px] text-ink-secondary">{item.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_ROUTE', route: item.targetRoute })}
                className="pressable inline-flex shrink-0 items-center gap-1 self-start rounded-[8px] border border-border-hairline bg-surface-muted px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-surface-hover sm:self-center"
              >
                <span>Telusuri</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-konsul" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-[11.5px] text-ink-secondary">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Verifikasi rujukan Sheet 01: 1,215 konsul tanpa provinsi &amp; 9,617 tanpa kecamatan tetap tercatat pada segmen{' '}
            <code className="rounded bg-track px-1 py-0.5 text-[11px] text-ink">{MISSING_REGION_LABEL}</code>.
          </span>
        </div>
      </section>
    </div>
  );
}
