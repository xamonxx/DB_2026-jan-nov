import { OFFICIAL_PERIODS } from '@/lib/formatters';
import { getRowStageContribution, type FunnelStageFilter, type GlobalFilterState } from './aggregator';
import {
  MISSING_REGION_LABEL,
  SMALL_SAMPLE_THRESHOLD,
  type AccountMeta,
  type ConsolidatedRow,
  type FullhomeDetailNote,
  type WorkbookDataset,
} from './schemas';

export type TargetAreaId = 'sukabumi' | 'purwakarta' | 'subang' | 'indramayu' | 'cirebon';
export type AreaGroupingMode = '5_areas' | '7_kota';

export interface TargetAreaDefinition {
  id: TargetAreaId;
  label: string;
  sublabel: string;
  kotaKabs: readonly string[];
}

export const TARGET_AREA_DEFINITIONS: readonly TargetAreaDefinition[] = [
  {
    id: 'sukabumi',
    label: 'Sukabumi',
    sublabel: 'Kab. & Kota Sukabumi',
    kotaKabs: ['Kab. Sukabumi', 'Kota Sukabumi'],
  },
  {
    id: 'purwakarta',
    label: 'Purwakarta',
    sublabel: 'Kab. Purwakarta',
    kotaKabs: ['Kab. Purwakarta'],
  },
  {
    id: 'subang',
    label: 'Subang',
    sublabel: 'Kab. Subang',
    kotaKabs: ['Kab. Subang'],
  },
  {
    id: 'indramayu',
    label: 'Indramayu',
    sublabel: 'Kab. Indramayu',
    kotaKabs: ['Kab. Indramayu'],
  },
  {
    id: 'cirebon',
    label: 'Cirebon',
    sublabel: 'Kab. & Kota Cirebon',
    kotaKabs: ['Kab. Cirebon', 'Kota Cirebon'],
  },
] as const;

export const TARGET_KOTA_KABS: readonly string[] = TARGET_AREA_DEFINITIONS.flatMap(
  (area) => area.kotaKabs,
);

const TARGET_KOTA_SET = new Set<string>(TARGET_KOTA_KABS);

const KOTA_TO_AREA = new Map<string, TargetAreaDefinition>();
for (const area of TARGET_AREA_DEFINITIONS) {
  for (const kota of area.kotaKabs) {
    KOTA_TO_AREA.set(kota, area);
  }
}

export interface TargetRegionsLocalFilter {
  areaGrouping: AreaGroupingMode;
  selectedAreas: TargetAreaId[];
  selectedKotaKabs: string[];
  selectedAccounts: string[];
  selectedCategories: string[];
  selectedPeriods: string[];
  funnelStage: FunnelStageFilter;
  searchQuery: string;
}

export const DEFAULT_TARGET_REGIONS_FILTER: TargetRegionsLocalFilter = {
  areaGrouping: '5_areas',
  selectedAreas: [],
  selectedKotaKabs: [],
  selectedAccounts: [],
  selectedCategories: [],
  selectedPeriods: [],
  funnelStage: 'all',
  searchQuery: '',
};

export interface TargetRegionSummary {
  id: string;
  areaId: TargetAreaId;
  label: string;
  sublabel: string;
  kotaKabs: string[];
  matchedRows: number;
  carryOverRows: number;
  konsul: number;
  uniqueKonsul: number;
  survey: number;
  deal: number;
  dealBerNominal: number;
  omzetNet: number;
  ticketSize: number | null;
  surveyPerKonsul: number | null;
  dealPerKonsul: number | null;
  dealPerSurvey: number | null;
  sampleStatus: 'Volume Layak' | 'Sampel Kecil';
  kecamatanCompleteness: number | null;
  activeAccountsCount: number;
  activeCategoriesCount: number;
  topAkun: string;
  topKategori: string;
}

export interface TargetAccountRegionCell {
  konsul: number;
  survey: number;
  deal: number;
  omzetNet: number;
}

export interface TargetAccountSummary {
  akun: string;
  grupAsalGabungan: string;
  matchedRows: number;
  konsul: number;
  uniqueKonsul: number;
  survey: number;
  deal: number;
  dealBerNominal: number;
  omzetNet: number;
  ticketSize: number | null;
  surveyPerKonsul: number | null;
  dealPerKonsul: number | null;
  dealPerSurvey: number | null;
  dominantRegion: string;
  topCategory: string;
  regionsCount: number;
  categoriesCount: number;
  byRegion: Record<string, TargetAccountRegionCell>;
}

export interface TargetCategoryVariant {
  label: string;
  konsul: number;
  deal: number;
  matchedRows: number;
}

export interface TargetCategorySummary {
  kategori: string;
  matchedRows: number;
  konsul: number;
  shareKonsul: number | null;
  survey: number;
  deal: number;
  dealBerNominal: number;
  omzetNet: number;
  shareOmzet: number | null;
  ticketSize: number | null;
  surveyPerKonsul: number | null;
  dealPerKonsul: number | null;
  dealPerSurvey: number | null;
  topRegion: string;
  topAkun: string;
  rawVariants: TargetCategoryVariant[];
  itemNotesCount: number;
}

export interface TargetLeadRow {
  row: ConsolidatedRow;
  areaId: TargetAreaId;
  areaLabel: string;
  contribKonsul: boolean;
  contribSurvey: boolean;
  contribDeal: boolean;
  contribOmzet: number;
  keteranganItem: string | null;
  jenisKandidat: string | null;
}

export interface TargetRegionInsight {
  id: string;
  tone: 'positive' | 'warning' | 'info';
  badge: string;
  title: string;
  detail: string;
}

export interface TargetRegionsCatalog {
  areas: readonly TargetAreaDefinition[];
  kotaKabs: string[];
  accounts: string[];
  categories: string[];
  periods: string[];
}

export interface TargetRegionsSummaryMetrics {
  konsul: number;
  uniqueKonsul: number;
  matchedRowsCount: number;
  carryOverRowsCount: number;
  survey: number;
  deal: number;
  dealBerNominal: number;
  omzetNet: number;
  surveyPerKonsul: number | null;
  dealPerKonsul: number | null;
  dealPerSurvey: number | null;
  ticketSize: number | null;
  activeRegionsCount: number;
  activeAccountsCount: number;
  activeCategoriesCount: number;
  kecamatanCompleteness: number | null;
  missingKecamatanCount: number;
}

export interface TargetRegionsAnalytics {
  catalog: TargetRegionsCatalog;
  summary: TargetRegionsSummaryMetrics;
  regionMetrics: TargetRegionSummary[];
  accountMetrics: TargetAccountSummary[];
  categoryMetrics: TargetCategorySummary[];
  itemNotes: FullhomeDetailNote[];
  rows: TargetLeadRow[];
  insights: TargetRegionInsight[];
  externalRegionConflict: string | null;
}

function safeDiv(num: number, den: number): number | null {
  return den > 0 ? num / den : null;
}

function buildNoteLookupKey(
  fileSumber: string,
  sheet: string,
  baris: number | null,
  akun: string,
): string {
  return `${fileSumber}||${sheet}||${baris ?? ''}||${akun}`;
}

function combineMultiFilter(
  globalVals: string[],
  localVals: string[],
): { impossible: boolean; values: string[] } {
  if (globalVals.length === 0) return { impossible: false, values: localVals };
  if (localVals.length === 0) return { impossible: false, values: globalVals };
  const localSet = new Set(localVals);
  const intersected = globalVals.filter((v) => localSet.has(v));
  return { impossible: intersected.length === 0, values: intersected };
}

function topCountKey(map: Map<string, number>): string {
  let bestKey = '-';
  let bestVal = -1;
  for (const [key, count] of map.entries()) {
    if (count > bestVal) {
      bestVal = count;
      bestKey = key;
    }
  }
  return bestKey;
}

function topCountKeyPreferNonZero(primary: Map<string, number>, fallback: Map<string, number>): string {
  return primary.size > 0 ? topCountKey(primary) : topCountKey(fallback);
}

function detectExternalRegionConflict(
  dataset: WorkbookDataset,
  globalFilter: GlobalFilterState,
): string | null {
  if (globalFilter.provinsi !== null && globalFilter.provinsi !== 'Jawa Barat') {
    return `Provinsi: ${globalFilter.provinsi}`;
  }
  if (globalFilter.kotaKab !== null && !TARGET_KOTA_SET.has(globalFilter.kotaKab)) {
    return `Kota/Kab: ${globalFilter.kotaKab}`;
  }
  if (globalFilter.kecamatan !== null) {
    const existsInTarget = dataset.consolidatedRows.some(
      (r) =>
        TARGET_KOTA_SET.has(r.kotaKab) &&
        r.kecamatan === globalFilter.kecamatan &&
        (globalFilter.kotaKab === null || r.kotaKab === globalFilter.kotaKab),
    );
    if (!existsInTarget) {
      return `Kecamatan: ${globalFilter.kecamatan}`;
    }
  }
  return null;
}

function fmtInt(n: number): string {
  return n.toLocaleString('id-ID');
}

function fmtPct(ratio: number | null, digits = 1): string {
  if (ratio === null || !Number.isFinite(ratio)) return '—';
  return `${(ratio * 100).toLocaleString('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

function fmtCompactRp(n: number): string {
  if (!Number.isFinite(n) || n === 0) return 'Rp0';
  if (Math.abs(n) >= 1_000_000_000) {
    return `Rp${(n / 1_000_000_000).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} M`;
  }
  if (Math.abs(n) >= 1_000_000) {
    return `Rp${(n / 1_000_000).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} jt`;
  }
  return `Rp${Math.round(n).toLocaleString('id-ID')}`;
}

export function hasLocalTargetRegionFilters(filter: TargetRegionsLocalFilter): boolean {
  return (
    filter.selectedAreas.length > 0 ||
    filter.selectedKotaKabs.length > 0 ||
    filter.selectedAccounts.length > 0 ||
    filter.selectedCategories.length > 0 ||
    filter.selectedPeriods.length > 0 ||
    filter.funnelStage !== 'all' ||
    filter.searchQuery.trim().length > 0
  );
}

/**
 * Computes scoped analytics, breakdowns by region/account/category/items, and dynamic insights
 * for the five target West Java areas (Sukabumi, Purwakarta, Subang, Indramayu, Cirebon).
 */
export function computeTargetRegionsAnalytics(
  dataset: WorkbookDataset,
  globalFilter: GlobalFilterState,
  localFilter: TargetRegionsLocalFilter,
): TargetRegionsAnalytics {
  const noteByRowKey = new Map<string, FullhomeDetailNote>();
  for (const note of dataset.fullhomeDetailNotes) {
    if (!TARGET_KOTA_SET.has(note.kotaKab)) continue;
    noteByRowKey.set(buildNoteLookupKey(note.fileSumber, note.sheet, note.baris, note.akun), note);
  }

  // Build scoped catalog from all target-region rows
  const catalogAccCounts = new Map<string, number>();
  const catalogCatCounts = new Map<string, number>();
  for (const row of dataset.consolidatedRows) {
    if (!TARGET_KOTA_SET.has(row.kotaKab)) continue;
    catalogAccCounts.set(row.akun, (catalogAccCounts.get(row.akun) ?? 0) + 1);
    catalogCatCounts.set(
      row.kategoriTernormalisasi,
      (catalogCatCounts.get(row.kategoriTernormalisasi) ?? 0) + 1,
    );
  }

  const catalog: TargetRegionsCatalog = {
    areas: TARGET_AREA_DEFINITIONS,
    kotaKabs: [...TARGET_KOTA_KABS],
    accounts: Array.from(catalogAccCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'id'))
      .map(([name]) => name),
    categories: Array.from(catalogCatCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'id'))
      .map(([name]) => name),
    periods: [...OFFICIAL_PERIODS],
  };

  const accountMetaMap = new Map<string, AccountMeta>();
  for (const am of dataset.accountMetas) accountMetaMap.set(am.akun, am);

  const externalRegionConflict = detectExternalRegionConflict(dataset, globalFilter);

  const periodsCombo = combineMultiFilter(globalFilter.periods, localFilter.selectedPeriods);
  const accountsCombo = combineMultiFilter(globalFilter.accounts, localFilter.selectedAccounts);
  const categoriesCombo = combineMultiFilter(globalFilter.categories, localFilter.selectedCategories);

  let effectiveFunnel: FunnelStageFilter = 'all';
  let impossibleFunnel = false;
  if (globalFilter.funnelStage !== 'all' && localFilter.funnelStage !== 'all') {
    if (globalFilter.funnelStage !== localFilter.funnelStage) {
      impossibleFunnel = true;
    } else {
      effectiveFunnel = localFilter.funnelStage;
    }
  } else {
    effectiveFunnel =
      localFilter.funnelStage !== 'all' ? localFilter.funnelStage : globalFilter.funnelStage;
  }

  const selectedAreaSet =
    localFilter.selectedAreas.length > 0 ? new Set(localFilter.selectedAreas) : null;
  const selectedKotaSet =
    localFilter.selectedKotaKabs.length > 0 ? new Set(localFilter.selectedKotaKabs) : null;

  const isRegionAllowed = (kotaKab: string): boolean => {
    const area = KOTA_TO_AREA.get(kotaKab);
    if (!area) return false;
    if (selectedAreaSet && !selectedAreaSet.has(area.id)) return false;
    if (selectedKotaSet && !selectedKotaSet.has(kotaKab)) return false;
    return true;
  };

  const effectiveGlobalFilter: GlobalFilterState = {
    ...globalFilter,
    periods: periodsCombo.values,
    accounts: accountsCombo.values,
    categories: categoriesCombo.values,
    funnelStage: effectiveFunnel,
  };

  const impossibleFilter =
    Boolean(externalRegionConflict) ||
    periodsCombo.impossible ||
    accountsCombo.impossible ||
    categoriesCombo.impossible ||
    impossibleFunnel;

  const queryNorm = localFilter.searchQuery.trim().toLowerCase();

  interface RegionAccumulator {
    id: string;
    areaId: TargetAreaId;
    label: string;
    sublabel: string;
    kotaKabs: string[];
    matchedRows: number;
    carryOverRows: number;
    konsul: number;
    uniqueK: Set<string>;
    survey: number;
    deal: number;
    dealBerNominal: number;
    omzetNet: number;
    kecComplete: number;
    accKonsul: Map<string, number>;
    accAll: Map<string, number>;
    catKonsul: Map<string, number>;
    catAll: Map<string, number>;
    accountsSet: Set<string>;
    categoriesSet: Set<string>;
  }

  const createRegionAcc = (
    id: string,
    areaId: TargetAreaId,
    label: string,
    sublabel: string,
    kotaKabs: string[],
  ): RegionAccumulator => ({
    id,
    areaId,
    label,
    sublabel,
    kotaKabs,
    matchedRows: 0,
    carryOverRows: 0,
    konsul: 0,
    uniqueK: new Set<string>(),
    survey: 0,
    deal: 0,
    dealBerNominal: 0,
    omzetNet: 0,
    kecComplete: 0,
    accKonsul: new Map(),
    accAll: new Map(),
    catKonsul: new Map(),
    catAll: new Map(),
    accountsSet: new Set(),
    categoriesSet: new Set(),
  });

  const regionAccMap = new Map<string, RegionAccumulator>();
  if (localFilter.areaGrouping === '5_areas') {
    for (const area of TARGET_AREA_DEFINITIONS) {
      if (selectedAreaSet && !selectedAreaSet.has(area.id)) continue;
      const activeKotas = area.kotaKabs.filter((k) => !selectedKotaSet || selectedKotaSet.has(k));
      if (activeKotas.length === 0) continue;
      regionAccMap.set(
        area.id,
        createRegionAcc(area.id, area.id, area.label, area.sublabel, activeKotas),
      );
    }
  } else {
    for (const area of TARGET_AREA_DEFINITIONS) {
      if (selectedAreaSet && !selectedAreaSet.has(area.id)) continue;
      for (const kota of area.kotaKabs) {
        if (selectedKotaSet && !selectedKotaSet.has(kota)) continue;
        regionAccMap.set(kota, createRegionAcc(kota, area.id, kota, area.label, [kota]));
      }
    }
  }

  interface AccountAccumulator {
    akun: string;
    grupSet: Set<string>;
    matchedRows: number;
    konsul: number;
    uniqueK: Set<string>;
    survey: number;
    deal: number;
    dealBerNominal: number;
    omzetNet: number;
    regionKonsul: Map<string, number>;
    regionAll: Map<string, number>;
    catKonsul: Map<string, number>;
    catAll: Map<string, number>;
    categoriesSet: Set<string>;
    byRegion: Record<string, TargetAccountRegionCell>;
  }
  const accMap = new Map<string, AccountAccumulator>();

  interface CategoryAccumulator {
    kategori: string;
    matchedRows: number;
    konsul: number;
    survey: number;
    deal: number;
    dealBerNominal: number;
    omzetNet: number;
    regionKonsul: Map<string, number>;
    regionAll: Map<string, number>;
    accKonsul: Map<string, number>;
    accAll: Map<string, number>;
    variants: Map<string, { konsul: number; deal: number; matchedRows: number }>;
    itemNotesCount: number;
  }
  const catMap = new Map<string, CategoryAccumulator>();

  let totalKonsul = 0;
  let totalSurvey = 0;
  let totalDeal = 0;
  let totalDealNominal = 0;
  let totalOmzet = 0;
  let totalCarryOver = 0;
  let kecComplete = 0;
  let missingKecamatanCount = 0;
  const uniqueK = new Set<string>();
  const rows: TargetLeadRow[] = [];
  const matchedNotes: FullhomeDetailNote[] = [];

  if (!impossibleFilter) {
    for (const row of dataset.consolidatedRows) {
      if (!TARGET_KOTA_SET.has(row.kotaKab) || !isRegionAllowed(row.kotaKab)) continue;

      const contrib = getRowStageContribution(row, effectiveGlobalFilter);
      if (!contrib.includeRow) continue;

      const area = KOTA_TO_AREA.get(row.kotaKab)!;
      const note =
        noteByRowKey.get(buildNoteLookupKey(row.fileSumber, row.sheet, row.baris, row.akun)) ??
        null;

      if (queryNorm) {
        const hay = `${area.label} ${row.kotaKab} ${row.kecamatan} ${row.akun} ${row.akunAsli} ${row.grupAsal} ${row.kategoriTernormalisasi} ${row.kategoriAsli} ${row.statusSumber} ${note?.keteranganItem ?? ''}`.toLowerCase();
        if (!hay.includes(queryNorm)) continue;
      }

      if (note) matchedNotes.push(note);

      const regionKey = localFilter.areaGrouping === '5_areas' ? area.id : row.kotaKab;
      const regionLabel = localFilter.areaGrouping === '5_areas' ? area.label : row.kotaKab;

      rows.push({
        row,
        areaId: area.id,
        areaLabel: area.label,
        contribKonsul: contrib.konsul,
        contribSurvey: contrib.survey,
        contribDeal: contrib.deal,
        contribOmzet: contrib.omzet,
        keteranganItem: note?.keteranganItem ?? null,
        jenisKandidat: note?.jenisKandidat ?? row.kandidatFullhome ?? null,
      });

      if (contrib.konsul) {
        totalKonsul += 1;
        uniqueK.add(row.kunciDedup);
        if (row.kecamatan !== MISSING_REGION_LABEL) kecComplete += 1;
        else missingKecamatanCount += 1;
      } else {
        totalCarryOver += 1;
      }
      if (contrib.survey) totalSurvey += 1;
      if (contrib.deal) {
        totalDeal += 1;
        totalOmzet += contrib.omzet;
        if (contrib.dealNominal) totalDealNominal += 1;
      }

      // Region accumulation
      const regAcc = regionAccMap.get(regionKey);
      if (regAcc) {
        regAcc.matchedRows += 1;
        if (!contrib.konsul) regAcc.carryOverRows += 1;
        regAcc.accountsSet.add(row.akun);
        regAcc.categoriesSet.add(row.kategoriTernormalisasi);
        regAcc.accAll.set(row.akun, (regAcc.accAll.get(row.akun) ?? 0) + 1);
        regAcc.catAll.set(
          row.kategoriTernormalisasi,
          (regAcc.catAll.get(row.kategoriTernormalisasi) ?? 0) + 1,
        );
        if (contrib.konsul) {
          regAcc.konsul += 1;
          regAcc.uniqueK.add(row.kunciDedup);
          if (row.kecamatan !== MISSING_REGION_LABEL) regAcc.kecComplete += 1;
          regAcc.accKonsul.set(row.akun, (regAcc.accKonsul.get(row.akun) ?? 0) + 1);
          regAcc.catKonsul.set(
            row.kategoriTernormalisasi,
            (regAcc.catKonsul.get(row.kategoriTernormalisasi) ?? 0) + 1,
          );
        }
        if (contrib.survey) regAcc.survey += 1;
        if (contrib.deal) {
          regAcc.deal += 1;
          regAcc.omzetNet += contrib.omzet;
          if (contrib.dealNominal) regAcc.dealBerNominal += 1;
        }
      }

      // Account accumulation
      let accEntry = accMap.get(row.akun);
      if (!accEntry) {
        accEntry = {
          akun: row.akun,
          grupSet: new Set(),
          matchedRows: 0,
          konsul: 0,
          uniqueK: new Set(),
          survey: 0,
          deal: 0,
          dealBerNominal: 0,
          omzetNet: 0,
          regionKonsul: new Map(),
          regionAll: new Map(),
          catKonsul: new Map(),
          catAll: new Map(),
          categoriesSet: new Set(),
          byRegion: {},
        };
        accMap.set(row.akun, accEntry);
      }
      accEntry.grupSet.add(row.grupAsal);
      accEntry.matchedRows += 1;
      accEntry.categoriesSet.add(row.kategoriTernormalisasi);
      accEntry.regionAll.set(regionLabel, (accEntry.regionAll.get(regionLabel) ?? 0) + 1);
      accEntry.catAll.set(
        row.kategoriTernormalisasi,
        (accEntry.catAll.get(row.kategoriTernormalisasi) ?? 0) + 1,
      );
      if (!accEntry.byRegion[regionKey]) {
        accEntry.byRegion[regionKey] = { konsul: 0, survey: 0, deal: 0, omzetNet: 0 };
      }
      const cell = accEntry.byRegion[regionKey]!;
      if (contrib.konsul) {
        accEntry.konsul += 1;
        accEntry.uniqueK.add(row.kunciDedup);
        accEntry.regionKonsul.set(regionLabel, (accEntry.regionKonsul.get(regionLabel) ?? 0) + 1);
        accEntry.catKonsul.set(
          row.kategoriTernormalisasi,
          (accEntry.catKonsul.get(row.kategoriTernormalisasi) ?? 0) + 1,
        );
        cell.konsul += 1;
      }
      if (contrib.survey) {
        accEntry.survey += 1;
        cell.survey += 1;
      }
      if (contrib.deal) {
        accEntry.deal += 1;
        accEntry.omzetNet += contrib.omzet;
        if (contrib.dealNominal) accEntry.dealBerNominal += 1;
        cell.deal += 1;
        cell.omzetNet += contrib.omzet;
      }

      // Category accumulation
      let catEntry = catMap.get(row.kategoriTernormalisasi);
      if (!catEntry) {
        catEntry = {
          kategori: row.kategoriTernormalisasi,
          matchedRows: 0,
          konsul: 0,
          survey: 0,
          deal: 0,
          dealBerNominal: 0,
          omzetNet: 0,
          regionKonsul: new Map(),
          regionAll: new Map(),
          accKonsul: new Map(),
          accAll: new Map(),
          variants: new Map(),
          itemNotesCount: 0,
        };
        catMap.set(row.kategoriTernormalisasi, catEntry);
      }
      catEntry.matchedRows += 1;
      if (note?.keteranganItem) catEntry.itemNotesCount += 1;
      catEntry.regionAll.set(regionLabel, (catEntry.regionAll.get(regionLabel) ?? 0) + 1);
      catEntry.accAll.set(row.akun, (catEntry.accAll.get(row.akun) ?? 0) + 1);
      const variantRec = catEntry.variants.get(row.kategoriAsli) ?? {
        konsul: 0,
        deal: 0,
        matchedRows: 0,
      };
      variantRec.matchedRows += 1;
      if (contrib.konsul) {
        catEntry.konsul += 1;
        variantRec.konsul += 1;
        catEntry.regionKonsul.set(regionLabel, (catEntry.regionKonsul.get(regionLabel) ?? 0) + 1);
        catEntry.accKonsul.set(row.akun, (catEntry.accKonsul.get(row.akun) ?? 0) + 1);
      }
      if (contrib.survey) catEntry.survey += 1;
      if (contrib.deal) {
        catEntry.deal += 1;
        variantRec.deal += 1;
        catEntry.omzetNet += contrib.omzet;
        if (contrib.dealNominal) catEntry.dealBerNominal += 1;
      }
      catEntry.variants.set(row.kategoriAsli, variantRec);
    }
  }

  const regionMetrics: TargetRegionSummary[] = Array.from(regionAccMap.values()).map((r) => ({
    id: r.id,
    areaId: r.areaId,
    label: r.label,
    sublabel: r.sublabel,
    kotaKabs: r.kotaKabs,
    matchedRows: r.matchedRows,
    carryOverRows: r.carryOverRows,
    konsul: r.konsul,
    uniqueKonsul: r.uniqueK.size,
    survey: r.survey,
    deal: r.deal,
    dealBerNominal: r.dealBerNominal,
    omzetNet: r.omzetNet,
    ticketSize: safeDiv(r.omzetNet, r.dealBerNominal),
    surveyPerKonsul: safeDiv(r.survey, r.konsul),
    dealPerKonsul: safeDiv(r.deal, r.konsul),
    dealPerSurvey: safeDiv(r.deal, r.survey),
    sampleStatus: r.konsul < SMALL_SAMPLE_THRESHOLD ? 'Sampel Kecil' : 'Volume Layak',
    kecamatanCompleteness: safeDiv(r.kecComplete, r.konsul),
    activeAccountsCount: r.accountsSet.size,
    activeCategoriesCount: r.categoriesSet.size,
    topAkun: topCountKeyPreferNonZero(r.accKonsul, r.accAll),
    topKategori: topCountKeyPreferNonZero(r.catKonsul, r.catAll),
  }));

  const accountMetrics: TargetAccountSummary[] = Array.from(accMap.values())
    .map((a) => ({
      akun: a.akun,
      grupAsalGabungan:
        accountMetaMap.get(a.akun)?.grupAsalGabungan ??
        Array.from(a.grupSet).sort((x, y) => x.localeCompare(y, 'id')).join(', '),
      matchedRows: a.matchedRows,
      konsul: a.konsul,
      uniqueKonsul: a.uniqueK.size,
      survey: a.survey,
      deal: a.deal,
      dealBerNominal: a.dealBerNominal,
      omzetNet: a.omzetNet,
      ticketSize: safeDiv(a.omzetNet, a.dealBerNominal),
      surveyPerKonsul: safeDiv(a.survey, a.konsul),
      dealPerKonsul: safeDiv(a.deal, a.konsul),
      dealPerSurvey: safeDiv(a.deal, a.survey),
      dominantRegion: topCountKeyPreferNonZero(a.regionKonsul, a.regionAll),
      topCategory: topCountKeyPreferNonZero(a.catKonsul, a.catAll),
      regionsCount: a.regionAll.size,
      categoriesCount: a.categoriesSet.size,
      byRegion: a.byRegion,
    }))
    .sort(
      (a, b) =>
        b.konsul - a.konsul ||
        b.deal - a.deal ||
        b.omzetNet - a.omzetNet ||
        a.akun.localeCompare(b.akun, 'id'),
    );

  const categoryMetrics: TargetCategorySummary[] = Array.from(catMap.values())
    .map((c) => ({
      kategori: c.kategori,
      matchedRows: c.matchedRows,
      konsul: c.konsul,
      shareKonsul: safeDiv(c.konsul, totalKonsul),
      survey: c.survey,
      deal: c.deal,
      dealBerNominal: c.dealBerNominal,
      omzetNet: c.omzetNet,
      shareOmzet: safeDiv(c.omzetNet, totalOmzet),
      ticketSize: safeDiv(c.omzetNet, c.dealBerNominal),
      surveyPerKonsul: safeDiv(c.survey, c.konsul),
      dealPerKonsul: safeDiv(c.deal, c.konsul),
      dealPerSurvey: safeDiv(c.deal, c.survey),
      topRegion: topCountKeyPreferNonZero(c.regionKonsul, c.regionAll),
      topAkun: topCountKeyPreferNonZero(c.accKonsul, c.accAll),
      rawVariants: Array.from(c.variants.entries())
        .map(([label, stats]) => ({ label, ...stats }))
        .sort((a, b) => b.matchedRows - a.matchedRows || a.label.localeCompare(b.label, 'id')),
      itemNotesCount: c.itemNotesCount,
    }))
    .sort(
      (a, b) =>
        b.konsul - a.konsul ||
        b.deal - a.deal ||
        b.omzetNet - a.omzetNet ||
        a.kategori.localeCompare(b.kategori, 'id'),
    );

  const summary: TargetRegionsSummaryMetrics = {
    konsul: totalKonsul,
    uniqueKonsul: uniqueK.size,
    matchedRowsCount: rows.length,
    carryOverRowsCount: totalCarryOver,
    survey: totalSurvey,
    deal: totalDeal,
    dealBerNominal: totalDealNominal,
    omzetNet: totalOmzet,
    surveyPerKonsul: safeDiv(totalSurvey, totalKonsul),
    dealPerKonsul: safeDiv(totalDeal, totalKonsul),
    dealPerSurvey: safeDiv(totalDeal, totalSurvey),
    ticketSize: safeDiv(totalOmzet, totalDealNominal),
    activeRegionsCount: regionMetrics.filter((r) => r.matchedRows > 0).length,
    activeAccountsCount: accountMetrics.length,
    activeCategoriesCount: categoryMetrics.length,
    kecamatanCompleteness: safeDiv(kecComplete, totalKonsul),
    missingKecamatanCount,
  };

  // Sort detail rows: Deal first, then Survey, then Konsul, newest period first
  rows.sort((a, b) => {
    const rank = (x: TargetLeadRow) => (x.contribDeal ? 3 : x.contribSurvey ? 2 : 1);
    const diff = rank(b) - rank(a);
    if (diff !== 0) return diff;
    const pa = a.row.periodeDeal ?? a.row.periodeSurvey ?? a.row.periodeKonsul ?? '';
    const pb = b.row.periodeDeal ?? b.row.periodeSurvey ?? b.row.periodeKonsul ?? '';
    return pb.localeCompare(pa) || a.row.id - b.row.id;
  });

  const insights = synthesizeTargetInsights({
    summary,
    regionMetrics,
    accountMetrics,
    categoryMetrics,
    itemNotes: matchedNotes,
    areaGrouping: localFilter.areaGrouping,
  });

  return {
    catalog,
    summary,
    regionMetrics,
    accountMetrics,
    categoryMetrics,
    itemNotes: matchedNotes,
    rows,
    insights,
    externalRegionConflict,
  };
}

function synthesizeTargetInsights(ctx: {
  summary: TargetRegionsSummaryMetrics;
  regionMetrics: TargetRegionSummary[];
  accountMetrics: TargetAccountSummary[];
  categoryMetrics: TargetCategorySummary[];
  itemNotes: FullhomeDetailNote[];
  areaGrouping: AreaGroupingMode;
}): TargetRegionInsight[] {
  const { summary, regionMetrics, accountMetrics, categoryMetrics, itemNotes, areaGrouping } = ctx;
  const activeRegions = regionMetrics.filter((r) => r.matchedRows > 0);
  if (activeRegions.length === 0) {
    return [
      {
        id: 'empty-scope',
        tone: 'info',
        badge: 'Filter Kosong',
        title: 'Tidak ada data yang cocok pada kombinasi filter saat ini',
        detail:
          'Longgarkan filter akun, kategori, bulan, atau reset filter wilayah untuk memunculkan analisis perbandingan Sukabumi, Purwakarta, Subang, Indramayu, dan Cirebon.',
      },
    ];
  }

  const insights: TargetRegionInsight[] = [];
  const byKonsul = [...activeRegions].sort((a, b) => b.konsul - a.konsul || b.deal - a.deal);
  const byDeal = [...activeRegions].sort((a, b) => b.deal - a.deal || b.omzetNet - a.omzetNet);
  const byConv = [...activeRegions]
    .filter((r) => r.konsul > 0)
    .sort((a, b) => (b.dealPerKonsul ?? 0) - (a.dealPerKonsul ?? 0) || b.deal - a.deal);
  const byOmzet = [...activeRegions].sort((a, b) => b.omzetNet - a.omzetNet);

  const topLeadReg = byKonsul[0];
  const topDealReg = byDeal[0];
  const topConvReg = byConv[0];
  const topOmzetReg = byOmzet[0];

  if (topLeadReg && topDealReg) {
    const shareLeads = safeDiv(topLeadReg.konsul, summary.konsul);
    const sameLeader = topLeadReg.id === topDealReg.id;
    insights.push({
      id: 'leader-volume-deal',
      tone: 'positive',
      badge: 'Pemimpin Volume & Deal',
      title: sameLeader
        ? `${topLeadReg.label} memimpin leads (${fmtInt(topLeadReg.konsul)}) sekaligus deal (${fmtInt(topLeadReg.deal)})`
        : `${topLeadReg.label} unggul leads (${fmtInt(topLeadReg.konsul)}), ${topDealReg.label} unggul deal (${fmtInt(topDealReg.deal)})`,
      detail: `${topLeadReg.label} menyumbang ${fmtPct(shareLeads, 1)} dari total leads di cakupan ini (${fmtInt(topLeadReg.survey)} survey · ${fmtInt(topLeadReg.deal)} deal · ${fmtCompactRp(topLeadReg.omzetNet)}).${topOmzetReg && topOmzetReg.omzetNet > 0 ? ` Kontributor omzet tertinggi: ${topOmzetReg.label} (${fmtCompactRp(topOmzetReg.omzetNet)}).` : ''}`,
    });
  }

  if (topConvReg && (topConvReg.dealPerKonsul ?? 0) > 0) {
    const layakConv = [...activeRegions]
      .filter((r) => r.konsul >= SMALL_SAMPLE_THRESHOLD)
      .sort((a, b) => (b.dealPerKonsul ?? 0) - (a.dealPerKonsul ?? 0))[0];
    const focusConv = layakConv && layakConv.id !== topConvReg.id ? topConvReg : topConvReg;
    insights.push({
      id: 'conversion-efficiency',
      tone: focusConv.sampleStatus === 'Sampel Kecil' ? 'info' : 'positive',
      badge: 'Efisiensi Funnel',
      title: `${focusConv.label} mencatat rasio Deal/Konsul tertinggi (${fmtPct(focusConv.dealPerKonsul, 2)})`,
      detail: `Dari ${fmtInt(focusConv.konsul)} konsul, ${fmtInt(focusConv.survey)} mencapai survey (${fmtPct(focusConv.surveyPerKonsul, 1)}) dan ${fmtInt(focusConv.deal)} berujung deal (${fmtPct(focusConv.dealPerSurvey, 1)} Deal/Survey).${focusConv.sampleStatus === 'Sampel Kecil' ? ' Catatan: sampel < 10 konsul sehingga rasio bersifat indikatif.' : ''}`,
    });
  }

  // Detect bottleneck: high volume (>= 20 konsul) with weak deal conversion (< 3%)
  const bottleneck = [...activeRegions]
    .filter((r) => r.konsul >= 20 && (r.dealPerKonsul ?? 0) < 0.03)
    .sort((a, b) => b.konsul - a.konsul)[0];
  const zeroSurveyWithDeal = activeRegions.find((r) => r.deal > 0 && r.survey === 0);
  if (bottleneck) {
    insights.push({
      id: 'funnel-bottleneck',
      tone: 'warning',
      badge: 'Celah Konversi',
      title: `${bottleneck.label} bervolume tinggi (${fmtInt(bottleneck.konsul)} konsul) namun konversi deal rendah (${fmtPct(bottleneck.dealPerKonsul, 2)})`,
      detail: `Hanya ${fmtInt(bottleneck.survey)} leads melaju ke survey (${fmtPct(bottleneck.surveyPerKonsul, 1)}) dan ${fmtInt(bottleneck.deal)} deal (${fmtCompactRp(bottleneck.omzetNet)}).${zeroSurveyWithDeal ? ` Selain itu, ${zeroSurveyWithDeal.label} mencatat ${fmtInt(zeroSurveyWithDeal.deal)} deal dengan 0 survey tercatat pada kolom tanggal survey.` : ' Perlu evaluasi follow-up tim lapangan/closing di area ini.'}`,
    });
  } else if (zeroSurveyWithDeal) {
    insights.push({
      id: 'zero-survey-gap',
      tone: 'warning',
      badge: 'Celah Pencatatan Survey',
      title: `${zeroSurveyWithDeal.label} mencatat ${fmtInt(zeroSurveyWithDeal.deal)} deal tanpa tanggal survey`,
      detail: `Dari ${fmtInt(zeroSurveyWithDeal.konsul)} konsul di ${zeroSurveyWithDeal.label}, tercatat 0 aktivitas survey meskipun sudah ada transaksi deal (${fmtCompactRp(zeroSurveyWithDeal.omzetNet)}).`,
    });
  }

  const topAccKonsul = accountMetrics[0];
  const topAccOmzet = [...accountMetrics].sort((a, b) => b.omzetNet - a.omzetNet)[0];
  if (topAccKonsul) {
    const topAccShare = safeDiv(topAccKonsul.konsul, summary.konsul);
    const localSpecialist = [...accountMetrics]
      .filter((a) => a.konsul >= 8 && a.regionsCount <= 2)
      .sort((a, b) => b.konsul - a.konsul)[0];
    insights.push({
      id: 'account-concentration',
      tone: 'info',
      badge: 'Peran Akun',
      title: `${topAccKonsul.akun} paling aktif (${fmtInt(topAccKonsul.konsul)} leads · ${fmtPct(topAccShare, 1)})`,
      detail: [
        `Beroperasi di ${fmtInt(topAccKonsul.regionsCount)} ${areaGrouping === '5_areas' ? 'area' : 'kota/kab'} (dominan ${topAccKonsul.dominantRegion}, ${fmtInt(topAccKonsul.deal)} deal).`,
        topAccOmzet && topAccOmzet.omzetNet > 0 && topAccOmzet.akun !== topAccKonsul.akun
          ? `Omzet terbesar dipegang ${topAccOmzet.akun} (${fmtCompactRp(topAccOmzet.omzetNet)} dari ${fmtInt(topAccOmzet.deal)} deal).`
          : null,
        localSpecialist && localSpecialist.akun !== topAccKonsul.akun
          ? `Spesialis lokal menonjol: ${localSpecialist.akun} terfokus di ${localSpecialist.dominantRegion} (${fmtInt(localSpecialist.konsul)} konsul).`
          : null,
      ]
        .filter(Boolean)
        .join(' '),
    });
  }

  const topCat = categoryMetrics[0];
  const topCatOmzet = [...categoryMetrics].sort((a, b) => b.omzetNet - a.omzetNet)[0];
  if (topCat) {
    const fhNotesCount = itemNotes.filter((n) => n.keteranganItem).length;
    insights.push({
      id: 'category-item-mix',
      tone: 'info',
      badge: 'Kebutuhan & Data',
      title: `${topCat.kategori} mendominasi permintaan (${fmtInt(topCat.konsul)} leads · ${fmtPct(topCat.shareKonsul, 1)})`,
      detail: [
        topCatOmzet && topCatOmzet.omzetNet > 0
          ? `Penyumbang omzet tertinggi: ${topCatOmzet.kategori} (${fmtCompactRp(topCatOmzet.omzetNet)} · ${fmtPct(topCatOmzet.shareOmzet, 1)}).`
          : null,
        fhNotesCount > 0
          ? `Terdapat ${fmtInt(fhNotesCount)} rincian item paket Fullhome/multi-ruang.`
          : null,
        `Kelengkapan kecamatan ${fmtPct(summary.kecamatanCompleteness, 1)}${summary.carryOverRowsCount > 0 ? ` · ${fmtInt(summary.carryOverRowsCount)} baris carry-over konsul 2025 yang survey/deal di 2026.` : '.'}`,
      ]
        .filter(Boolean)
        .join(' '),
    });
  }

  return insights;
}
