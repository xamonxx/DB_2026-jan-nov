import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Compass,
  Filter,
  Info,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  formatInteger,
  formatPercent,
  formatRatioWithDenominator,
  PERIOD_LABELS,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { FunnelStageFilter } from '@/data/aggregator';
import {
  computeTargetRegionsAnalytics,
  DEFAULT_TARGET_REGIONS_FILTER,
  hasLocalTargetRegionFilters,
  TARGET_AREA_DEFINITIONS,
  type AreaGroupingMode,
  type TargetAccountSummary,
  type TargetAreaId,
  type TargetLeadRow,
  type TargetRegionsLocalFilter,
} from '@/data/targetRegionsAnalytics';
import { useDashboard } from '@/state/dashboardStore';
import { EChartBox, useChartTheme } from '@/components/charts/EChartBox';
import {
  AnimatedNumber,
  ContextNotice,
  SampleBadge,
  SectionHeader,
} from '@/components/ui/MetricDisplay';
import {
  CleanSelect,
  ModalDialog,
  MultiFilterPopover,
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from '@/components/ui/RadixPrimitives';

type RegionChartMode = 'funnel' | 'omzet';
type CategoryChartMetric = 'konsul' | 'deal' | 'omzetNet';
type AccountViewMode = 'ranking' | 'matrix';
type AccountMetricKey = 'konsul' | 'survey' | 'deal' | 'omzetNet';
type AccountSortField = 'konsul' | 'survey' | 'deal' | 'dealPerKonsul' | 'omzetNet' | 'ticketSize';

const LOCAL_FUNNEL_OPTIONS = [
  { value: 'all', label: 'Tahapan: Semua' },
  { value: 'konsul_only', label: 'Konsul saja (belum survey)' },
  { value: 'survey_reached', label: 'Mencapai Survey' },
  { value: 'deal_reached', label: 'Mencapai Deal' },
];

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function TargetRegionsPage() {
  const { dataset, state, dispatch } = useDashboard();
  const { colors: chartColors, tooltipStyle } = useChartTheme();

  const [localFilter, setLocalFilter] = useState<TargetRegionsLocalFilter>(
    DEFAULT_TARGET_REGIONS_FILTER,
  );
  const [regionChartMode, setRegionChartMode] = useState<RegionChartMode>('funnel');
  const [catChartMetric, setCatChartMetric] = useState<CategoryChartMetric>('konsul');
  const [needsTab, setNeedsTab] = useState<'categories' | 'items'>('categories');
  const [accountViewMode, setAccountViewMode] = useState<AccountViewMode>('ranking');
  const [accountChartMetric, setAccountChartMetric] = useState<AccountMetricKey>('konsul');
  const [accSortField, setAccSortField] = useState<AccountSortField>('konsul');
  const [accSortDesc, setAccSortDesc] = useState(true);
  const [showAllRows, setShowAllRows] = useState(false);
  const [selectedLead, setSelectedLead] = useState<TargetLeadRow | null>(null);

  const analytics = useMemo(
    () => computeTargetRegionsAnalytics(dataset, state.filter, localFilter),
    [dataset, state.filter, localFilter],
  );

  const {
    catalog,
    summary,
    regionMetrics,
    accountMetrics,
    categoryMetrics,
    itemNotes,
    rows,
    insights,
    externalRegionConflict,
  } = analytics;

  const localFilterActive = hasLocalTargetRegionFilters(localFilter);

  const handleResetLocal = () => {
    setLocalFilter((prev) => ({
      ...DEFAULT_TARGET_REGIONS_FILTER,
      areaGrouping: prev.areaGrouping,
    }));
  };

  const handleToggleArea = (areaId: TargetAreaId) => {
    setLocalFilter((prev) => ({
      ...prev,
      selectedAreas: toggleItem(prev.selectedAreas, areaId),
    }));
  };

  const handleToggleAccount = (akun: string) => {
    setLocalFilter((prev) => ({
      ...prev,
      selectedAccounts: toggleItem(prev.selectedAccounts, akun),
    }));
  };

  const handleToggleCategory = (kategori: string) => {
    setLocalFilter((prev) => ({
      ...prev,
      selectedCategories: toggleItem(prev.selectedCategories, kategori),
    }));
  };

  // Region comparison chart option
  const regionChartOption = useMemo<EChartsCoreOption>(() => {
    const labels = regionMetrics.map((r) => r.label);

    if (regionChartMode === 'funnel') {
      return {
        tooltip: {
          ...tooltipStyle,
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: unknown) => {
            const list = Array.isArray(params) ? params : [];
            const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
            const r = regionMetrics[idx];
            if (!r) return '';
            return [
              `<div style="font-weight:600;margin-bottom:4px">${r.label}</div>`,
              `<div style="color:${chartColors.textSecondary};margin-bottom:4px">${r.sublabel}</div>`,
              `<div>Leads (Konsul): <b>${formatInteger(r.konsul)}</b> (${formatInteger(r.uniqueKonsul)} unik)</div>`,
              `<div>Survey: <b>${formatInteger(r.survey)}</b> (${formatRatioWithDenominator(r.survey, r.konsul, 1)})</div>`,
              `<div>Deal: <b>${formatInteger(r.deal)}</b> (${formatRatioWithDenominator(r.deal, r.konsul, 2)})</div>`,
              `<div>Omzet Net: <b>${formatCurrencyFull(r.omzetNet)}</b></div>`,
              `<div>Top Akun: <b>${r.topAkun}</b></div>`,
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
        grid: { left: 46, right: 20, top: 44, bottom: 32 },
        xAxis: {
          type: 'category',
          data: labels,
          axisLine: { lineStyle: { color: chartColors.axisLine } },
          axisLabel: {
            color: chartColors.textPrimary,
            fontSize: 11,
            interval: 0,
            rotate: regionMetrics.length > 5 ? 14 : 0,
          },
        },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: chartColors.gridLine } },
          axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
        },
        series: [
          {
            name: 'Leads (Konsul)',
            type: 'bar',
            barMaxWidth: 22,
            itemStyle: { color: chartColors.konsul, borderRadius: [4, 4, 0, 0] },
            data: regionMetrics.map((r) => r.konsul),
          },
          {
            name: 'Survey',
            type: 'bar',
            barMaxWidth: 22,
            itemStyle: { color: chartColors.survey, borderRadius: [4, 4, 0, 0] },
            data: regionMetrics.map((r) => r.survey),
          },
          {
            name: 'Deal',
            type: 'bar',
            barMaxWidth: 22,
            itemStyle: { color: chartColors.deal, borderRadius: [4, 4, 0, 0] },
            data: regionMetrics.map((r) => r.deal),
          },
        ],
      };
    }

    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const r = regionMetrics[idx];
          if (!r) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${r.label}</div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(r.omzetNet)}</b></div>`,
            `<div>Deal / Konsul: <b>${formatRatioWithDenominator(r.deal, r.konsul, 2)}</b></div>`,
            `<div>Rata-rata Deal: <b>${r.ticketSize ? formatCurrencyFull(r.ticketSize) : '—'}</b></div>`,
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
      grid: { left: 58, right: 48, top: 44, bottom: 32 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: chartColors.axisLine } },
        axisLabel: {
          color: chartColors.textPrimary,
          fontSize: 11,
          interval: 0,
          rotate: regionMetrics.length > 5 ? 14 : 0,
        },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Omzet Net',
          nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
          splitLine: { lineStyle: { color: chartColors.gridLine } },
          axisLabel: {
            color: chartColors.textSecondary,
            fontSize: 11,
            formatter: (v: number) => formatCurrencyCompact(v),
          },
        },
        {
          type: 'value',
          name: '% Deal/Konsul',
          alignTicks: true,
          nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: {
            color: chartColors.textSecondary,
            fontSize: 11,
            formatter: (v: number) => `${v}%`,
          },
        },
      ],
      series: [
        {
          name: 'Omzet Net',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: chartColors.omzetBar, borderRadius: [4, 4, 0, 0] },
          data: regionMetrics.map((r) => r.omzetNet),
        },
        {
          name: '% Deal/Konsul',
          type: 'line',
          yAxisIndex: 1,
          symbolSize: 7,
          lineStyle: { width: 2.2, color: chartColors.deal },
          itemStyle: { color: chartColors.deal },
          data: regionMetrics.map((r) =>
            r.dealPerKonsul !== null ? Number((r.dealPerKonsul * 100).toFixed(2)) : 0,
          ),
        },
      ],
    };
  }, [regionMetrics, regionChartMode, chartColors, tooltipStyle]);

  // Category / Needs chart option
  const topCategoriesForChart = useMemo(() => {
    return [...categoryMetrics]
      .sort((a, b) => b[catChartMetric] - a[catChartMetric] || b.konsul - a.konsul)
      .slice(0, 12)
      .reverse();
  }, [categoryMetrics, catChartMetric]);

  const categoryChartOption = useMemo<EChartsCoreOption>(() => {
    const colorMap: Record<CategoryChartMetric, string> = {
      konsul: chartColors.konsul,
      deal: chartColors.deal,
      omzetNet: chartColors.omzetBar,
    };

    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const c = topCategoriesForChart[idx];
          if (!c) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${c.kategori}</div>`,
            `<div>Leads (Konsul): <b>${formatInteger(c.konsul)}</b> (${formatPercent(c.shareKonsul, 1)})</div>`,
            `<div>Survey: <b>${formatInteger(c.survey)}</b> · Deal: <b>${formatInteger(c.deal)}</b></div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(c.omzetNet)}</b></div>`,
            `<div>Area Utama: <b>${c.topRegion}</b> · Top Akun: <b>${c.topAkun}</b></div>`,
          ].join('');
        },
      },
      grid: { left: 148, right: 26, top: 12, bottom: 26 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (v: number) =>
            catChartMetric === 'omzetNet' ? formatCurrencyCompact(v) : formatInteger(v),
        },
      },
      yAxis: {
        type: 'category',
        data: topCategoriesForChart.map((c) => c.kategori),
        axisLine: { lineStyle: { color: chartColors.axisLine } },
        axisLabel: {
          color: chartColors.textPrimary,
          fontSize: 11,
          width: 136,
          overflow: 'truncate',
        },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: { color: colorMap[catChartMetric], borderRadius: [0, 4, 4, 0] },
          data: topCategoriesForChart.map((c) => c[catChartMetric]),
        },
      ],
    };
  }, [topCategoriesForChart, catChartMetric, chartColors, tooltipStyle]);

  // Account ranking & matrix options
  const topAccountsForChart = useMemo(() => {
    return [...accountMetrics]
      .sort((a, b) => b[accountChartMetric] - a[accountChartMetric] || b.konsul - a.konsul)
      .slice(0, 12)
      .reverse();
  }, [accountMetrics, accountChartMetric]);

  const accountRankingOption = useMemo<EChartsCoreOption>(() => {
    const colorMap: Record<AccountMetricKey, string> = {
      konsul: chartColors.konsul,
      survey: chartColors.survey,
      deal: chartColors.deal,
      omzetNet: chartColors.omzetBar,
    };

    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          const idx = (list[0] as { dataIndex?: number })?.dataIndex ?? 0;
          const acc = topAccountsForChart[idx];
          if (!acc) return '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${acc.akun}</div>`,
            `<div>Leads (Konsul): <b>${formatInteger(acc.konsul)}</b> · Survey: <b>${formatInteger(acc.survey)}</b> · Deal: <b>${formatInteger(acc.deal)}</b></div>`,
            `<div>Deal / Konsul: <b>${formatRatioWithDenominator(acc.deal, acc.konsul, 2)}</b></div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(acc.omzetNet)}</b></div>`,
            `<div>Wilayah Dominan: <b>${acc.dominantRegion}</b> · Kebutuhan: <b>${acc.topCategory}</b></div>`,
          ].join('');
        },
      },
      grid: { left: 164, right: 26, top: 12, bottom: 26 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: {
          color: chartColors.textSecondary,
          fontSize: 11,
          formatter: (v: number) =>
            accountChartMetric === 'omzetNet' ? formatCurrencyCompact(v) : formatInteger(v),
        },
      },
      yAxis: {
        type: 'category',
        data: topAccountsForChart.map((a) => a.akun),
        axisLine: { lineStyle: { color: chartColors.axisLine } },
        axisLabel: {
          color: chartColors.textPrimary,
          fontSize: 11,
          width: 152,
          overflow: 'truncate',
        },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: { color: colorMap[accountChartMetric], borderRadius: [0, 4, 4, 0] },
          data: topAccountsForChart.map((a) => a[accountChartMetric]),
        },
      ],
    };
  }, [topAccountsForChart, accountChartMetric, chartColors, tooltipStyle]);

  const accountMatrixOption = useMemo<EChartsCoreOption>(() => {
    const top12Accounts = accountMetrics.slice(0, 12);
    const reversedAccounts = [...top12Accounts].reverse();
    const xCols = regionMetrics;
    const maxVal = Math.max(
      1,
      ...reversedAccounts.flatMap((acc) =>
        xCols.map((reg) => {
          const cell = acc.byRegion[reg.id];
          if (!cell) return 0;
          return accountChartMetric === 'omzetNet' ? cell.omzetNet : cell[accountChartMetric];
        }),
      ),
    );

    const data: Array<[number, number, number, string]> = [];
    reversedAccounts.forEach((acc, yIdx) => {
      xCols.forEach((reg, xIdx) => {
        const cell = acc.byRegion[reg.id];
        const rawVal = cell
          ? accountChartMetric === 'omzetNet'
            ? cell.omzetNet
            : cell[accountChartMetric]
          : 0;
        const pct = rawVal > 0 ? Math.max(12, Math.round((rawVal / maxVal) * 100)) : 0;
        const display =
          rawVal === 0
            ? '0'
            : accountChartMetric === 'omzetNet'
              ? formatCurrencyCompact(rawVal)
              : formatInteger(rawVal);
        data.push([xIdx, yIdx, pct, display]);
      });
    });

    return {
      tooltip: {
        ...tooltipStyle,
        position: 'top',
        formatter: (p: unknown) => {
          const item = p as { data?: [number, number, number, string] };
          const d = item.data;
          if (!d) return '';
          const reg = xCols[d[0]];
          const acc = reversedAccounts[d[1]];
          if (!reg || !acc) return '';
          const cell = acc.byRegion[reg.id] ?? { konsul: 0, survey: 0, deal: 0, omzetNet: 0 };
          return [
            `<div style="font-weight:600;margin-bottom:4px">${acc.akun} · ${reg.label}</div>`,
            `<div>Leads (Konsul): <b>${formatInteger(cell.konsul)}</b> · Survey: <b>${formatInteger(cell.survey)}</b> · Deal: <b>${formatInteger(cell.deal)}</b></div>`,
            `<div>Omzet Net: <b>${formatCurrencyFull(cell.omzetNet)}</b></div>`,
          ].join('');
        },
      },
      grid: { left: 164, right: 20, top: 14, bottom: 48 },
      xAxis: {
        type: 'category',
        data: xCols.map((r) => r.label),
        axisLabel: {
          color: chartColors.textPrimary,
          fontSize: 11,
          interval: 0,
          rotate: xCols.length > 5 ? 16 : 0,
        },
      },
      yAxis: {
        type: 'category',
        data: reversedAccounts.map((a) => a.akun),
        axisLabel: {
          color: chartColors.textPrimary,
          fontSize: 11,
          width: 152,
          overflow: 'truncate',
        },
      },
      visualMap: {
        show: false,
        min: 0,
        max: 100,
        inRange: { color: chartColors.heatmapRange },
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
  }, [accountMetrics, regionMetrics, accountChartMetric, chartColors, tooltipStyle]);

  const sortedAccounts = useMemo<TargetAccountSummary[]>(() => {
    const copy = [...accountMetrics];
    copy.sort((a, b) => {
      const va = a[accSortField] ?? -1;
      const vb = b[accSortField] ?? -1;
      return accSortDesc ? vb - va : va - vb;
    });
    return copy;
  }, [accountMetrics, accSortField, accSortDesc]);

  const toggleAccountSort = (field: AccountSortField) => {
    if (accSortField === field) {
      setAccSortDesc((d) => !d);
    } else {
      setAccSortField(field);
      setAccSortDesc(true);
    }
  };

  const visibleRows = useMemo(() => {
    return showAllRows ? rows : rows.slice(0, 60);
  }, [rows, showAllRows]);

  return (
    <div className="space-y-6">
      {/* Global Region Conflict Banner */}
      {externalRegionConflict && (
        <ContextNotice tone="warning">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Filter wilayah global sedang mengunci <b>{externalRegionConflict}</b> (di luar
              cakupan Sukabumi, Purwakarta, Subang, Indramayu, dan Cirebon). Reset filter wilayah
              global untuk melihat data 5 area target.
            </span>
            <button
              type="button"
              onClick={() =>
                dispatch({
                  type: 'SET_REGION_PATH',
                  provinsi: null,
                  kotaKab: null,
                  kecamatan: null,
                })
              }
              className="pressable inline-flex items-center gap-1.5 rounded-[7px] border border-warning/40 bg-surface px-2.5 py-1 text-[12px] font-semibold text-warning-text hover:bg-surface-hover"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filter Wilayah Global</span>
            </button>
          </div>
        </ContextNotice>
      )}

      {/* Local Scoped Multi-Filter Panel */}
      <section
        aria-label="Filter Fokus 5 Area Jabar"
        className="space-y-3 rounded-[12px] border border-border-hairline bg-surface p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
              <Compass className="h-4 w-4 text-konsul" aria-hidden="true" />
              <span>Cakupan Area Target:</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {TARGET_AREA_DEFINITIONS.map((area) => {
                const active = localFilter.selectedAreas.includes(area.id);
                return (
                  <button
                    key={area.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleArea(area.id)}
                    className={cn(
                      'pressable rounded-[7px] border px-2.5 py-1 text-[12px] font-medium transition-colors',
                      active
                        ? 'border-konsul/45 bg-konsul-soft font-semibold text-konsul-text'
                        : 'border-border-hairline bg-surface-muted text-ink-secondary hover:border-border-strong hover:text-ink',
                    )}
                  >
                    {area.label}
                  </button>
                );
              })}
            </div>
          </div>

          <SegmentedTabs
            value={localFilter.areaGrouping}
            onValueChange={(val) =>
              setLocalFilter((prev) => ({ ...prev, areaGrouping: val as AreaGroupingMode }))
            }
          >
            <SegmentedTabsList>
              <SegmentedTabsTrigger value="5_areas">5 Area (Gabungan)</SegmentedTabsTrigger>
              <SegmentedTabsTrigger value="7_kota">7 Kota/Kab (Terpisah)</SegmentedTabsTrigger>
            </SegmentedTabsList>
          </SegmentedTabs>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <Filter className="h-3 w-3" aria-hidden="true" />
            <span>Filter Halaman:</span>
          </span>

          <MultiFilterPopover
            label="Kota/Kab"
            options={catalog.kotaKabs}
            selected={localFilter.selectedKotaKabs}
            onChange={(selectedKotaKabs) =>
              setLocalFilter((prev) => ({ ...prev, selectedKotaKabs }))
            }
            placeholder="Cari kota/kab..."
            widthClass="w-64"
          />

          <MultiFilterPopover
            label="Akun"
            options={catalog.accounts}
            selected={localFilter.selectedAccounts}
            onChange={(selectedAccounts) =>
              setLocalFilter((prev) => ({ ...prev, selectedAccounts }))
            }
            placeholder="Cari akun di 5 area..."
          />

          <MultiFilterPopover
            label="Kebutuhan"
            options={catalog.categories}
            selected={localFilter.selectedCategories}
            onChange={(selectedCategories) =>
              setLocalFilter((prev) => ({ ...prev, selectedCategories }))
            }
            placeholder="Cari kategori kebutuhan..."
          />

          <MultiFilterPopover
            label="Bulan"
            options={catalog.periods}
            selected={localFilter.selectedPeriods}
            onChange={(selectedPeriods) =>
              setLocalFilter((prev) => ({ ...prev, selectedPeriods }))
            }
            formatOption={(p) => PERIOD_LABELS[p] ?? p}
            placeholder="Cari bulan..."
            widthClass="w-60"
          />

          <CleanSelect
            value={localFilter.funnelStage}
            onValueChange={(val) =>
              setLocalFilter((prev) => ({ ...prev, funnelStage: val as FunnelStageFilter }))
            }
            options={LOCAL_FUNNEL_OPTIONS}
            ariaLabel="Filter tahapan funnel 5 area"
            menuTitle="Tahapan Funnel"
            className="min-w-[136px]"
          />

          <div className="flex min-w-[200px] flex-1 items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface-muted px-2.5 py-1.5 focus-within:border-konsul/60 focus-within:bg-surface sm:max-w-[270px]">
            <Search className="h-3.5 w-3.5 shrink-0 text-ink-secondary" aria-hidden="true" />
            <input
              type="search"
              value={localFilter.searchQuery}
              onChange={(e) =>
                setLocalFilter((prev) => ({ ...prev, searchQuery: e.target.value }))
              }
              placeholder="Cari kecamatan, akun, item..."
              aria-label="Cari di Fokus 5 Area Jabar"
              className="w-full bg-transparent text-[12px] text-ink placeholder:text-ink-tertiary focus:outline-none"
            />
            {localFilter.searchQuery && (
              <button
                type="button"
                onClick={() => setLocalFilter((prev) => ({ ...prev, searchQuery: '' }))}
                aria-label="Bersihkan kata kunci"
                className="rounded p-0.5 text-ink-tertiary hover:text-ink"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {localFilterActive && (
            <button
              type="button"
              onClick={handleResetLocal}
              className="pressable inline-flex h-8 items-center gap-1 rounded-[8px] border border-negative/30 bg-negative-soft px-2.5 text-[12px] font-medium text-negative-text hover:bg-negative/20"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filter Lokal</span>
            </button>
          )}
        </div>
      </section>

      {/* Editorial KPI Hairline Strip (5 Columns) */}
      <section
        aria-label="Ringkasan Kinerja 5 Area Jabar"
        className="grid grid-cols-1 divide-y divide-border-hairline rounded-[12px] border border-border-hairline bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x"
      >
        <div className="border-border-hairline p-4 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-konsul" aria-hidden="true" />
            <span>Total Leads (Konsul)</span>
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-ink">
            <AnimatedNumber value={summary.konsul} formatter={formatInteger} />
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            <span className="font-medium text-ink">{formatInteger(summary.uniqueKonsul)}</span>{' '}
            konsumen unik
            {summary.carryOverRowsCount > 0 && (
              <span> · +{formatInteger(summary.carryOverRowsCount)} carry-over 2025</span>
            )}
          </div>
        </div>

        <div className="border-border-hairline p-4 sm:border-b lg:border-b-0">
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
            dari konsul
          </div>
        </div>

        <div className="border-border-hairline p-4 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0">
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
            D/K · {formatPercent(summary.dealPerSurvey, 1)} D/S
          </div>
        </div>

        <div className="border-border-hairline p-4 sm:border-r lg:border-r-0">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-ink" aria-hidden="true" />
            <span>Total Omzet Net</span>
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold tracking-[-0.025em] text-ink tnum">
            {formatCurrencyCompact(summary.omzetNet)}
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            Avg deal:{' '}
            <span className="font-medium text-ink">
              {summary.ticketSize ? formatCurrencyCompact(summary.ticketSize) : '—'}
            </span>{' '}
            ({formatInteger(summary.dealBerNominal)}/{formatInteger(summary.deal)} nominal)
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            Akun &amp; Kebutuhan
          </div>
          <div className="font-display mt-1.5 text-[22px] font-semibold tracking-[-0.02em] text-ink tnum">
            {formatInteger(summary.activeAccountsCount)}{' '}
            <span className="text-[14px] font-medium text-ink-secondary">Akun</span> ·{' '}
            {formatInteger(summary.activeCategoriesCount)}{' '}
            <span className="text-[14px] font-medium text-ink-secondary">Kategori</span>
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            Kelengkapan kec.:{' '}
            <span className="font-medium text-ink">
              {formatPercent(summary.kecamatanCompleteness, 1)}
            </span>
          </div>
        </div>
      </section>

      {/* Dynamic Insights & Analysis Panel */}
      <section className="space-y-3" aria-label="Analisis dan Insight Otomatis">
        <SectionHeader
          title="Analisis & Insight Terfilter"
          subtitle="Temuan otomatis dari perbandingan volume leads, konversi funnel, akun dominan, dan bauran kebutuhan pada 5 area."
        />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {insights.map((ins) => {
            const Icon =
              ins.tone === 'positive'
                ? CheckCircle2
                : ins.tone === 'warning'
                  ? AlertTriangle
                  : Info;
            const badgeStyle =
              ins.tone === 'positive'
                ? 'border-deal/25 bg-deal-soft text-deal-text'
                : ins.tone === 'warning'
                  ? 'border-warning/30 bg-warning-soft text-warning-text'
                  : 'border-konsul/25 bg-konsul-soft text-konsul-text';

            return (
              <article
                key={ins.id}
                className="flex flex-col justify-between rounded-[12px] border border-border-hairline bg-surface p-4"
              >
                <div>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-[5px] border px-2 py-0.5 text-[11px] font-semibold',
                      badgeStyle,
                    )}
                  >
                    <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{ins.badge}</span>
                  </span>
                  <h3 className="font-display mt-2 text-[13.5px] font-semibold leading-snug text-ink">
                    {ins.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-secondary tnum">
                    {ins.detail}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Regional Breakdown: Chart + Comparative Table */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EChartBox
            title={
              localFilter.areaGrouping === '5_areas'
                ? 'Perbandingan Leads, Survey & Deal (5 Area)'
                : 'Perbandingan Leads, Survey & Deal (7 Kota/Kab)'
            }
            subtitle="Klik batang wilayah untuk memfilter cepat ke area tersebut."
            height={330}
            option={regionChartOption}
            isEmpty={regionMetrics.every((r) => r.matchedRows === 0)}
            headerRight={
              <SegmentedTabs
                value={regionChartMode}
                onValueChange={(v) => setRegionChartMode(v as RegionChartMode)}
              >
                <SegmentedTabsList>
                  <SegmentedTabsTrigger value="funnel">Leads · Survey · Deal</SegmentedTabsTrigger>
                  <SegmentedTabsTrigger value="omzet">Omzet &amp; % Deal</SegmentedTabsTrigger>
                </SegmentedTabsList>
              </SegmentedTabs>
            }
            tableFallback={{
              columns: ['Wilayah', 'Leads', 'Unik', 'Survey', 'Deal', '% D/K', 'Omzet Net'],
              rows: regionMetrics.map((r) => [
                r.label,
                formatInteger(r.konsul),
                formatInteger(r.uniqueKonsul),
                formatInteger(r.survey),
                formatInteger(r.deal),
                formatPercent(r.dealPerKonsul, 2),
                formatCurrencyFull(r.omzetNet),
              ]),
            }}
            onChartClick={(p) => {
              if (typeof p.dataIndex === 'number') {
                const target = regionMetrics[p.dataIndex];
                if (!target) return;
                if (localFilter.areaGrouping === '5_areas') {
                  handleToggleArea(target.areaId);
                } else {
                  setLocalFilter((prev) => ({
                    ...prev,
                    selectedKotaKabs: toggleItem(prev.selectedKotaKabs, target.id),
                  }));
                }
              }
            }}
          />
        </div>

        <section className="flex flex-col rounded-[12px] border border-border-hairline bg-surface p-4 sm:p-5 lg:col-span-5">
          <div className="mb-3">
            <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
              Ringkasan Funnel per {localFilter.areaGrouping === '5_areas' ? 'Area' : 'Kota/Kab'}
            </h3>
            <p className="mt-0.5 text-[12px] text-ink-secondary">
              Klik baris untuk filter wilayah. Baris carry-over 2025 ditandai di kolom leads.
            </p>
          </div>

          <div className="overflow-x-auto rounded-[8px] border border-border-hairline">
            <table className="w-full min-w-[480px] border-collapse text-left text-[12px]">
              <thead className="bg-surface-muted text-[10.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                <tr className="border-b border-border-hairline">
                  <th className="px-3 py-2">Wilayah</th>
                  <th className="px-2 py-2 text-right">Leads</th>
                  <th className="px-2 py-2 text-right">Survey</th>
                  <th className="px-2 py-2 text-right">Deal</th>
                  <th className="px-2 py-2 text-right">D/K</th>
                  <th className="px-3 py-2 text-right">Omzet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle tnum">
                {regionMetrics.map((r) => {
                  const isSelected =
                    localFilter.areaGrouping === '5_areas'
                      ? localFilter.selectedAreas.includes(r.areaId)
                      : localFilter.selectedKotaKabs.includes(r.id);

                  return (
                    <tr
                      key={r.id}
                      onClick={() => {
                        if (localFilter.areaGrouping === '5_areas') {
                          handleToggleArea(r.areaId);
                        } else {
                          setLocalFilter((prev) => ({
                            ...prev,
                            selectedKotaKabs: toggleItem(prev.selectedKotaKabs, r.id),
                          }));
                        }
                      }}
                      className={cn(
                        'cursor-pointer transition-colors hover:bg-surface-muted',
                        isSelected && 'bg-konsul-soft/70',
                      )}
                    >
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5 font-medium text-ink">
                          <span>{r.label}</span>
                          {r.konsul > 0 && r.konsul < 10 && (
                            <SampleBadge status={r.sampleStatus} konsul={r.konsul} />
                          )}
                        </div>
                        <div className="text-[11px] text-ink-secondary">
                          Top: {r.topAkun} · {r.topKategori}
                        </div>
                      </td>
                      <td className="px-2 py-2 text-right font-semibold text-konsul-text">
                        {formatInteger(r.konsul)}
                        {r.carryOverRows > 0 && (
                          <div className="text-[10px] font-normal text-ink-tertiary">
                            +{r.carryOverRows} 2025
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-2 text-right text-survey-text">
                        {formatInteger(r.survey)}
                      </td>
                      <td className="px-2 py-2 text-right font-semibold text-deal-text">
                        {formatInteger(r.deal)}
                      </td>
                      <td className="px-2 py-2 text-right text-ink">
                        {formatPercent(r.dealPerKonsul, 1)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-ink">
                        {formatCurrencyCompact(r.omzetNet)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-border-hairline bg-surface-muted text-[12px] font-semibold text-ink tnum">
                <tr>
                  <td className="px-3 py-2">Total Cakupan</td>
                  <td className="px-2 py-2 text-right text-konsul-text">
                    {formatInteger(summary.konsul)}
                  </td>
                  <td className="px-2 py-2 text-right text-survey-text">
                    {formatInteger(summary.survey)}
                  </td>
                  <td className="px-2 py-2 text-right text-deal-text">
                    {formatInteger(summary.deal)}
                  </td>
                  <td className="px-2 py-2 text-right">
                    {formatPercent(summary.dealPerKonsul, 1)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatCurrencyCompact(summary.omzetNet)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>

      {/* Needs / Categories & Item Details */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <EChartBox
            title="Jenis Kebutuhan & Item Permintaan"
            subtitle="Klik batang kategori untuk memfilter seluruh analisis ke kebutuhan tersebut."
            height={360}
            option={categoryChartOption}
            isEmpty={topCategoriesForChart.length === 0}
            headerRight={
              <CleanSelect
                value={catChartMetric}
                onValueChange={(v) => setCatChartMetric(v as CategoryChartMetric)}
                ariaLabel="Pilih metrik jenis kebutuhan"
                options={[
                  { value: 'konsul', label: 'Urut: Leads' },
                  { value: 'deal', label: 'Urut: Deal' },
                  { value: 'omzetNet', label: 'Urut: Omzet Net' },
                ]}
              />
            }
            tableFallback={{
              columns: ['Kategori', 'Leads', 'Survey', 'Deal', 'Omzet Net'],
              rows: categoryMetrics.map((c) => [
                c.kategori,
                formatInteger(c.konsul),
                formatInteger(c.survey),
                formatInteger(c.deal),
                formatCurrencyFull(c.omzetNet),
              ]),
            }}
            onChartClick={(p) => {
              if (typeof p.dataIndex === 'number') {
                const target = topCategoriesForChart[p.dataIndex];
                if (target) handleToggleCategory(target.kategori);
              }
            }}
          />
        </div>

        <section className="flex flex-col rounded-[12px] border border-border-hairline bg-surface p-4 sm:p-5 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
                Rincian Kategori Asli &amp; Item Spesifik
              </h3>
              <p className="mt-0.5 text-[12px] text-ink-secondary">
                Menampilkan variasi label kebutuhan dari sheet sumber serta item paket Fullhome.
              </p>
            </div>
            <SegmentedTabs
              value={needsTab}
              onValueChange={(v) => setNeedsTab(v as 'categories' | 'items')}
            >
              <SegmentedTabsList>
                <SegmentedTabsTrigger value="categories">
                  Kategori ({categoryMetrics.length})
                </SegmentedTabsTrigger>
                <SegmentedTabsTrigger value="items">
                  Item Fullhome ({itemNotes.length})
                </SegmentedTabsTrigger>
              </SegmentedTabsList>
            </SegmentedTabs>
          </div>

          {needsTab === 'categories' ? (
            <div className="max-h-[310px] space-y-2 overflow-y-auto pr-1">
              {categoryMetrics.length === 0 ? (
                <div className="rounded-[8px] border border-dashed border-border-hairline bg-surface-muted p-6 text-center text-[12.5px] text-ink-secondary">
                  Tidak ada kategori pada filter aktif.
                </div>
              ) : (
                categoryMetrics.map((c) => {
                  const selected = localFilter.selectedCategories.includes(c.kategori);
                  return (
                    <div
                      key={c.kategori}
                      onClick={() => handleToggleCategory(c.kategori)}
                      className={cn(
                        'cursor-pointer rounded-[9px] border p-3 transition-colors',
                        selected
                          ? 'border-konsul/45 bg-konsul-soft/60'
                          : 'border-border-subtle bg-surface-muted/60 hover:border-border-hairline hover:bg-surface-muted',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-medium text-ink">{c.kategori}</div>
                        <div className="text-[12px] text-ink-secondary tnum">
                          <b className="text-konsul-text">{formatInteger(c.konsul)}</b> leads ·{' '}
                          <b className="text-survey-text">{formatInteger(c.survey)}</b> survey ·{' '}
                          <b className="text-deal-text">{formatInteger(c.deal)}</b> deal ·{' '}
                          <span className="font-semibold text-ink">
                            {formatCurrencyCompact(c.omzetNet)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-ink-secondary">
                        <span>Area utama: {c.topRegion}</span>
                        <span>·</span>
                        <span>Akun teratas: {c.topAkun}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {c.rawVariants.map((v) => (
                          <span
                            key={v.label}
                            className="rounded-[5px] border border-border-hairline bg-surface px-1.5 py-0.5 text-[10.5px] text-ink-secondary tnum"
                          >
                            {v.label} ({formatInteger(v.matchedRows)}
                            {v.deal > 0 ? `, ${v.deal} deal` : ''})
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="max-h-[310px] space-y-2 overflow-y-auto pr-1">
              {itemNotes.length === 0 ? (
                <div className="rounded-[8px] border border-dashed border-border-hairline bg-surface-muted p-6 text-center text-[12.5px] text-ink-secondary">
                  Tidak ada rincian item Fullhome/multi-ruang pada filter aktif.
                </div>
              ) : (
                itemNotes.map((note, idx) => (
                  <div
                    key={`${note.fileSumber}-${note.baris ?? idx}-${idx}`}
                    className="rounded-[9px] border border-border-subtle bg-surface-muted/60 p-3 text-[12px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">
                        {note.kotaKab} · {note.akun}
                      </span>
                      <span
                        className={cn(
                          'rounded-[5px] px-1.5 py-0.5 text-[10.5px] font-semibold',
                          note.statusFunnel === 'DEAL'
                            ? 'bg-deal-soft text-deal-text'
                            : note.statusFunnel === 'SURVEY'
                              ? 'bg-survey-soft text-survey-text'
                              : 'bg-konsul-soft text-konsul-text',
                        )}
                      >
                        {note.statusFunnel}
                      </span>
                    </div>
                    <div className="mt-1 text-ink">
                      Item: <b>{note.keteranganItem ?? note.kategoriAsli}</b>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-secondary tnum">
                      <span>
                        {note.jenisKandidat} · Kec. {note.kecamatan}
                      </span>
                      {note.hargaJualNet !== null && (
                        <span className="font-semibold text-deal-text">
                          {formatCurrencyFull(note.hargaJualNet)}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      </div>

      {/* Account Analysis: Chart / Matrix + Sortable Account Table */}
      <section className="space-y-4">
        <EChartBox
          title={
            accountViewMode === 'ranking'
              ? 'Performa Akun di 5 Area Target (12 Teratas)'
              : 'Matriks Persebaran Akun × Wilayah (12 Teratas)'
          }
          subtitle="Klik bar akun untuk memfilter data ke akun tersebut, atau beralih ke Matriks untuk melihat dominasi tiap akun per wilayah."
          height={370}
          option={accountViewMode === 'ranking' ? accountRankingOption : accountMatrixOption}
          isEmpty={accountMetrics.length === 0}
          headerRight={
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedTabs
                value={accountViewMode}
                onValueChange={(v) => setAccountViewMode(v as AccountViewMode)}
              >
                <SegmentedTabsList>
                  <SegmentedTabsTrigger value="ranking">Peringkat Akun</SegmentedTabsTrigger>
                  <SegmentedTabsTrigger value="matrix">Matriks × Wilayah</SegmentedTabsTrigger>
                </SegmentedTabsList>
              </SegmentedTabs>
              <CleanSelect
                value={accountChartMetric}
                onValueChange={(v) => setAccountChartMetric(v as AccountMetricKey)}
                ariaLabel="Pilih metrik akun"
                options={[
                  { value: 'konsul', label: 'Metrik: Leads' },
                  { value: 'survey', label: 'Metrik: Survey' },
                  { value: 'deal', label: 'Metrik: Deal' },
                  { value: 'omzetNet', label: 'Metrik: Omzet' },
                ]}
              />
            </div>
          }
          tableFallback={{
            columns: ['Akun', 'Wilayah Dominan', 'Kebutuhan Utama', 'Leads', 'Survey', 'Deal', 'Omzet Net'],
            rows: accountMetrics.map((a) => [
              a.akun,
              a.dominantRegion,
              a.topCategory,
              formatInteger(a.konsul),
              formatInteger(a.survey),
              formatInteger(a.deal),
              formatCurrencyFull(a.omzetNet),
            ]),
          }}
          onChartClick={(p) => {
            if (accountViewMode === 'ranking' && typeof p.dataIndex === 'number') {
              const target = topAccountsForChart[p.dataIndex];
              if (target) handleToggleAccount(target.akun);
            }
          }}
        />

        <div className="space-y-3">
          <SectionHeader
            title={`Rincian Performa per Akun (${formatInteger(sortedAccounts.length)} akun aktif)`}
            subtitle="Klik header kolom untuk mengurutkan. Klik nama akun untuk memfilter halaman ke akun tersebut."
          />
          <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
            <table className="w-full min-w-[920px] border-collapse text-left text-[12px]">
              <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                <tr className="border-b border-border-hairline">
                  <th className="px-4 py-2.5">Akun &amp; Grup</th>
                  <th className="px-3 py-2.5">Area Dominan</th>
                  <th className="px-3 py-2.5">Kebutuhan Teratas</th>
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleAccountSort('konsul')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <span>Leads</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleAccountSort('survey')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <span>Survey</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleAccountSort('deal')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <span>Deal</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleAccountSort('dealPerKonsul')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <span>% D/K</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleAccountSort('omzetNet')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <span>Omzet Net</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleAccountSort('ticketSize')}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <span>Avg Deal</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle tnum">
                {sortedAccounts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-ink-secondary">
                      Tidak ada akun yang memenuhi filter aktif.
                    </td>
                  </tr>
                ) : (
                  sortedAccounts.map((acc) => {
                    const selected = localFilter.selectedAccounts.includes(acc.akun);
                    return (
                      <tr
                        key={acc.akun}
                        onClick={() => handleToggleAccount(acc.akun)}
                        className={cn(
                          'cursor-pointer transition-colors hover:bg-surface-muted',
                          selected && 'bg-konsul-soft/70',
                        )}
                      >
                        <td className="px-4 py-2">
                          <div className="font-semibold text-ink">{acc.akun}</div>
                          <div className="max-w-[240px] truncate text-[11px] text-ink-secondary">
                            {acc.grupAsalGabungan}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-ink">
                          {acc.dominantRegion}{' '}
                          <span className="text-[11px] text-ink-tertiary">
                            ({acc.regionsCount} wilayah)
                          </span>
                        </td>
                        <td className="px-3 py-2 text-ink-secondary">{acc.topCategory}</td>
                        <td className="px-3 py-2 text-right font-semibold text-konsul-text">
                          {formatInteger(acc.konsul)}
                        </td>
                        <td className="px-3 py-2 text-right text-survey-text">
                          {formatInteger(acc.survey)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-deal-text">
                          {formatInteger(acc.deal)}
                        </td>
                        <td className="px-3 py-2 text-right text-ink">
                          {formatPercent(acc.dealPerKonsul, 2)}
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-ink">
                          {formatCurrencyCompact(acc.omzetNet)}
                        </td>
                        <td className="px-4 py-2 text-right text-ink-secondary">
                          {acc.ticketSize ? formatCurrencyCompact(acc.ticketSize) : '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Filtered Leads & Item Detail Table */}
      <section className="space-y-3">
        <SectionHeader
          title={`Daftar Leads & Kebutuhan Terfilter (${formatInteger(rows.length)} baris)`}
          subtitle="Klik baris untuk melihat rincian sumber & catatan item lengkap (tanpa data WhatsApp)."
          rightSlot={
            rows.length > 60 ? (
              <button
                type="button"
                onClick={() => setShowAllRows((prev) => !prev)}
                className="pressable rounded-[8px] border border-border-hairline bg-surface px-3 py-1.5 text-[12px] font-medium text-ink hover:border-border-strong"
              >
                {showAllRows
                  ? 'Tampilkan 60 teratas'
                  : `Tampilkan semua (${formatInteger(rows.length)})`}
              </button>
            ) : undefined
          }
        />

        <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
          <table className="w-full min-w-[960px] border-collapse text-left text-[12px]">
            <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr className="border-b border-border-hairline">
                <th className="px-4 py-2.5">Periode (K / S / D)</th>
                <th className="px-3 py-2.5">Kota/Kab &amp; Kecamatan</th>
                <th className="px-3 py-2.5">Akun</th>
                <th className="px-3 py-2.5">Kategori &amp; Item Asli</th>
                <th className="px-3 py-2.5">Tahapan</th>
                <th className="px-4 py-2.5 text-right">Harga Jual Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle tnum">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-secondary">
                    Tidak ada baris lead yang memenuhi filter saat ini.
                  </td>
                </tr>
              ) : (
                visibleRows.map((item) => {
                  const { row } = item;
                  const stageLabel = item.contribDeal
                    ? 'DEAL'
                    : item.contribSurvey
                      ? 'SURVEY'
                      : 'KONSUL';
                  const stageStyle = item.contribDeal
                    ? 'bg-deal-soft text-deal-text'
                    : item.contribSurvey
                      ? 'bg-survey-soft text-survey-text'
                      : 'bg-konsul-soft text-konsul-text';

                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedLead(item)}
                      className="cursor-pointer transition-colors hover:bg-surface-muted"
                    >
                      <td className="px-4 py-2 text-ink-secondary">
                        <div>
                          {row.periodeKonsul ?? '-'} / {row.periodeSurvey ?? '-'} /{' '}
                          {row.periodeDeal ?? '-'}
                        </div>
                        {!item.contribKonsul && (
                          <span className="text-[10.5px] font-medium text-warning-text">
                            Carry-over konsul 2025
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-ink">{row.kotaKab}</div>
                        <div className="text-[11px] text-ink-secondary">{row.kecamatan}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-ink">{row.akun}</div>
                        <div className="text-[11px] text-ink-tertiary">{row.grupAsal}</div>
                      </td>
                      <td className="max-w-[280px] px-3 py-2">
                        <div className="font-medium text-ink">{row.kategoriTernormalisasi}</div>
                        <div className="text-[11px] text-ink-secondary">
                          Asli: {row.kategoriAsli}
                          {item.keteranganItem ? ` · Item: ${item.keteranganItem}` : ''}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={cn(
                            'inline-flex rounded-[5px] px-1.5 py-0.5 text-[11px] font-semibold',
                            stageStyle,
                          )}
                        >
                          {stageLabel}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right font-semibold text-ink">
                        {row.hargaJualNet !== null ? formatCurrencyFull(row.hargaJualNet) : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detail Modal */}
      <ModalDialog
        open={Boolean(selectedLead)}
        onOpenChange={(open) => {
          if (!open) setSelectedLead(null);
        }}
        title={
          selectedLead
            ? `Rincian Lead: ${selectedLead.row.kotaKab} · ${selectedLead.row.akun}`
            : 'Rincian Lead'
        }
        description={
          selectedLead
            ? `ID Dedup: ${selectedLead.row.kunciDedup} · Sumber: ${selectedLead.row.fileSumber}`
            : undefined
        }
      >
        {selectedLead && (
          <div className="space-y-3 text-[12.5px]">
            <div className="grid grid-cols-1 gap-3 rounded-[10px] border border-border-hairline bg-surface-muted p-3.5 sm:grid-cols-2">
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">
                  Wilayah
                </div>
                <div className="mt-0.5 font-medium text-ink">
                  {selectedLead.row.provinsi} · {selectedLead.row.kotaKab}
                </div>
                <div className="text-ink-secondary">Kec. {selectedLead.row.kecamatan}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">
                  Akun &amp; Grup
                </div>
                <div className="mt-0.5 font-medium text-ink">{selectedLead.row.akun}</div>
                <div className="text-ink-secondary">
                  Asli: {selectedLead.row.akunAsli} · Grup: {selectedLead.row.grupAsal}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">
                  Kebutuhan &amp; Item
                </div>
                <div className="mt-0.5 font-medium text-ink">
                  {selectedLead.row.kategoriTernormalisasi} (asli: {selectedLead.row.kategoriAsli})
                </div>
                {selectedLead.keteranganItem && (
                  <div className="text-konsul-text">Item: {selectedLead.keteranganItem}</div>
                )}
                {selectedLead.jenisKandidat && (
                  <div className="text-ink-secondary">{selectedLead.jenisKandidat}</div>
                )}
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-ink-secondary">
                  Tahapan &amp; Nilai Transaksi
                </div>
                <div className="mt-0.5 text-ink tnum">
                  Konsul: {selectedLead.row.tglKonsul ?? '-'} ({selectedLead.row.periodeKonsul ?? '-'})
                </div>
                <div className="text-ink tnum">
                  Survey: {selectedLead.row.tglSurvey ?? '-'} ({selectedLead.row.periodeSurvey ?? '-'})
                </div>
                <div className="text-ink tnum">
                  Deal: {selectedLead.row.tglKontrak ?? '-'} ({selectedLead.row.periodeDeal ?? '-'})
                </div>
                <div className="mt-1 font-semibold text-deal-text tnum">
                  Harga Jual Net:{' '}
                  {selectedLead.row.hargaJualNet !== null
                    ? formatCurrencyFull(selectedLead.row.hargaJualNet)
                    : '—'}
                </div>
              </div>
            </div>

            <div className="rounded-[10px] border border-border-hairline bg-surface p-3 text-[12px] text-ink-secondary">
              <div>
                <b className="text-ink">Status Sumber:</b> {selectedLead.row.statusSumber}
              </div>
              <div className="mt-1">
                <b className="text-ink">Sheet &amp; Baris:</b> {selectedLead.row.sheet} (baris{' '}
                {selectedLead.row.baris ?? '-'}) · Label: {selectedLead.row.labelSumber}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
