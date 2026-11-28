import { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronRight, MapPin } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  formatInteger,
  formatPercent,
  formatRatioWithDenominator,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { computeDashboardAnalytics } from '@/data/aggregator';
import { MISSING_REGION_LABEL, SMALL_SAMPLE_THRESHOLD } from '@/data/schemas';
import { useDashboard } from '@/state/dashboardStore';
import {
  EChartBox,
  useChartTheme,
} from '@/components/charts/EChartBox';
import {
  ContextNotice,
  SampleBadge,
  SectionHeader,
} from '@/components/ui/MetricDisplay';
import { CleanSelect } from '@/components/ui/RadixPrimitives';

type RegionMetricKey = 'konsul' | 'survey' | 'deal' | 'omzetNet' | 'dealPerKonsul';
type SortField = 'konsul' | 'survey' | 'deal' | 'dealPerKonsul' | 'omzetNet' | 'ticketSize';

export function RegionalPage() {
  const { state, dispatch, analytics, dataset } = useDashboard();
  const { filter } = state;
  const chart = useChartTheme();
  const { isDark, colors: chartColors, tooltipStyle } = chart;

  const [barMetric, setBarMetric] = useState<RegionMetricKey>('konsul');
  const [includeMissing, setIncludeMissing] = useState(false);
  const [onlyValidSample, setOnlyValidSample] = useState(false);
  const [sortField, setSortField] = useState<SortField>('konsul');
  const [sortDesc, setSortDesc] = useState(true);

  // Determine current drill-down level based on global regional filter
  const currentLevel: 'provinsi' | 'kotaKab' | 'kecamatan' = filter.kotaKab
    ? 'kecamatan'
    : filter.provinsi
      ? 'kotaKab'
      : 'provinsi';

  const rawRows = useMemo(() => {
    if (currentLevel === 'provinsi') return analytics.provinsiMetrics;
    if (currentLevel === 'kotaKab') return analytics.kotaMetrics;
    return analytics.kecamatanMetrics;
  }, [currentLevel, analytics.provinsiMetrics, analytics.kotaMetrics, analytics.kecamatanMetrics]);

  const displayName = (r: (typeof rawRows)[number]) => {
    if (r.level === 'provinsi') return r.provinsi;
    if (r.level === 'kotaKab') return r.kotaKab;
    return r.kecamatan;
  };

  const filteredRegions = useMemo(() => {
    return rawRows.filter((r) => {
      const name = displayName(r);
      if (!includeMissing && name === MISSING_REGION_LABEL) return false;
      if (onlyValidSample && r.konsul < SMALL_SAMPLE_THRESHOLD) return false;
      return true;
    });
  }, [rawRows, includeMissing, onlyValidSample]);

  const sortedRegions = useMemo(() => {
    const copy = [...filteredRegions];
    copy.sort((a, b) => {
      const va = a[sortField] ?? -1;
      const vb = b[sortField] ?? -1;
      return sortDesc ? vb - va : va - vb;
    });
    return copy;
  }, [filteredRegions, sortField, sortDesc]);

  const barRows = useMemo(() => {
    const copy = [...filteredRegions];
    copy.sort((a, b) => (b[barMetric] ?? -1) - (a[barMetric] ?? -1));
    return copy.slice(0, 15).reverse();
  }, [filteredRegions, barMetric]);

  const barOption = useMemo<EChartsCoreOption>(() => {
    const colorMap: Record<RegionMetricKey, string> = {
      konsul: chartColors.konsul,
      survey: chartColors.survey,
      deal: chartColors.deal,
      omzetNet: chartColors.omzetBar,
      dealPerKonsul: chartColors.deal,
    };

    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const r = barRows[idx];
          if (!r) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${displayName(r)}</div>`,
            r.level !== 'provinsi' ? `<div style="color:${chartColors.textSecondary};margin-bottom:4px">${r.provinsi}${r.level === 'kecamatan' ? ` · ${r.kotaKab}` : ''}</div>` : '',
            `<div>Konsul: <b>${formatInteger(r.konsul)}</b> (${formatInteger(r.uniqueKonsul)} unik)</div>`,
            `<div>Survey: <b>${formatInteger(r.survey)}</b> (${formatRatioWithDenominator(r.survey, r.konsul, 1)})</div>`,
            `<div>Deal: <b>${formatInteger(r.deal)}</b> (${formatRatioWithDenominator(r.deal, r.konsul, 2)})</div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(r.omzetNet)}</b></div>`,
            `<div>Status Sampel: <b>${r.sampleStatus}</b></div>`,
          ].join('');
        },
      },
      grid: { left: 148, right: 32, top: 12, bottom: 26 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (val: number) => {
            if (barMetric === 'omzetNet') return formatCurrencyCompact(val);
            if (barMetric === 'dealPerKonsul') return `${val.toFixed(1)}%`;
            return formatInteger(val);
          },
        },
      },
      yAxis: {
        type: 'category',
        data: barRows.map((r) => displayName(r)),
        axisLine: { lineStyle: { color: chartColors.axisLine } },
        axisLabel: {
          color: chartColors.textPrimary,
          fontSize: 11.5,
          width: 136,
          overflow: 'truncate',
        },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          itemStyle: { color: colorMap[barMetric], borderRadius: [0, 4, 4, 0] },
          data: barRows.map((r) => {
            if (barMetric === 'dealPerKonsul') {
              return r.dealPerKonsul !== null ? Number((r.dealPerKonsul * 100).toFixed(2)) : 0;
            }
            return r[barMetric] ?? 0;
          }),
        },
      ],
    };
  }, [barRows, barMetric, chartColors, tooltipStyle]);

  const scatterOption = useMemo<EChartsCoreOption>(() => {
    const pts = filteredRegions.filter((r) => r.konsul > 0);
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'item',
        formatter: (p: unknown) => {
          const d = (p as { data?: { meta: (typeof pts)[number] } }).data?.meta;
          if (!d) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${displayName(d)}</div>`,
            `<div>Konsul: <b>${formatInteger(d.konsul)}</b> · Deal: <b>${formatInteger(d.deal)}</b></div>`,
            `<div>Rasio Deal/Konsul: <b>${formatRatioWithDenominator(d.deal, d.konsul, 2)}</b></div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(d.omzetNet)}</b></div>`,
            `<div style="margin-top:3px;color:${d.sampleStatus === 'Sampel Kecil' ? chartColors.warning : chartColors.deal}">${d.sampleStatus}</div>`,
          ].join('');
        },
      },
      grid: { left: 54, right: 24, top: 32, bottom: 38 },
      xAxis: {
        type: 'value',
        name: 'Volume Konsul',
        nameLocation: 'middle',
        nameGap: 24,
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
          data: pts.map((r) => ({
            value: [
              r.konsul,
              r.dealPerKonsul !== null ? Number((r.dealPerKonsul * 100).toFixed(2)) : 0,
            ],
            symbolSize: Math.max(8, Math.min(30, Math.sqrt(r.deal + 1) * 3.8)),
            itemStyle: {
              color:
                r.sampleStatus === 'Sampel Kecil'
                  ? isDark
                    ? 'rgba(245, 166, 35, 0.76)'
                    : 'rgba(180, 105, 14, 0.72)'
                  : isDark
                    ? 'rgba(59, 158, 255, 0.76)'
                    : 'rgba(0, 113, 227, 0.72)',
              borderColor:
                r.sampleStatus === 'Sampel Kecil' ? chartColors.warning : chartColors.konsul,
              borderWidth: 1,
            },
            meta: r,
          })),
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { type: 'dashed', color: chartColors.warning, width: 1.5 },
            label: {
              formatter: 'Batas Sampel Layak (10 Konsul)',
              position: 'insideEndTop',
              color: chartColors.warning,
              fontSize: 11,
            },
            data: [{ xAxis: SMALL_SAMPLE_THRESHOLD }],
          },
        },
      ],
    };
  }, [filteredRegions, isDark, chartColors, tooltipStyle]);

  const heatmapOption = useMemo<EChartsCoreOption>(() => {
    const top12 = filteredRegions.slice(0, 12);
    const cols = ['Konsul', 'Survey', 'Deal', 'Survey/Konsul %', 'Deal/Konsul %', 'Kelengkapan Kec. %'];
    const yLabels = top12.map((r) => displayName(r)).reverse();
    const reversed = [...top12].reverse();

    const maxK = Math.max(1, ...top12.map((r) => r.konsul));
    const maxS = Math.max(1, ...top12.map((r) => r.survey));
    const maxD = Math.max(1, ...top12.map((r) => r.deal));
    const maxSK = Math.max(0.01, ...top12.map((r) => r.surveyPerKonsul ?? 0));
    const maxDK = Math.max(0.01, ...top12.map((r) => r.dealPerKonsul ?? 0));

    const data: Array<[number, number, number, string]> = [];
    reversed.forEach((r, yIdx) => {
      data.push([0, yIdx, Math.round((r.konsul / maxK) * 100), formatInteger(r.konsul)]);
      data.push([1, yIdx, Math.round((r.survey / maxS) * 100), formatInteger(r.survey)]);
      data.push([2, yIdx, Math.round((r.deal / maxD) * 100), formatInteger(r.deal)]);
      data.push([
        3,
        yIdx,
        Math.round(((r.surveyPerKonsul ?? 0) / maxSK) * 100),
        formatPercent(r.surveyPerKonsul, 1),
      ]);
      data.push([
        4,
        yIdx,
        Math.round(((r.dealPerKonsul ?? 0) / maxDK) * 100),
        formatPercent(r.dealPerKonsul, 2),
      ]);
      data.push([
        5,
        yIdx,
        Math.round((r.kecamatanCompleteness ?? 0) * 100),
        formatPercent(r.kecamatanCompleteness, 0),
      ]);
    });

    return {
      tooltip: {
        ...tooltipStyle,
        position: 'top',
        formatter: (p: unknown) => {
          const val = (p as { data?: [number, number, number, string] }).data;
          if (!val) return '';
          return `<b>${yLabels[val[1]]}</b><br/>${cols[val[0]]}: <b>${val[3]}</b>`;
        },
      },
      grid: { left: 136, right: 28, top: 14, bottom: 56 },
      xAxis: {
        type: 'category',
        data: cols,
        axisLabel: { color: chartColors.textSecondary, fontSize: 10.5, interval: 0, rotate: 18 },
        splitArea: { show: false },
      },
      yAxis: {
        type: 'category',
        data: yLabels,
        axisLabel: { color: chartColors.textPrimary, fontSize: 11, width: 124, overflow: 'truncate' },
      },
      visualMap: {
        show: false,
        min: 0,
        max: 100,
        inRange: {
          color: chartColors.heatmapRange,
        },
      },
      series: [
        {
          type: 'heatmap',
          data,
          label: {
            show: true,
            fontSize: 10.5,
            color: chartColors.heatmapLabel,
            formatter: (p: unknown) => {
              const d = (p as { data?: [number, number, number, string] }).data;
              return d ? d[3] : '';
            },
          },
          itemStyle: { borderColor: chartColors.cellBorder, borderWidth: 2, borderRadius: 3 },
        },
      ],
    };
  }, [filteredRegions, chartColors, tooltipStyle]);

  // Spotlight breakdown for current drilled region (shows top categories & accounts in that region)
  const regionSpotlight = useMemo(() => {
    const topCats = analytics.categoryMetrics.slice(0, 5);
    const topAccs = analytics.accountMetrics.slice(0, 5);
    return { topCats, topAccs };
  }, [analytics.categoryMetrics, analytics.accountMetrics]);

  // Overall missing region counts across current dataset filter (without region exclusion)
  const baselineCompleteness = useMemo(() => {
    if (!filter.provinsi && !filter.kotaKab && !filter.kecamatan) return analytics.summary;
    return computeDashboardAnalytics(dataset, {
      ...filter,
      provinsi: null,
      kotaKab: null,
      kecamatan: null,
    }).summary;
  }, [dataset, filter, analytics.summary]);

  const handleDrillRow = (r: (typeof sortedRegions)[number]) => {
    if (r.level === 'provinsi') {
      dispatch({ type: 'SET_PROVINSI', provinsi: r.provinsi });
    } else if (r.level === 'kotaKab') {
      dispatch({
        type: 'SET_REGION_PATH',
        provinsi: r.provinsi,
        kotaKab: r.kotaKab,
        kecamatan: null,
      });
    } else {
      dispatch({
        type: 'SET_REGION_PATH',
        provinsi: r.provinsi,
        kotaKab: r.kotaKab,
        kecamatan: r.kecamatan,
      });
    }
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDesc((d) => !d);
    } else {
      setSortField(field);
      setSortDesc(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Drill-down Breadcrumb & Analytical Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border-hairline bg-surface px-4 py-3">
        <nav aria-label="Breadcrumb wilayah" className="flex flex-wrap items-center gap-1.5 text-[13px]">
          <MapPin className="h-4 w-4 text-konsul" aria-hidden="true" />
          <button
            type="button"
            onClick={() =>
              dispatch({ type: 'SET_REGION_PATH', provinsi: null, kotaKab: null, kecamatan: null })
            }
            className={cn(
              'rounded-[6px] px-2 py-0.5 font-medium transition-colors hover:bg-surface-hover',
              !filter.provinsi ? 'bg-konsul-soft text-konsul-text' : 'text-ink-secondary',
            )}
          >
            Semua Provinsi ({analytics.provinsiMetrics.length})
          </button>

          {filter.provinsi && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-ink-tertiary" />
              <button
                type="button"
                onClick={() =>
                  dispatch({
                    type: 'SET_REGION_PATH',
                    provinsi: filter.provinsi,
                    kotaKab: null,
                    kecamatan: null,
                  })
                }
                className={cn(
                  'rounded-[6px] px-2 py-0.5 font-medium transition-colors hover:bg-surface-hover',
                  !filter.kotaKab ? 'bg-konsul-soft text-konsul-text' : 'text-ink-secondary',
                )}
              >
                {filter.provinsi}
              </button>
            </>
          )}

          {filter.kotaKab && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-ink-tertiary" />
              <button
                type="button"
                onClick={() =>
                  dispatch({
                    type: 'SET_REGION_PATH',
                    provinsi: filter.provinsi,
                    kotaKab: filter.kotaKab,
                    kecamatan: null,
                  })
                }
                className={cn(
                  'rounded-[6px] px-2 py-0.5 font-medium transition-colors hover:bg-surface-hover',
                  !filter.kecamatan ? 'bg-konsul-soft text-konsul-text' : 'text-ink-secondary',
                )}
              >
                {filter.kotaKab}
              </button>
            </>
          )}

          {filter.kecamatan && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-ink-tertiary" />
              <span className="rounded-[6px] bg-konsul-soft px-2 py-0.5 font-semibold text-konsul-text">
                {filter.kecamatan}
              </span>
            </>
          )}
        </nav>

        <div className="flex flex-wrap items-center gap-3 text-[12px]">
          <label className="flex cursor-pointer items-center gap-1.5 text-ink">
            <input
              type="checkbox"
              checked={onlyValidSample}
              onChange={(e) => setOnlyValidSample(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#0071E3]"
            />
            <span>Hanya Volume Layak (&ge; 10 konsul)</span>
          </label>

          <label className="flex cursor-pointer items-center gap-1.5 text-ink-secondary">
            <input
              type="checkbox"
              checked={includeMissing}
              onChange={(e) => setIncludeMissing(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#0071E3]"
            />
            <span>Tampilkan &ldquo;Tidak Tercantum&rdquo;</span>
          </label>
        </div>
      </div>

      {/* Data Completeness Callout (no fake geo coordinates) */}
      <ContextNotice tone="neutral">
        Kelengkapan alamat pada cakupan ini: <b>{formatInteger(baselineCompleteness.missingProvinsiCount)}</b> konsul tanpa provinsi dan{' '}
        <b>{formatInteger(baselineCompleteness.missingKecamatanCount)}</b> konsul tanpa kecamatan ({formatPercent(baselineCompleteness.kecamatanCompleteness, 1)} kecamatan terpetakan). Karena dataset tidak memuat koordinat geografis/GeoJSON resmi, modul ini memakai peringkat hierarkis Provinsi &rarr; Kota/Kab &rarr; Kecamatan.
      </ContextNotice>

      {/* Main Split: Ranked Bar (8) + Region Spotlight (4) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <EChartBox
            title={`Peringkat ${currentLevel === 'provinsi' ? 'Provinsi' : currentLevel === 'kotaKab' ? 'Kota / Kabupaten' : 'Kecamatan'} (15 Teratas)`}
            subtitle="Klik salah satu batang wilayah untuk drill-down ke level lebih rinci."
            height={410}
            option={barOption}
            isEmpty={barRows.length === 0}
            headerRight={
              <CleanSelect
                value={barMetric}
                onValueChange={(v) => setBarMetric(v as RegionMetricKey)}
                ariaLabel="Pilih metrik peringkat wilayah"
                options={[
                  { value: 'konsul', label: 'Urut: Konsul' },
                  { value: 'survey', label: 'Urut: Survey' },
                  { value: 'deal', label: 'Urut: Deal' },
                  { value: 'omzetNet', label: 'Urut: Omzet Net' },
                  { value: 'dealPerKonsul', label: 'Urut: % Deal/Konsul' },
                ]}
              />
            }
            onChartClick={(p) => {
              if (typeof p.dataIndex === 'number') {
                const target = barRows[p.dataIndex];
                if (target) handleDrillRow(target);
              }
            }}
            tableFallback={{
              columns: ['Wilayah', 'Konsul', 'Survey', 'Deal', 'Deal/Konsul', 'Omzet Net', 'Status'],
              rows: barRows
                .slice()
                .reverse()
                .map((r) => [
                  displayName(r),
                  formatInteger(r.konsul),
                  formatInteger(r.survey),
                  formatInteger(r.deal),
                  formatPercent(r.dealPerKonsul, 2),
                  formatCurrencyFull(r.omzetNet),
                  r.sampleStatus,
                ]),
            }}
          />
        </div>

        {/* Contextual Spotlight Inspector */}
        <aside
          aria-label="Detail Konteks Wilayah Terpilih"
          className="flex flex-col justify-between rounded-[12px] border border-border-hairline bg-surface p-4 sm:p-5 lg:col-span-4"
        >
          <div className="space-y-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-konsul-text">
                Konteks Wilayah Aktif
              </div>
              <h2 className="mt-0.5 text-[16px] font-semibold text-ink">
                {filter.kecamatan ?? filter.kotaKab ?? filter.provinsi ?? 'Nasional (Semua Provinsi)'}
              </h2>
              <div className="mt-2 grid grid-cols-2 gap-2 border-y border-border-hairline py-2.5 text-[12px] tnum">
                <div>
                  <div className="text-ink-secondary">Konsul / Survey</div>
                  <div className="font-semibold text-ink">
                    {formatInteger(analytics.summary.konsul)} / {formatInteger(analytics.summary.survey)}
                  </div>
                </div>
                <div>
                  <div className="text-ink-secondary">Deal / Omzet</div>
                  <div className="font-semibold text-deal-text">
                    {formatInteger(analytics.summary.deal)} ·{' '}
                    {formatCurrencyCompact(analytics.summary.omzetNet)}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[12px] font-semibold text-ink">
                Kategori Teratas di Wilayah Ini
              </div>
              <ul className="divide-y divide-border-subtle text-[12px]">
                {regionSpotlight.topCats.map((c) => (
                  <li key={c.kategori} className="flex items-center justify-between gap-2 py-1.5">
                    <span className="truncate text-ink">{c.kategori}</span>
                    <span className="shrink-0 text-ink-secondary tnum">
                      {formatInteger(c.konsul)} ({c.deal} deal)
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="mb-1.5 text-[12px] font-semibold text-ink">
                Akun Paling Aktif di Wilayah Ini
              </div>
              <ul className="divide-y divide-border-subtle text-[12px]">
                {regionSpotlight.topAccs.map((a) => (
                  <li key={a.akun} className="flex items-center justify-between gap-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        dispatch({ type: 'SET_ACCOUNTS', accounts: [a.akun] });
                        dispatch({ type: 'SET_ROUTE', route: 'accounts' });
                      }}
                      className="truncate text-left font-medium text-ink hover:text-konsul-text"
                    >
                      {a.akun}
                    </button>
                    <span className="shrink-0 text-ink-secondary tnum">
                      {formatInteger(a.konsul)} · {a.deal} deal
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {/* 6:6 Split: Scatter + Stage Heatmap */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <EChartBox
          title="Volume Konsul vs Rasio Deal/Konsul"
          subtitle="Titik berwarna amber menandakan Sampel Kecil (< 10 konsul) sehingga rasio tinggi belum konklusif."
          height={330}
          option={scatterOption}
          isEmpty={filteredRegions.length === 0}
        />

        <EChartBox
          title="Peta Panas Tahapan Funnel per Wilayah (12 Teratas)"
          subtitle="Intensitas warna dinormalisasi per kolom untuk membandingkan volume dan rasio konversi."
          height={330}
          option={heatmapOption}
          isEmpty={filteredRegions.length === 0}
        />
      </div>

      {/* Sortable Hierarchical Table */}
      <section className="space-y-3">
        <SectionHeader
          title={`Tabel Hierarkis ${currentLevel === 'provinsi' ? 'Provinsi' : currentLevel === 'kotaKab' ? 'Kota/Kabupaten' : 'Kecamatan'} (${sortedRegions.length} entri)`}
          subtitle="Wilayah dengan kurang dari 10 konsul ditandai Sampel Kecil. Klik nama wilayah untuk drill-down."
        />
        <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
          <table className="w-full min-w-[820px] border-collapse text-left text-[12.5px]">
            <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr className="border-b border-border-hairline">
                <th className="px-4 py-2.5">Wilayah</th>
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
                <th className="px-3 py-2.5">Sampel</th>
                <th className="px-4 py-2.5">Kategori Teratas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle tnum">
              {sortedRegions.slice(0, 120).map((r) => (
                <tr key={r.key} className="hover:bg-surface-muted">
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleDrillRow(r)}
                      className="text-left font-medium text-ink hover:text-konsul-text"
                    >
                      <div>{displayName(r)}</div>
                      {r.level !== 'provinsi' && (
                        <div className="text-[11px] font-normal text-ink-secondary">
                          {r.provinsi}
                          {r.level === 'kecamatan' ? ` · ${r.kotaKab}` : ''}
                        </div>
                      )}
                    </button>
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium text-ink">
                    {formatInteger(r.konsul)}{' '}
                    <span className="text-[11px] font-normal text-ink-secondary">
                      ({formatInteger(r.uniqueKonsul)})
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right text-survey-text">
                    {formatInteger(r.survey)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-deal-text">
                    {formatInteger(r.deal)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {formatPercent(r.dealPerKonsul, 2)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium text-ink">
                    {formatCurrencyCompact(r.omzetNet)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-ink-secondary">
                    {r.ticketSize !== null ? formatCurrencyCompact(r.ticketSize) : '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <SampleBadge status={r.sampleStatus} konsul={r.konsul} />
                  </td>
                  <td className="px-4 py-2.5 text-ink-secondary">{r.topKategori}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
