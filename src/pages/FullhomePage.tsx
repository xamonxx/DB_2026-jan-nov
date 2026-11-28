import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  formatInteger,
  formatPercent,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { MISSING_REGION_LABEL } from '@/data/schemas';
import { useDashboard } from '@/state/dashboardStore';
import {
  EChartBox,
  useChartTheme,
} from '@/components/charts/EChartBox';
import { AnimatedNumber, SectionHeader } from '@/components/ui/MetricDisplay';
import {
  CleanSelect,
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from '@/components/ui/RadixPrimitives';

export function FullhomePage() {
  const { analytics, dataset } = useDashboard();
  const { fullhome } = analytics;
  const { colors: chartColors, tooltipStyle } = useChartTheme();

  const [geoTab, setGeoTab] = useState<'provinsi' | 'kota' | 'kecamatan' | 'akun'>('kota');
  const [candidateSearch, setCandidateSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const fhSeg = fullhome.comparison.find((c) => c.segment === 'Kandidat Fullhome');
  const nonFhSeg = fullhome.comparison.find((c) => c.segment === 'Non-Fullhome');
  const ticketMultiplier =
    fhSeg?.ticketSize && nonFhSeg?.ticketSize && nonFhSeg.ticketSize > 0
      ? fhSeg.ticketSize / nonFhSeg.ticketSize
      : 0;

  const classOption = useMemo<EChartsCoreOption>(() => {
    const colors = [chartColors.konsul, chartColors.survey, chartColors.warning];
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'item',
        formatter: (p: unknown) => {
          const item = p as { name?: string; value?: number; percent?: number };
          return `<b>${item.name}</b><br/>Konsul: ${formatInteger(item.value ?? 0)} (${item.percent}%)`;
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['48%', '76%'],
          center: ['50%', '50%'],
          itemStyle: { borderColor: chartColors.cellBorder, borderWidth: 2, borderRadius: 4 },
          label: {
            color: chartColors.textPrimary,
            fontSize: 11.5,
            formatter: '{b}\n{c} ({d}%)',
          },
          data: fullhome.byClassification.map((c, idx) => ({
            name: c.jenis.replace(' (label eksplisit)', ''),
            value: c.konsul,
            itemStyle: { color: colors[idx % colors.length] },
          })),
        },
      ],
    };
  }, [fullhome.byClassification, chartColors, tooltipStyle]);

  const compareOption = useMemo<EChartsCoreOption>(() => {
    const fh = fhSeg;
    const nonFh = nonFhSeg;
    if (!fh || !nonFh) return {};
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          return list
            .map((p) => {
              const item = p as { seriesName: string; name: string; value: number };
              const formatted =
                item.name === 'Rata-rata Deal (jt)'
                  ? formatCurrencyFull(item.value * 1_000_000)
                  : `${item.value.toFixed(1)}%`;
              return `<div>${item.seriesName} (${item.name}): <b>${formatted}</b></div>`;
            })
            .join('');
        },
      },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: chartColors.textSecondary, fontSize: 11.5 },
      },
      grid: { left: 48, right: 20, top: 34, bottom: 28 },
      xAxis: {
        type: 'category',
        data: ['Porsi Konsul (%)', 'Porsi Omzet (%)', 'Rata-rata Deal (jt)'],
        axisLabel: { color: chartColors.textPrimary, fontSize: 11.5 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      series: [
        {
          name: 'Kandidat Fullhome',
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: { color: chartColors.konsul, borderRadius: [4, 4, 0, 0] },
          data: [
            Number(((fh.shareKonsul ?? 0) * 100).toFixed(2)),
            Number(((fh.shareOmzet ?? 0) * 100).toFixed(2)),
            Number(((fh.ticketSize ?? 0) / 1_000_000).toFixed(2)),
          ],
        },
        {
          name: 'Bukan Fullhome',
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: { color: chartColors.neutralBar, borderRadius: [4, 4, 0, 0] },
          data: [
            Number(((nonFh.shareKonsul ?? 0) * 100).toFixed(2)),
            Number(((nonFh.shareOmzet ?? 0) * 100).toFixed(2)),
            Number(((nonFh.ticketSize ?? 0) / 1_000_000).toFixed(2)),
          ],
        },
      ],
    };
  }, [fhSeg, nonFhSeg, chartColors, tooltipStyle]);

  const monthlyFhOption = useMemo<EChartsCoreOption>(() => {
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
      grid: { left: 40, right: 42, top: 46, bottom: 26 },
      xAxis: {
        type: 'category',
        data: fullhome.monthlyTrend.map((m) => m.shortLabel),
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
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
          name: 'Deal',
          alignTicks: true,
          nameTextStyle: { color: chartColors.textSecondary, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
        },
      ],
      series: [
        {
          name: 'Konsul Fullhome',
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: { color: chartColors.konsul, borderRadius: [4, 4, 0, 0] },
          data: fullhome.monthlyTrend.map((m) => m.konsul),
        },
        {
          name: 'Deal Fullhome',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 6,
          lineStyle: { width: 2.2, color: chartColors.deal },
          itemStyle: { color: chartColors.deal },
          data: fullhome.monthlyTrend.map((m) => m.deal),
        },
      ],
    };
  }, [fullhome.monthlyTrend, chartColors, tooltipStyle]);

  const itemsOption = useMemo<EChartsCoreOption>(() => {
    const top12 = [...dataset.fullhomeItemDemand].slice(0, 12).reverse();
    return {
      tooltip: {
        ...tooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      grid: { left: 140, right: 24, top: 10, bottom: 22 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.gridLine } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'category',
        data: top12.map((i) => i.item),
        axisLabel: { color: chartColors.textPrimary, fontSize: 11.5 },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: { color: chartColors.survey, borderRadius: [0, 4, 4, 0] },
          data: top12.map((i) => i.jumlahMenyebut),
        },
      ],
    };
  }, [dataset.fullhomeItemDemand, chartColors, tooltipStyle]);

  const activeLeaderboard = useMemo(() => {
    if (geoTab === 'provinsi') {
      return fullhome.topProvinsi
        .filter((r) => r.provinsi !== MISSING_REGION_LABEL)
        .slice(0, 10)
        .map((r) => ({ name: r.provinsi, konsul: r.konsul, deal: r.deal, omzet: r.omzetNet }));
    }
    if (geoTab === 'kota') {
      return fullhome.topKotaKab
        .filter((r) => r.kotaKab !== MISSING_REGION_LABEL)
        .slice(0, 10)
        .map((r) => ({
          name: `${r.kotaKab} (${r.provinsi})`,
          konsul: r.konsul,
          deal: r.deal,
          omzet: r.omzetNet,
        }));
    }
    if (geoTab === 'kecamatan') {
      return fullhome.topKecamatan
        .filter((r) => r.kecamatan !== MISSING_REGION_LABEL)
        .slice(0, 10)
        .map((r) => ({
          name: `${r.kecamatan}, ${r.kotaKab}`,
          konsul: r.konsul,
          deal: r.deal,
          omzet: r.omzetNet,
        }));
    }
    return fullhome.topAccounts.slice(0, 10).map((a) => ({
      name: a.akun,
      konsul: a.konsul,
      deal: a.deal,
      omzet: a.omzetNet,
    }));
  }, [geoTab, fullhome]);

  // Combine rich note info from Sheet 05 with active filtered rows
  const filteredDetailNotes = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    const activeAccountSet = new Set(fullhome.matchingRows.map((r) => `${r.fileSumber}|${r.baris ?? ''}`));

    return dataset.fullhomeDetailNotes
      .filter((row) => {
        // Respect active global filter by checking matching file+baris key when global filters narrow data
        if (
          fullhome.matchingRows.length !== dataset.fullhomeDetailNotes.length &&
          row.baris !== null &&
          !activeAccountSet.has(`${row.fileSumber}|${row.baris}`)
        ) {
          return false;
        }
        if (classFilter !== 'ALL' && row.jenisKandidat !== classFilter) return false;
        if (statusFilter !== 'ALL' && row.statusFunnel !== statusFilter) return false;
        if (q) {
          const hay = `${row.akun} ${row.provinsi} ${row.kotaKab} ${row.kecamatan} ${row.kategoriAsli} ${row.keteranganItem ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, 200);
  }, [
    dataset.fullhomeDetailNotes,
    fullhome.matchingRows,
    classFilter,
    statusFilter,
    candidateSearch,
  ]);

  return (
    <div className="space-y-6">
      {/* Value Multiplier Hero Ribbon */}
      <section className="grid grid-cols-1 divide-y divide-border-hairline rounded-[12px] border border-border-hairline bg-surface sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-4 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0 border-border-hairline">
          <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            Kandidat Fullhome
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold text-ink">
            <AnimatedNumber value={fullhome.totalKonsul} formatter={formatInteger} />
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            {formatPercent(fullhome.shareKonsulTotal, 1)} dari total konsul
          </div>
        </div>

        <div className="p-4 sm:border-b lg:border-b-0 border-border-hairline">
          <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            Deal &amp; Omzet Fullhome
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold text-deal-text">
            <AnimatedNumber value={fullhome.totalDeal} formatter={formatInteger} />
            <span className="ml-2 text-[15px] font-medium text-ink">
              ({formatCurrencyCompact(fullhome.totalOmzet)})
            </span>
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            Menyumbang{' '}
            <b className="text-ink">{formatPercent(fullhome.shareOmzetTotal, 1)}</b> dari
            seluruh omzet
          </div>
        </div>

        <div className="p-4 sm:border-r lg:border-r-0 border-border-hairline">
          <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            Rata-rata Deal Fullhome
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold text-konsul-text">
            {fullhome.ticketSize ? formatCurrencyCompact(fullhome.ticketSize) : '—'}
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            Dari {formatInteger(fullhome.dealBerNominal)}/{formatInteger(fullhome.totalDeal)} deal
            ber-nominal
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
            Dibanding Bukan Fullhome
          </div>
          <div className="font-display mt-1.5 text-[24px] font-semibold text-ink tnum">
            {ticketMultiplier > 0
              ? `${ticketMultiplier.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}×`
              : '—'}
          </div>
          <div className="mt-1 text-[12px] text-ink-secondary tnum">
            Bukan Fullhome:{' '}
            {nonFhSeg?.ticketSize ? formatCurrencyCompact(nonFhSeg.ticketSize) : '—'}
          </div>
        </div>
      </section>

      {/* 3-Chart Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <EChartBox
            title="Komposisi Klasifikasi Fullhome"
            subtitle="Eksplisit Full Home, Semi Full Home, dan Paket Multi-Ruangan (>=3 item)."
            height={280}
            option={classOption}
            isEmpty={fullhome.byClassification.length === 0}
          />
        </div>

        <div className="lg:col-span-4">
          <EChartBox
            title="Fullhome vs Bukan Fullhome"
            subtitle="Porsi Konsul kecil (7,1%) namun porsi Omzet & nilai rata-rata deal jauh lebih besar."
            height={280}
            option={compareOption}
            isEmpty={fullhome.comparison.length === 0}
          />
        </div>

        <div className="lg:col-span-4">
          <EChartBox
            title="Tren Bulanan Fullhome (Jan–Nov)"
            subtitle="Jumlah kandidat konsul vs deal Fullhome per periode."
            height={280}
            option={monthlyFhOption}
            isEmpty={fullhome.monthlyTrend.every((m) => m.konsul === 0 && m.deal === 0)}
          />
        </div>
      </div>

      {/* 2-Column Split: Item Demand (Sheet 05) + Region/Account Fullhome Leaderboard */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <EChartBox
            title="Item / Ruangan Paling Diminati Kandidat Fullhome"
            subtitle="Dari 279 dari 925 baris yang memiliki rincian teks kebutuhan (Sheet 05)."
            height={340}
            option={itemsOption}
          />
        </div>

        <section className="rounded-[12px] border border-border-hairline bg-surface p-4 sm:p-5 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-semibold text-ink">
                Peringkat Wilayah &amp; Akun Fullhome
              </h3>
              <p className="text-[12px] text-ink-secondary">10 teratas berdasarkan jumlah kandidat Fullhome</p>
            </div>
            <SegmentedTabs
              value={geoTab}
              onValueChange={(v) => setGeoTab(v as typeof geoTab)}
            >
              <SegmentedTabsList>
                <SegmentedTabsTrigger value="provinsi">Provinsi</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value="kota">Kota/Kab</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value="kecamatan">Kecamatan</SegmentedTabsTrigger>
                <SegmentedTabsTrigger value="akun">Akun</SegmentedTabsTrigger>
              </SegmentedTabsList>
            </SegmentedTabs>
          </div>

          <ul className="divide-y divide-border-subtle text-[12.5px] tnum">
            {activeLeaderboard.map((row, idx) => (
              <li key={row.name} className="flex items-center justify-between gap-3 py-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="w-5 text-[11px] font-semibold text-ink-tertiary">{idx + 1}.</span>
                  <span className="truncate font-medium text-ink">{row.name}</span>
                </div>
                <div className="shrink-0 text-ink-secondary">
                  <b className="text-konsul-text">{formatInteger(row.konsul)}</b> konsul ·{' '}
                  <b className="text-deal-text">{formatInteger(row.deal)}</b> deal ·{' '}
                  {formatCurrencyCompact(row.omzet)}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Detailed Candidate Table (Sheet 05 R138+) */}
      <section className="space-y-3">
        <SectionHeader
          title={`Rincian Kandidat Fullhome (Menampilkan ${filteredDetailNotes.length} entri)`}
          subtitle="Identitas nomor WhatsApp tidak ditampilkan. Filter berdasarkan jenis kandidat dan status funnel."
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <CleanSelect
                value={classFilter}
                onValueChange={setClassFilter}
                ariaLabel="Filter jenis kandidat Fullhome"
                options={[
                  { value: 'ALL', label: 'Semua Klasifikasi' },
                  { value: 'Full Home (label eksplisit)', label: 'Full Home (eksplisit)' },
                  { value: 'Semi Full Home (label eksplisit)', label: 'Semi Full Home' },
                  { value: 'Paket Multi-Ruangan (>=3 ruang/item)', label: 'Paket Multi-Ruangan' },
                ]}
              />
              <CleanSelect
                value={statusFilter}
                onValueChange={setStatusFilter}
                ariaLabel="Filter status funnel Fullhome"
                options={[
                  { value: 'ALL', label: 'Semua Status' },
                  { value: 'DEAL', label: 'Status: DEAL' },
                  { value: 'SURVEY', label: 'Status: SURVEY' },
                  { value: 'KONSUL', label: 'Status: KONSUL' },
                ]}
              />
              <div className="flex items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface px-2.5 py-1.5">
                <Search className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                <input
                  type="search"
                  value={candidateSearch}
                  onChange={(e) => setCandidateSearch(e.target.value)}
                  placeholder="Cari wilayah, akun, item..."
                  aria-label="Cari kandidat Fullhome"
                  className="w-44 bg-transparent text-[12.5px] text-ink placeholder:text-ink-tertiary focus:outline-none"
                />
              </div>
            </div>
          }
        />

        <div className="overflow-x-auto rounded-[12px] border border-border-hairline bg-surface">
          <table className="w-full min-w-[920px] border-collapse text-left text-[12px]">
            <thead className="bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
              <tr className="border-b border-border-hairline">
                <th className="px-4 py-2.5">Periode (K / D)</th>
                <th className="px-3 py-2.5">Wilayah</th>
                <th className="px-3 py-2.5">Akun</th>
                <th className="px-3 py-2.5">Klasifikasi</th>
                <th className="px-3 py-2.5">Keterangan / Item</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Harga Jual Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle tnum">
              {filteredDetailNotes.map((r, idx) => (
                <tr key={`${r.fileSumber}-${r.baris ?? idx}-${idx}`} className="hover:bg-surface-muted">
                  <td className="px-4 py-2 text-ink-secondary">
                    {r.periodeKonsul ?? '-'} / {r.periodeDeal ?? '-'}
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium text-ink">{r.kotaKab}</div>
                    <div className="text-[11px] text-ink-secondary">
                      {r.provinsi} · {r.kecamatan}
                    </div>
                  </td>
                  <td className="px-3 py-2 font-medium text-ink">{r.akun}</td>
                  <td className="px-3 py-2 text-ink-secondary">{r.jenisKandidat}</td>
                  <td className="max-w-[260px] px-3 py-2 text-ink">
                    {r.keteranganItem ?? r.kategoriAsli}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={cn(
                        'inline-flex rounded-[5px] px-1.5 py-0.5 text-[11px] font-semibold',
                        r.statusFunnel === 'DEAL'
                          ? 'bg-deal-soft text-deal-text'
                          : r.statusFunnel === 'SURVEY'
                            ? 'bg-survey-soft text-survey-text'
                            : 'bg-konsul-soft text-konsul-text',
                      )}
                    >
                      {r.statusFunnel}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right font-semibold text-ink">
                    {r.hargaJualNet !== null ? formatCurrencyFull(r.hargaJualNet) : '—'}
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
