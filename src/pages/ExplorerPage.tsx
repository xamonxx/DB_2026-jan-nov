import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
  type Table,
  type VisibilityState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as XLSX from 'xlsx';
import {
  ArrowUpDown,
  Check,
  Columns3,
  Download,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import {
  formatCurrencyFull,
  formatInteger,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { ConsolidatedRow, DetailAccountMonthRow } from '@/data/schemas';
import { useDashboard } from '@/state/dashboardStore';
import { SectionHeader } from '@/components/ui/MetricDisplay';
import {
  ModalDialog,
  SegmentedTabs,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from '@/components/ui/RadixPrimitives';

const consolidatedColHelper = createColumnHelper<ConsolidatedRow>();
const detailColHelper = createColumnHelper<DetailAccountMonthRow>();

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function downloadCsv(filename: string, rows: Record<string, string | number | null>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]!);
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExplorerPage() {
  const { analytics, dataset, state } = useDashboard();
  const { filter } = state;

  const [mode, setMode] = useState<'consolidated' | 'monthly_detail'>('consolidated');
  const [includeOutOfPeriod, setIncludeOutOfPeriod] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 200);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    grupAsal: false,
    kategoriAsli: false,
    labelSumber: false,
    sumberKecamatan: false,
  });
  const [selectedRecord, setSelectedRecord] = useState<ConsolidatedRow | null>(null);

  const scrollParentRef = useRef<HTMLDivElement | null>(null);

  // Source data for Sheet 09 mode
  const consolidatedData = useMemo(() => {
    const base = includeOutOfPeriod ? dataset.consolidatedRows : analytics.matchingRows;
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((r) => {
      const hay = `${r.kunciDedup} ${r.akun} ${r.grupAsal} ${r.provinsi} ${r.kotaKab} ${r.kecamatan} ${r.kategoriTernormalisasi} ${r.kategoriAsli} ${r.statusSumber} ${r.labelSumber}`.toLowerCase();
      return hay.includes(q);
    });
  }, [includeOutOfPeriod, dataset.consolidatedRows, analytics.matchingRows, debouncedSearch]);

  // Source data for Sheet 08 mode (respects active global filters!)
  const detailMonthData = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return dataset.detailAccountMonths.filter((r) => {
      if (filter.periods.length > 0 && !filter.periods.includes(r.periode)) return false;
      if (filter.accounts.length > 0 && !filter.accounts.includes(r.akun)) return false;
      if (filter.provinsi !== null && r.provinsi !== filter.provinsi) return false;
      if (filter.kotaKab !== null && r.kotaKab !== filter.kotaKab) return false;
      if (filter.kecamatan !== null && r.kecamatan !== filter.kecamatan) return false;
      if (filter.categories.length > 0 && !filter.categories.includes(r.kategori)) return false;
      if (q) {
        const hay = `${r.akun} ${r.bulan} ${r.periode} ${r.provinsi} ${r.kotaKab} ${r.kecamatan} ${r.kategori}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dataset.detailAccountMonths, filter, debouncedSearch]);

  const consolidatedColumns = useMemo(
    () => [
      consolidatedColHelper.accessor('kunciDedup', {
        header: 'ID Dedup',
        size: 112,
        cell: (info) => (
          <span className="font-mono text-[11.5px] text-ink-secondary">{info.getValue()}</span>
        ),
      }),
      consolidatedColHelper.accessor('akun', {
        header: 'Akun',
        size: 185,
        cell: (info) => <span className="font-medium text-ink">{info.getValue()}</span>,
      }),
      consolidatedColHelper.accessor('grupAsal', {
        header: 'Grup Asal',
        size: 145,
      }),
      consolidatedColHelper.accessor('periodeKonsul', {
        header: 'Periode K / S / D',
        size: 165,
        cell: (info) => {
          const r = info.row.original;
          return (
            <span className="tnum text-[11.5px] text-ink-secondary">
              {r.periodeKonsul ?? '-'} / {r.periodeSurvey ?? '-'} / {r.periodeDeal ?? '-'}
            </span>
          );
        },
      }),
      consolidatedColHelper.accessor('kotaKab', {
        header: 'Wilayah',
        size: 210,
        cell: (info) => {
          const r = info.row.original;
          return (
            <div>
              <div className="truncate font-medium text-ink">{r.kotaKab}</div>
              <div className="truncate text-[11px] text-ink-secondary">
                {r.provinsi} · {r.kecamatan}
              </div>
            </div>
          );
        },
      }),
      consolidatedColHelper.accessor('sumberKecamatan', {
        header: 'Sumber Kec.',
        size: 130,
        cell: (info) => info.getValue() ?? '—',
      }),
      consolidatedColHelper.accessor('kategoriTernormalisasi', {
        header: 'Kategori',
        size: 155,
        cell: (info) => {
          const r = info.row.original;
          return (
            <div>
              <div className="truncate text-ink">{r.kategoriTernormalisasi}</div>
              {r.kandidatFullhome && (
                <div className="text-[10.5px] font-medium text-konsul-text">
                  {r.kandidatFullhome.replace(' (label eksplisit)', '')}
                </div>
              )}
            </div>
          );
        },
      }),
      consolidatedColHelper.accessor('kategoriAsli', {
        header: 'Kategori Asli',
        size: 150,
      }),
      consolidatedColHelper.accessor((r) => (r.hitungDeal ? 3 : r.hitungSurvey ? 2 : r.hitungKonsul ? 1 : 0), {
        id: 'tahap',
        header: 'Tahap Resmi',
        size: 120,
        cell: (info) => {
          const r = info.row.original;
          if (r.hitungDeal) {
            return (
              <span className="inline-flex rounded-[5px] bg-deal-soft px-2 py-0.5 text-[11px] font-semibold text-deal-text">
                DEAL
              </span>
            );
          }
          if (r.hitungSurvey) {
            return (
              <span className="inline-flex rounded-[5px] bg-survey-soft px-2 py-0.5 text-[11px] font-semibold text-survey-text">
                SURVEY
              </span>
            );
          }
          if (r.hitungKonsul) {
            return (
              <span className="inline-flex rounded-[5px] bg-konsul-soft px-2 py-0.5 text-[11px] font-semibold text-konsul-text">
                KONSUL
              </span>
            );
          }
          return (
            <span className="inline-flex rounded-[5px] bg-track px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
              LUAR PERIODE
            </span>
          );
        },
      }),
      consolidatedColHelper.accessor('hargaJualNet', {
        header: 'Harga Jual Net',
        size: 145,
        cell: (info) => {
          const val = info.getValue();
          return (
            <span className="tnum font-medium text-ink">
              {val !== null ? formatCurrencyFull(val) : '—'}
            </span>
          );
        },
      }),
      consolidatedColHelper.accessor('labelSumber', {
        header: 'Label Sumber',
        size: 185,
      }),
    ],
    [],
  );

  const detailColumns = useMemo(
    () => [
      detailColHelper.accessor('akun', { header: 'Akun', size: 190 }),
      detailColHelper.accessor('periode', {
        header: 'Periode',
        size: 120,
        cell: (info) => (
          <span className="tnum">
            {info.getValue()} ({info.row.original.bulan})
          </span>
        ),
      }),
      detailColHelper.accessor('provinsi', { header: 'Provinsi', size: 145 }),
      detailColHelper.accessor('kotaKab', { header: 'Kota/Kab', size: 165 }),
      detailColHelper.accessor('kecamatan', { header: 'Kecamatan', size: 175 }),
      detailColHelper.accessor('kategori', { header: 'Kategori', size: 155 }),
      detailColHelper.accessor('konsul', {
        header: 'Konsul',
        size: 80,
        cell: (i) => <span className="tnum font-medium">{formatInteger(i.getValue())}</span>,
      }),
      detailColHelper.accessor('survey', {
        header: 'Survey',
        size: 80,
        cell: (i) => <span className="tnum text-survey-text">{formatInteger(i.getValue())}</span>,
      }),
      detailColHelper.accessor('deal', {
        header: 'Deal',
        size: 80,
        cell: (i) => <span className="tnum font-semibold text-deal-text">{formatInteger(i.getValue())}</span>,
      }),
      detailColHelper.accessor('omzetNet', {
        header: 'Omzet Net',
        size: 145,
        cell: (i) => (
          <span className="tnum font-medium">
            {i.getValue() > 0 ? formatCurrencyFull(i.getValue()) : '—'}
          </span>
        ),
      }),
    ],
    [],
  );

  const consolidatedTable = useReactTable({
    data: consolidatedData,
    columns: consolidatedColumns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const detailTable = useReactTable({
    data: detailMonthData,
    columns: detailColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const activeRowCount =
    mode === 'consolidated'
      ? consolidatedTable.getRowModel().rows.length
      : detailTable.getRowModel().rows.length;

  const virtualizer = useVirtualizer({
    count: activeRowCount,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 44,
    overscan: 16,
  });

  const virtualItems = virtualizer.getVirtualItems();
  const paddingTop = virtualItems.length > 0 ? virtualItems[0]!.start : 0;
  const paddingBottom =
    virtualItems.length > 0
      ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1]!.end
      : 0;

  function renderVirtualizedTable<T>(table: Table<T>, onRowClick?: (item: T) => void) {
    const rows = table.getRowModel().rows;
    const colCount = table.getVisibleLeafColumns().length;
    return (
      <table className="w-full min-w-[920px] border-collapse text-left text-[12px]">
        <thead className="sticky top-0 z-10 bg-surface-muted text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b border-border-hairline">
              {hg.headers.map((header) => (
                <th
                  key={header.id}
                  style={{ width: header.getSize() }}
                  className="px-3 py-2.5 whitespace-nowrap"
                >
                  {header.isPlaceholder ? null : (
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <span>{flexRender(header.column.columnDef.header, header.getContext())}</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="py-12 text-center text-[13px] text-ink-secondary">
                Tidak ada baris yang sesuai dengan pencarian dan filter aktif.
              </td>
            </tr>
          ) : (
            <>
              {paddingTop > 0 && (
                <tr>
                  <td colSpan={colCount} style={{ height: paddingTop }} />
                </tr>
              )}
              {virtualItems.map((vRow) => {
                const row = rows[vRow.index];
                if (!row) return null;
                return (
                  <tr
                    key={row.id}
                    style={{ height: `${vRow.size}px` }}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn(
                      'transition-colors hover:bg-surface-muted',
                      onRowClick && 'cursor-pointer',
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="max-w-[240px] truncate px-3 py-2 text-ink">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {paddingBottom > 0 && (
                <tr>
                  <td colSpan={colCount} style={{ height: paddingBottom }} />
                </tr>
              )}
            </>
          )}
        </tbody>
      </table>
    );
  }

  const buildExportPayload = () => {
    if (mode === 'consolidated') {
      return consolidatedTable.getRowModel().rows.map(({ original: r }) => ({
        'Kunci Dedup': r.kunciDedup,
        Akun: r.akun,
        'Grup Asal': r.grupAsal,
        'Periode Konsul': r.periodeKonsul ?? '',
        'Periode Survey': r.periodeSurvey ?? '',
        'Periode Deal': r.periodeDeal ?? '',
        'Hitung Konsul': r.hitungKonsul ? 'Ya' : '',
        'Hitung Survey': r.hitungSurvey ? 'Ya' : '',
        'Hitung Deal': r.hitungDeal ? 'Ya' : '',
        Provinsi: r.provinsi,
        'Kota/Kab': r.kotaKab,
        Kecamatan: r.kecamatan,
        Kategori: r.kategoriTernormalisasi,
        'Kandidat Fullhome': r.kandidatFullhome ?? '',
        'Harga Jual Net': r.hargaJualNet ?? 0,
        'Label Sumber': r.labelSumber,
      }));
    }
    return detailTable.getRowModel().rows.map(({ original: r }) => ({
      Akun: r.akun,
      Bulan: r.bulan,
      Periode: r.periode,
      Provinsi: r.provinsi,
      'Kota/Kab': r.kotaKab,
      Kecamatan: r.kecamatan,
      Kategori: r.kategori,
      Konsul: r.konsul,
      Survey: r.survey,
      Deal: r.deal,
      'Omzet Net': r.omzetNet,
    }));
  };

  const handleExportCsv = () => {
    const rows = buildExportPayload();
    downloadCsv(`ekspor-${mode}-2026.csv`, rows);
  };

  const handleExportXlsx = () => {
    const rows = buildExportPayload();
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, mode === 'consolidated' ? 'Data Konsolidasi' : 'Detail Akun');
    XLSX.writeFile(wb, `ekspor-${mode}-2026.xlsx`);
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Eksplorasi Data Terpadu (Sheet 08 & Sheet 09)"
        subtitle="Tabel tervirtualisasi untuk merender ribuan baris secara mulus. Klik baris pada Data Konsolidasi untuk melihat rincian sumber."
        rightSlot={
          <SegmentedTabs
            value={mode}
            onValueChange={(v) => {
              setMode(v as 'consolidated' | 'monthly_detail');
              setSorting([]);
            }}
          >
            <SegmentedTabsList>
              <SegmentedTabsTrigger value="consolidated">
                Data Konsolidasi ({formatInteger(consolidatedData.length)})
              </SegmentedTabsTrigger>
              <SegmentedTabsTrigger value="monthly_detail">
                Detail Akun/Bulan ({formatInteger(detailMonthData.length)})
              </SegmentedTabsTrigger>
            </SegmentedTabsList>
          </SegmentedTabs>
        }
      />

      {/* Workbench Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] border border-border-hairline bg-surface p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface-muted px-2.5 py-1.5 focus-within:border-konsul/60 focus-within:bg-surface">
            <Search className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari ID dedup, akun, wilayah, kategori..."
              aria-label="Cari di Eksplorasi Data"
              className="w-64 max-w-[65vw] bg-transparent text-[12.5px] text-ink placeholder:text-ink-tertiary focus:outline-none"
            />
          </div>

          {mode === 'consolidated' && (
            <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-ink-secondary">
              <input
                type="checkbox"
                checked={includeOutOfPeriod}
                onChange={(e) => setIncludeOutOfPeriod(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#0071E3]"
              />
              <span>Sertakan baris di luar periode Jan–Nov (16 entri)</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'consolidated' && (
            <PopoverPrimitive.Root>
              <PopoverPrimitive.Trigger asChild>
                <button
                  type="button"
                  className="pressable inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface px-2.5 text-[12px] font-medium text-ink hover:bg-surface-hover"
                >
                  <Columns3 className="h-3.5 w-3.5 text-ink-secondary" />
                  <span>Kolom</span>
                </button>
              </PopoverPrimitive.Trigger>
              <PopoverPrimitive.Portal>
                <PopoverPrimitive.Content
                  align="end"
                  sideOffset={6}
                  collisionPadding={12}
                  className="radix-popover-surface z-layer-dropdown w-56 rounded-[12px] border border-border-hairline bg-surface-elevated p-2 shadow-[0_14px_36px_rgba(0,0,0,0.14)] dark:border-border-strong dark:shadow-[0_18px_44px_rgba(0,0,0,0.68)]"
                >
                  <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-secondary">
                    Visibilitas Kolom
                  </div>
                  {consolidatedTable.getAllLeafColumns().map((column) => (
                    <label
                      key={column.id}
                      className="flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12px] text-ink hover:bg-surface-hover"
                    >
                      <CheckboxPrimitive.Root
                        checked={column.getIsVisible()}
                        onCheckedChange={(val) => column.toggleVisibility(Boolean(val))}
                        className={cn(
                          'flex h-4 w-4 items-center justify-center rounded-[4px] border',
                          column.getIsVisible()
                            ? 'border-konsul-solid bg-konsul-solid text-white'
                            : 'border-border-strong bg-surface',
                        )}
                      >
                        <CheckboxPrimitive.Indicator>
                          <Check className="h-3 w-3 stroke-[2.5]" />
                        </CheckboxPrimitive.Indicator>
                      </CheckboxPrimitive.Root>
                      <span>{String(column.columnDef.header)}</span>
                    </label>
                  ))}
                </PopoverPrimitive.Content>
              </PopoverPrimitive.Portal>
            </PopoverPrimitive.Root>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={activeRowCount === 0}
            className="pressable inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border-hairline bg-surface px-2.5 text-[12px] font-medium text-ink hover:bg-surface-hover disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 text-ink-secondary" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportXlsx}
            disabled={activeRowCount === 0}
            className="pressable inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-deal/30 bg-deal-soft px-2.5 text-[12px] font-medium text-deal-text hover:bg-deal/20 disabled:opacity-40"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>XLSX</span>
          </button>
        </div>
      </div>

      {/* Virtualized Table Viewport */}
      <div className="overflow-hidden rounded-[12px] border border-border-hairline bg-surface">
        <div
          ref={scrollParentRef}
          className="max-h-[600px] overflow-auto"
          aria-label="Tabel Virtual Eksplorasi Data"
        >
          {mode === 'consolidated'
            ? renderVirtualizedTable(consolidatedTable, setSelectedRecord)
            : renderVirtualizedTable(detailTable)}
        </div>
        <div className="flex items-center justify-between border-t border-border-hairline bg-surface-muted px-4 py-2 text-[11.5px] text-ink-secondary tnum">
          <span>Menampilkan {formatInteger(activeRowCount)} baris terfilter</span>
          <span>Nomor WhatsApp disembunyikan untuk menjaga privasi konsumen</span>
        </div>
      </div>

      {/* Record Lineage Inspector Dialog */}
      <ModalDialog
        open={selectedRecord !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRecord(null);
        }}
        title={`Rincian Data: ${selectedRecord?.kunciDedup ?? ''}`}
        description={
          selectedRecord
            ? `${selectedRecord.labelSumber} · Sheet ${selectedRecord.sheet}${selectedRecord.baris ? ` baris ${selectedRecord.baris}` : ''}`
            : undefined
        }
      >
        {selectedRecord && (
          <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-[12.5px] sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium text-ink-secondary">Akun Ternormalisasi (Asli)</dt>
              <dd className="font-semibold text-ink">
                {selectedRecord.akun}{' '}
                <span className="font-normal text-ink-secondary">({selectedRecord.akunAsli})</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-secondary">Grup Asal &amp; Asal</dt>
              <dd className="text-ink">
                {selectedRecord.grupAsal} · {selectedRecord.asal}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-secondary">Tanggal (Konsul / Survey / Kontrak)</dt>
              <dd className="tnum text-ink">
                {selectedRecord.tglKonsul ?? '-'} / {selectedRecord.tglSurvey ?? '-'} /{' '}
                {selectedRecord.tglKontrak ?? '-'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-secondary">Periode Resmi (K / S / D)</dt>
              <dd className="tnum text-ink">
                {selectedRecord.periodeKonsul ?? '-'} / {selectedRecord.periodeSurvey ?? '-'} /{' '}
                {selectedRecord.periodeDeal ?? '-'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-secondary">Wilayah</dt>
              <dd className="text-ink">
                {selectedRecord.provinsi} &rarr; {selectedRecord.kotaKab} &rarr;{' '}
                {selectedRecord.kecamatan}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-secondary">Sumber Kecamatan</dt>
              <dd className="text-ink">{selectedRecord.sumberKecamatan ?? 'Tidak tersedia'}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-secondary">Kategori (Asli)</dt>
              <dd className="text-ink">
                {selectedRecord.kategoriTernormalisasi}{' '}
                <span className="text-ink-secondary">({selectedRecord.kategoriAsli})</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-secondary">Harga Jual Net</dt>
              <dd className="tnum font-semibold text-deal-text">
                {selectedRecord.hargaJualNet !== null
                  ? formatCurrencyFull(selectedRecord.hargaJualNet)
                  : '—'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11px] font-medium text-ink-secondary">Status Sumber &amp; Jejak Dedup</dt>
              <dd className="mt-0.5 rounded-[8px] border border-border-subtle bg-surface-muted p-2.5 text-[12px] text-ink">
                <div>{selectedRecord.statusSumber}</div>
                <div className="mt-1 text-ink-secondary">
                  File: {selectedRecord.fileSumber} · Salinan: {selectedRecord.jmlSalinan ?? 1}
                  {selectedRecord.duplikatDari ? ` · Duplikat dari: ${selectedRecord.duplikatDari}` : ''}
                  {selectedRecord.refRekapSaldo ? ` · Ref Saldo: ${selectedRecord.refRekapSaldo}` : ''}
                </div>
              </dd>
            </div>
          </dl>
        )}
      </ModalDialog>
    </div>
  );
}
