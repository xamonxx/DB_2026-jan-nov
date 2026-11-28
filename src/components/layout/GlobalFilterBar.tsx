import { useMemo, useState } from 'react';
import { ChevronDown, Filter, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { PERIOD_LABELS } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { FullhomeFilterMode, FunnelStageFilter } from '@/data/aggregator';
import type { PeriodBasis } from '@/data/schemas';
import { useDashboard } from '@/state/dashboardStore';
import {
  CleanSelect,
  MultiFilterPopover,
  SingleSearchPopover,
  type SelectOption,
} from '@/components/ui/RadixPrimitives';

const PERIOD_BASIS_OPTIONS: SelectOption[] = [
  {
    value: 'official_stage',
    label: 'Basis: Resmi per Tahapan',
    description: 'Konsul, Survey & Deal dihitung pada kolom periode masing-masing (sesuai Sheet 01–08).',
  },
  {
    value: 'periode_konsul',
    label: 'Basis: Kohort Konsul',
    description: 'Mengunci seluruh baris berdasarkan bulan terjadinya Konsul.',
  },
  {
    value: 'periode_survey',
    label: 'Basis: Kohort Survey',
    description: 'Mengunci seluruh baris berdasarkan bulan terjadinya Survey.',
  },
  {
    value: 'periode_deal',
    label: 'Basis: Kohort Deal',
    description: 'Mengunci seluruh baris berdasarkan bulan terjadinya Deal.',
  },
];

const FULLHOME_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'Fullhome: Semua', description: 'Tampilkan seluruh segmen.' },
  { value: 'fullhome_all', label: 'Semua Kandidat Fullhome', description: 'Gabungan Full Home, Semi & Multi-Ruangan.' },
  { value: 'full_home', label: 'Full Home (eksplisit)' },
  { value: 'semi_full_home', label: 'Semi Full Home' },
  { value: 'multi_room', label: 'Paket Multi-Ruangan' },
  { value: 'non_fullhome', label: 'Bukan Fullhome saja' },
];

const FUNNEL_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'Tahapan: Semua', description: 'Tampilkan semua baris konsolidasi.' },
  { value: 'konsul_only', label: 'Konsul saja (belum survey)' },
  { value: 'survey_reached', label: 'Mencapai Survey' },
  { value: 'deal_reached', label: 'Mencapai Deal' },
];

export function GlobalFilterBar() {
  const { state, dispatch, catalog, filtersActive } = useDashboard();
  const { filter } = state;
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const kotaOptions = useMemo(() => {
    if (filter.provinsi !== null) {
      return catalog.kotaByProvinsi.get(filter.provinsi) ?? [];
    }
    return catalog.allKota;
  }, [catalog, filter.provinsi]);

  const kecamatanOptions = useMemo(() => {
    if (filter.provinsi !== null && filter.kotaKab !== null) {
      return catalog.kecamatanByKota.get(`${filter.provinsi}||${filter.kotaKab}`) ?? [];
    }
    if (filter.kotaKab !== null) {
      const merged = new Set<string>();
      for (const [key, list] of catalog.kecamatanByKota.entries()) {
        if (key.endsWith(`||${filter.kotaKab}`)) {
          list.forEach((item) => merged.add(item));
        }
      }
      return Array.from(merged);
    }
    return catalog.allKecamatan;
  }, [catalog, filter.provinsi, filter.kotaKab]);

  const activeChips = useMemo(() => {
    const chips: Array<{ id: string; label: string; onClear: () => void }> = [];

    if (filter.periodBasis !== 'official_stage') {
      const lbl = PERIOD_BASIS_OPTIONS.find((o) => o.value === filter.periodBasis)?.label ?? '';
      chips.push({
        id: 'basis',
        label: lbl,
        onClear: () => dispatch({ type: 'SET_PERIOD_BASIS', basis: 'official_stage' }),
      });
    }
    if (filter.periods.length > 0) {
      chips.push({
        id: 'periods',
        label: `Bulan: ${filter.periods.map((p) => (PERIOD_LABELS[p] ?? p).slice(0, 3)).join(', ')}`,
        onClear: () => dispatch({ type: 'SET_PERIODS', periods: [] }),
      });
    }
    if (filter.groups.length > 0) {
      chips.push({
        id: 'groups',
        label: `Grup: ${filter.groups.length === 1 ? filter.groups[0] : `${filter.groups.length} dipilih`}`,
        onClear: () => dispatch({ type: 'SET_GROUPS', groups: [] }),
      });
    }
    if (filter.accounts.length > 0) {
      chips.push({
        id: 'accounts',
        label: `Akun: ${filter.accounts.length === 1 ? filter.accounts[0] : `${filter.accounts.length} dipilih`}`,
        onClear: () => dispatch({ type: 'SET_ACCOUNTS', accounts: [] }),
      });
    }
    if (filter.provinsi !== null) {
      chips.push({
        id: 'provinsi',
        label: `Provinsi: ${filter.provinsi}`,
        onClear: () => dispatch({ type: 'SET_PROVINSI', provinsi: null }),
      });
    }
    if (filter.kotaKab !== null) {
      chips.push({
        id: 'kota',
        label: `Kota/Kab: ${filter.kotaKab}`,
        onClear: () => dispatch({ type: 'SET_KOTA', kotaKab: null }),
      });
    }
    if (filter.kecamatan !== null) {
      chips.push({
        id: 'kecamatan',
        label: `Kecamatan: ${filter.kecamatan}`,
        onClear: () => dispatch({ type: 'SET_KECAMATAN', kecamatan: null }),
      });
    }
    if (filter.categories.length > 0) {
      chips.push({
        id: 'categories',
        label: `Kategori: ${filter.categories.length === 1 ? filter.categories[0] : `${filter.categories.length} dipilih`}`,
        onClear: () => dispatch({ type: 'SET_CATEGORIES', categories: [] }),
      });
    }
    if (filter.fullhomeFilter !== 'all') {
      const lbl = FULLHOME_OPTIONS.find((o) => o.value === filter.fullhomeFilter)?.label ?? '';
      chips.push({
        id: 'fullhome',
        label: lbl,
        onClear: () => dispatch({ type: 'SET_FULLHOME_FILTER', mode: 'all' }),
      });
    }
    if (filter.funnelStage !== 'all') {
      const lbl = FUNNEL_OPTIONS.find((o) => o.value === filter.funnelStage)?.label ?? '';
      chips.push({
        id: 'funnel',
        label: lbl,
        onClear: () => dispatch({ type: 'SET_FUNNEL_STAGE', stage: 'all' }),
      });
    }

    return chips;
  }, [filter, dispatch]);

  const segmentedToolbar = (
    <div className="flex flex-wrap items-center gap-2">
      {/* Segmen 1: Periode & Basis */}
      <div className="inline-flex items-center divide-x divide-border-hairline rounded-[9px] border border-border-hairline bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <CleanSelect
          variant="segmented"
          menuTitle="Basis Periode Laporan"
          value={filter.periodBasis}
          onValueChange={(val) =>
            dispatch({ type: 'SET_PERIOD_BASIS', basis: val as PeriodBasis })
          }
          options={PERIOD_BASIS_OPTIONS}
          ariaLabel="Basis Periode Laporan"
          className="min-w-[150px]"
        />
        <MultiFilterPopover
          variant="segmented"
          label="Bulan"
          options={catalog.periods}
          selected={filter.periods}
          onChange={(periods) => dispatch({ type: 'SET_PERIODS', periods })}
          formatOption={(p) => PERIOD_LABELS[p] ?? p}
          placeholder="Cari bulan..."
          widthClass="w-60"
        />
      </div>

      {/* Segmen 2: Hierarki Wilayah Berjenjang */}
      <div
        role="group"
        aria-label="Filter wilayah berjenjang"
        className="inline-flex items-center divide-x divide-border-hairline rounded-[9px] border border-border-hairline bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
      >
        <SingleSearchPopover
          variant="segmented"
          label="Provinsi"
          value={filter.provinsi}
          options={catalog.provinsi}
          onChange={(provinsi) => dispatch({ type: 'SET_PROVINSI', provinsi })}
          allLabel="Semua Provinsi"
        />
        <SingleSearchPopover
          variant="segmented"
          label="Kota/Kab"
          value={filter.kotaKab}
          options={kotaOptions}
          onChange={(kotaKab) => dispatch({ type: 'SET_KOTA', kotaKab })}
          allLabel={filter.provinsi ? `Semua di ${filter.provinsi}` : 'Semua Kota/Kab'}
        />
        <SingleSearchPopover
          variant="segmented"
          label="Kecamatan"
          value={filter.kecamatan}
          options={kecamatanOptions}
          onChange={(kecamatan) => dispatch({ type: 'SET_KECAMATAN', kecamatan })}
          allLabel={filter.kotaKab ? `Semua di ${filter.kotaKab}` : 'Semua Kecamatan'}
        />
      </div>

      {/* Segmen 3: Grup, Akun & Kategori */}
      <div className="inline-flex items-center divide-x divide-border-hairline rounded-[9px] border border-border-hairline bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <MultiFilterPopover
          variant="segmented"
          label="Grup"
          options={catalog.groups}
          selected={filter.groups}
          onChange={(groups) => dispatch({ type: 'SET_GROUPS', groups })}
          placeholder="Cari grup asal..."
        />
        <MultiFilterPopover
          variant="segmented"
          label="Akun"
          options={catalog.accounts}
          selected={filter.accounts}
          onChange={(accounts) => dispatch({ type: 'SET_ACCOUNTS', accounts })}
          placeholder="Cari akun ternormalisasi..."
        />
        <MultiFilterPopover
          variant="segmented"
          label="Kategori"
          options={catalog.categories}
          selected={filter.categories}
          onChange={(categories) => dispatch({ type: 'SET_CATEGORIES', categories })}
          placeholder="Cari kategori kebutuhan..."
        />
      </div>

      {/* Segmen 4: Fullhome & Tahapan */}
      <div className="inline-flex items-center divide-x divide-border-hairline rounded-[9px] border border-border-hairline bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <CleanSelect
          variant="segmented"
          menuTitle="Segmen Fullhome"
          value={filter.fullhomeFilter}
          onValueChange={(val) =>
            dispatch({ type: 'SET_FULLHOME_FILTER', mode: val as FullhomeFilterMode })
          }
          options={FULLHOME_OPTIONS}
          ariaLabel="Filter segmen Fullhome"
          className="min-w-[126px]"
        />
        <CleanSelect
          variant="segmented"
          menuTitle="Tahapan Funnel"
          value={filter.funnelStage}
          onValueChange={(val) =>
            dispatch({ type: 'SET_FUNNEL_STAGE', stage: val as FunnelStageFilter })
          }
          options={FUNNEL_OPTIONS}
          ariaLabel="Filter tahapan funnel"
          className="min-w-[122px]"
        />
      </div>

      {filtersActive && (
        <button
          type="button"
          onClick={() => dispatch({ type: 'CLEAR_FILTERS' })}
          className="pressable inline-flex h-8 items-center gap-1 rounded-[8px] border border-negative/30 bg-negative-soft px-2.5 text-[12px] font-medium text-negative-text hover:bg-negative/20"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Filter</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-2">
      {/* Desktop / Tablet Segmented Filter Toolbar */}
      <div className="hidden md:block">{segmentedToolbar}</div>

      {/* Mobile inline collapsible filter bar (zero nested-modal portal conflict) */}
      <div className="space-y-2 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobilePanelOpen((o) => !o)}
            aria-expanded={mobilePanelOpen}
            className={cn(
              'pressable inline-flex h-9 items-center gap-2 rounded-[9px] border px-3 text-[13px] font-medium',
              filtersActive || mobilePanelOpen
                ? 'border-konsul/45 bg-konsul-soft text-konsul-text'
                : 'border-border-hairline bg-surface text-ink',
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filter Global</span>
            {activeChips.length > 0 && (
              <span className="rounded-full bg-konsul-solid px-1.5 py-0.2 text-[11px] font-semibold text-white">
                {activeChips.length}
              </span>
            )}
            <ChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-150',
                mobilePanelOpen && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>

          {filtersActive && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'CLEAR_FILTERS' })}
              className="pressable inline-flex h-9 items-center gap-1 rounded-[9px] border border-border-hairline bg-surface px-3 text-[12.5px] font-medium text-negative-text"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {mobilePanelOpen && (
          <div className="rounded-[12px] border border-border-hairline bg-surface p-3 shadow-[0_6px_18px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.5)]">
            {segmentedToolbar}
          </div>
        )}
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5" aria-label="Filter aktif">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.04em] text-ink-secondary">
            <Filter className="h-3 w-3" aria-hidden="true" />
            <span>Aktif:</span>
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.onClear}
              className="pressable inline-flex items-center gap-1 rounded-[6px] border border-konsul/30 bg-konsul-soft px-2 py-0.5 text-[11.5px] font-medium text-konsul-text hover:bg-konsul/20"
              title={`Hapus filter ${chip.label}`}
            >
              <span className="max-w-[200px] truncate">{chip.label}</span>
              <X className="h-3 w-3 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
