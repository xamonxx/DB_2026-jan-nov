import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts/core';
import {
  BarChart,
  FunnelChart,
  HeatmapChart,
  LineChart,
  PieChart,
  ScatterChart,
  TreemapChart,
} from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';
import { Table2, BarChart2 } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/state/themeStore';

echarts.use([
  BarChart,
  LineChart,
  PieChart,
  ScatterChart,
  FunnelChart,
  TreemapChart,
  HeatmapChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  VisualMapComponent,
  MarkLineComponent,
  MarkPointComponent,
  CanvasRenderer,
]);

export function getChartTheme(isDark: boolean) {
  const colors = isDark
    ? {
        konsul: '#3B9EFF',
        konsulFill: '#0071E3',
        konsulMuted: 'rgba(59, 158, 255, 0.26)',
        survey: '#22C1C3',
        surveyFill: '#0D7A7D',
        deal: '#32D583',
        dealFill: '#177553',
        omzet: '#E4E4E9',
        omzetBar: '#E4E4E9',
        warning: '#F5A623',
        warningFill: '#B4690E',
        warningArea: 'rgba(245, 166, 35, 0.16)',
        negative: '#FF6B6B',
        scatterPositiveFill: 'rgba(50, 213, 131, 0.72)',
        scatterNegativeFill: 'rgba(255, 107, 107, 0.76)',
        incomplete: '#9A9AA1',
        neutralBar: '#63636E',
        cellBorder: '#18181B',
        selectedTileBg: '#2563EB',
        heatmapRange: ['#192231', '#183C6E', '#1858B8', '#0066CC'] as [string, string, string, string],
        heatmapLabel: '#F5F5F7',
        treemapPalette: [
          '#0071E3',
          '#177553',
          '#0D7A7D',
          '#2D5F9A',
          '#3B6D5A',
          '#52525B',
          '#B4690E',
          '#475569',
          '#5A6577',
        ],
        comparePalette: ['#3B9EFF', '#32D583', '#22C1C3', '#F5A623'],
        gridLine: 'rgba(255, 255, 255, 0.08)',
        axisLine: 'rgba(255, 255, 255, 0.16)',
        textPrimary: '#F5F5F7',
        textSecondary: '#A1A1AA',
        textTertiary: '#8E8E93',
      }
    : {
        konsul: '#0071E3',
        konsulFill: '#0071E3',
        konsulMuted: 'rgba(0, 113, 227, 0.22)',
        survey: '#0E8A8D',
        surveyFill: '#0E8A8D',
        deal: '#1A7F5A',
        dealFill: '#1A7F5A',
        omzet: '#1D1D1F',
        omzetBar: '#2C313A',
        warning: '#B4690E',
        warningFill: '#B4690E',
        warningArea: 'rgba(180, 105, 14, 0.12)',
        negative: '#C93B3B',
        scatterPositiveFill: 'rgba(26, 127, 90, 0.72)',
        scatterNegativeFill: 'rgba(201, 59, 59, 0.72)',
        incomplete: '#8E8E93',
        neutralBar: '#9CA3AF',
        cellBorder: '#FFFFFF',
        selectedTileBg: '#1D1D1F',
        heatmapRange: ['#F4F7FB', '#C8E1FB', '#5AA3F0', '#0071E3'] as [string, string, string, string],
        heatmapLabel: '#1D1D1F',
        treemapPalette: [
          '#0071E3',
          '#1A7F5A',
          '#0E8A8D',
          '#3B6EA5',
          '#4F7D6A',
          '#6B7280',
          '#B4690E',
          '#5A6C82',
          '#7D8A97',
        ],
        comparePalette: ['#0071E3', '#1A7F5A', '#0E8A8D', '#B4690E'],
        gridLine: 'rgba(0, 0, 0, 0.06)',
        axisLine: 'rgba(0, 0, 0, 0.12)',
        textPrimary: '#1D1D1F',
        textSecondary: '#6E6E73',
        textTertiary: '#86868B',
      };

  const tooltipStyle = {
    backgroundColor: isDark ? '#222227' : '#FFFFFF',
    borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.12)',
    borderWidth: 1,
    padding: [10, 12],
    textStyle: {
      color: colors.textPrimary,
      fontSize: 12,
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
    },
    extraCssText: isDark
      ? 'box-shadow: 0 12px 32px rgba(0, 0, 0, 0.58); border-radius: 10px;'
      : 'box-shadow: 0 10px 28px rgba(0, 0, 0, 0.12); border-radius: 10px;',
    confine: true,
  };

  return { isDark, colors, tooltipStyle };
}

export function useChartTheme() {
  const { isDark } = useTheme();
  return useMemo(() => getChartTheme(isDark), [isDark]);
}

export const CHART_COLORS = getChartTheme(false).colors;
export const BASE_TOOLTIP_STYLE = getChartTheme(false).tooltipStyle;

export interface AccessibleTableFallback {
  columns: string[];
  rows: Array<Array<string | number>>;
}

interface EChartBoxProps {
  title: string;
  subtitle?: string;
  option: EChartsCoreOption;
  height?: number;
  className?: string;
  headerRight?: React.ReactNode;
  tableFallback?: AccessibleTableFallback;
  onChartClick?: (params: {
    name?: string;
    seriesName?: string;
    dataIndex?: number;
    data?: unknown;
  }) => void;
  emptyMessage?: string;
  isEmpty?: boolean;
}

export function EChartBox({
  title,
  subtitle,
  option,
  height = 320,
  className,
  headerRight,
  tableFallback,
  onChartClick,
  emptyMessage = 'Tidak ada data yang memenuhi filter aktif.',
  isEmpty = false,
}: EChartBoxProps) {
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);
  const prefersReduced = useReducedMotion();
  const [showTable, setShowTable] = useState(false);
  const headingId = useId();

  useEffect(() => {
    if (showTable || isEmpty || !chartContainerRef.current) return;

    const el = chartContainerRef.current;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chartInstanceRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      chartInstanceRef.current = null;
    };
  }, [showTable, isEmpty]);

  useEffect(() => {
    const chart = chartInstanceRef.current;
    if (!chart || showTable || isEmpty) return;

    chart.setOption(
      {
        animation: !prefersReduced,
        animationDuration: 340,
        animationDurationUpdate: 220,
        animationEasing: 'cubicOut',
        textStyle: {
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
        },
        ...option,
      },
      { notMerge: true, lazyUpdate: true },
    );
  }, [option, prefersReduced, showTable, isEmpty]);

  useEffect(() => {
    const chart = chartInstanceRef.current;
    if (!chart || !onChartClick || showTable || isEmpty) return;

    const handler = (params: unknown) => {
      const p = params as {
        name?: string;
        seriesName?: string;
        dataIndex?: number;
        data?: unknown;
      };
      onChartClick(p);
    };

    chart.on('click', handler);
    return () => {
      chart.off('click', handler);
    };
  }, [onChartClick, showTable, isEmpty]);

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'flex flex-col rounded-[12px] border border-border-hairline bg-surface p-4 sm:p-5',
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id={headingId} className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-[12px] leading-snug text-ink-secondary">{subtitle}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {headerRight}
          {tableFallback && !isEmpty && (
            <button
              type="button"
              onClick={() => setShowTable((prev) => !prev)}
              aria-pressed={showTable}
              className="pressable inline-flex h-7 items-center gap-1 rounded-[7px] border border-border-hairline bg-surface-muted px-2 text-[11.5px] font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink"
              title={showTable ? 'Kembali ke tampilan grafik' : 'Lihat data dalam bentuk tabel'}
            >
              {showTable ? (
                <>
                  <BarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Grafik</span>
                </>
              ) : (
                <>
                  <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tabel</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {isEmpty ? (
        <div
          key="empty-state"
          style={{ height }}
          className="flex items-center justify-center rounded-[8px] border border-dashed border-border-hairline bg-surface-muted px-4 text-center text-[13px] text-ink-secondary"
        >
          {emptyMessage}
        </div>
      ) : showTable && tableFallback ? (
        <div
          key="table-fallback"
          style={{ maxHeight: height }}
          className="overflow-auto rounded-[8px] border border-border-hairline"
        >
          <table className="w-full border-collapse text-left text-[12px]">
            <thead className="sticky top-0 bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.03em] text-ink-secondary">
              <tr>
                {tableFallback.columns.map((col) => (
                  <th key={col} className="border-b border-border-hairline px-3 py-2">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle tnum">
              {tableFallback.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-surface-muted">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-1.5 text-ink">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          key="chart-canvas"
          ref={chartContainerRef}
          role="img"
          aria-label={`${title}${subtitle ? `. ${subtitle}` : ''}`}
          style={{ height }}
          className="w-full"
        />
      )}
    </section>
  );
}
