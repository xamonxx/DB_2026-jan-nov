import {
  OFFICIAL_PERIODS,
  PERIOD_LABELS,
  PERIOD_SHORT_LABELS,
} from '@/lib/formatters';
import {
  MISSING_REGION_LABEL,
  SMALL_SAMPLE_THRESHOLD,
  type AccountMeta,
  type CategoryMeta,
  type ConsolidatedRow,
  type PeriodBasis,
  type WorkbookDataset,
} from './schemas';

export type FullhomeFilterMode =
  | 'all'
  | 'fullhome_all'
  | 'full_home'
  | 'semi_full_home'
  | 'multi_room'
  | 'non_fullhome';

export type FunnelStageFilter = 'all' | 'konsul_only' | 'survey_reached' | 'deal_reached';

export interface GlobalFilterState {
  periodBasis: PeriodBasis;
  periods: string[];
  groups: string[];
  accounts: string[];
  provinsi: string | null;
  kotaKab: string | null;
  kecamatan: string | null;
  categories: string[];
  fullhomeFilter: FullhomeFilterMode;
  funnelStage: FunnelStageFilter;
}

export const DEFAULT_GLOBAL_FILTER: GlobalFilterState = {
  periodBasis: 'official_stage',
  periods: [],
  groups: [],
  accounts: [],
  provinsi: null,
  kotaKab: null,
  kecamatan: null,
  categories: [],
  fullhomeFilter: 'all',
  funnelStage: 'all',
};

export interface SummaryMetrics {
  konsul: number;
  survey: number;
  deal: number;
  uniqueKonsul: number;
  uniqueSurvey: number;
  uniqueDeal: number;
  omzetNet: number;
  dealBerNominal: number;
  rekapSaldoDeals: number;
  rekapSaldoOmzet: number;
  surveyPerKonsul: number | null;
  dealPerKonsul: number | null;
  dealPerSurvey: number | null;
  ticketSize: number | null;
  kecamatanCompleteCount: number;
  kecamatanCompleteness: number | null;
  missingProvinsiCount: number;
  missingKecamatanCount: number;
  matchedRowsCount: number;
}

export interface MonthlyPoint {
  periode: string;
  bulan: string;
  shortLabel: string;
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
  kecamatanCompleteness: number | null;
  momKonsulPct: number | null;
  momDealPct: number | null;
  momOmzetPct: number | null;
  topKotaKab: string;
  topAkun: string;
  topKategori: string;
  fileSumberKonsul: string;
}

export interface RegionMetric {
  key: string;
  level: 'provinsi' | 'kotaKab' | 'kecamatan';
  provinsi: string;
  kotaKab: string;
  kecamatan: string;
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
  topKategori: string;
  topAkun: string;
}

export interface AccountMetric {
  akun: string;
  grupAsalGabungan: string;
  variasiNamaAsli: string;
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
  kecamatanCompleteness: number | null;
  bulanKonsulTertinggi: string;
  kategoriTeratas: string;
  monthlyKonsul: number[];
  monthlySurvey: number[];
  monthlyDeal: number[];
  monthlyOmzet: number[];
}

export interface CategoryMetric {
  kategori: string;
  variasiLabelAsli: string;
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
  topKotaKabSummary: string;
  topAkunSummary: string;
  topCities: Array<{ name: string; konsul: number; deal: number; omzetNet: number }>;
  topAccounts: Array<{ name: string; konsul: number; deal: number; omzetNet: number }>;
}

export interface FullhomeSegmentComparison {
  segment: 'Kandidat Fullhome' | 'Non-Fullhome';
  konsul: number;
  shareKonsul: number | null;
  survey: number;
  deal: number;
  dealBerNominal: number;
  omzetNet: number;
  shareOmzet: number | null;
  ticketSize: number | null;
  dealPerKonsul: number | null;
  dealPerSurvey: number | null;
}

export interface FullhomeAnalytics {
  totalKonsul: number;
  totalDeal: number;
  dealBerNominal: number;
  totalOmzet: number;
  ticketSize: number | null;
  shareKonsulTotal: number | null;
  shareOmzetTotal: number | null;
  byClassification: Array<{
    jenis: string;
    konsul: number;
    share: number | null;
    survey: number;
    deal: number;
    omzetNet: number;
    ticketSize: number | null;
  }>;
  comparison: FullhomeSegmentComparison[];
  monthlyTrend: Array<{
    periode: string;
    shortLabel: string;
    bulan: string;
    konsul: number;
    deal: number;
    omzetNet: number;
  }>;
  topProvinsi: RegionMetric[];
  topKotaKab: RegionMetric[];
  topKecamatan: RegionMetric[];
  topAccounts: AccountMetric[];
  matchingRows: ConsolidatedRow[];
}

export interface BusinessQuestionAnswer {
  id: string;
  title: string;
  headline: string;
  detail: string;
  targetRoute: 'regional' | 'accounts' | 'categories' | 'fullhome';
}

export interface DashboardAnalytics {
  summary: SummaryMetrics;
  monthlySeries: MonthlyPoint[];
  provinsiMetrics: RegionMetric[];
  kotaMetrics: RegionMetric[];
  kecamatanMetrics: RegionMetric[];
  accountMetrics: AccountMetric[];
  categoryMetrics: CategoryMetric[];
  fullhome: FullhomeAnalytics;
  directInsights: BusinessQuestionAnswer[];
  matchingRows: ConsolidatedRow[];
}

export interface FilterOptionsCatalog {
  periods: string[];
  groups: string[];
  accounts: string[];
  provinsi: string[];
  kotaByProvinsi: Map<string, string[]>;
  kecamatanByKota: Map<string, string[]>;
  allKota: string[];
  allKecamatan: string[];
  categories: string[];
}

const OFFICIAL_PERIOD_SET = new Set(OFFICIAL_PERIODS);

export function hasActiveFilters(filter: GlobalFilterState): boolean {
  return (
    filter.periodBasis !== 'official_stage' ||
    filter.periods.length > 0 ||
    filter.groups.length > 0 ||
    filter.accounts.length > 0 ||
    filter.provinsi !== null ||
    filter.kotaKab !== null ||
    filter.kecamatan !== null ||
    filter.categories.length > 0 ||
    filter.fullhomeFilter !== 'all' ||
    filter.funnelStage !== 'all'
  );
}

export function buildFilterCatalog(dataset: WorkbookDataset): FilterOptionsCatalog {
  const groups = new Set<string>();
  const accounts = new Set<string>();
  const provinsi = new Set<string>();
  const allKota = new Set<string>();
  const allKecamatan = new Set<string>();
  const categories = new Set<string>();
  const kotaByProvinsi = new Map<string, Set<string>>();
  const kecamatanByKota = new Map<string, Set<string>>();

  for (const r of dataset.consolidatedRows) {
    groups.add(r.grupAsal);
    accounts.add(r.akun);
    provinsi.add(r.provinsi);
    allKota.add(r.kotaKab);
    allKecamatan.add(r.kecamatan);
    categories.add(r.kategoriTernormalisasi);

    if (!kotaByProvinsi.has(r.provinsi)) kotaByProvinsi.set(r.provinsi, new Set());
    kotaByProvinsi.get(r.provinsi)!.add(r.kotaKab);

    const pkKey = `${r.provinsi}||${r.kotaKab}`;
    if (!kecamatanByKota.has(pkKey)) kecamatanByKota.set(pkKey, new Set());
    kecamatanByKota.get(pkKey)!.add(r.kecamatan);
  }

  const sortAlpha = (a: string, b: string) => {
    if (a === MISSING_REGION_LABEL) return 1;
    if (b === MISSING_REGION_LABEL) return -1;
    return a.localeCompare(b, 'id');
  };

  const kotaMap = new Map<string, string[]>();
  for (const [k, set] of kotaByProvinsi.entries()) {
    kotaMap.set(k, Array.from(set).sort(sortAlpha));
  }

  const kecMap = new Map<string, string[]>();
  for (const [k, set] of kecamatanByKota.entries()) {
    kecMap.set(k, Array.from(set).sort(sortAlpha));
  }

  return {
    periods: [...OFFICIAL_PERIODS],
    groups: Array.from(groups).sort(sortAlpha),
    accounts: Array.from(accounts).sort(sortAlpha),
    provinsi: Array.from(provinsi).sort(sortAlpha),
    kotaByProvinsi: kotaMap,
    kecamatanByKota: kecMap,
    allKota: Array.from(allKota).sort(sortAlpha),
    allKecamatan: Array.from(allKecamatan).sort(sortAlpha),
    categories: Array.from(categories).sort(sortAlpha),
  };
}

interface StageContribution {
  includeRow: boolean;
  konsul: boolean;
  survey: boolean;
  deal: boolean;
  omzet: number;
  dealNominal: boolean;
  konsulPeriod: string | null;
  surveyPeriod: string | null;
  dealPeriod: string | null;
}

function matchesDimensionFilters(row: ConsolidatedRow, filter: GlobalFilterState): boolean {
  if (filter.groups.length > 0 && !filter.groups.includes(row.grupAsal)) return false;
  if (filter.accounts.length > 0 && !filter.accounts.includes(row.akun)) return false;
  if (filter.provinsi !== null && row.provinsi !== filter.provinsi) return false;
  if (filter.kotaKab !== null && row.kotaKab !== filter.kotaKab) return false;
  if (filter.kecamatan !== null && row.kecamatan !== filter.kecamatan) return false;
  if (filter.categories.length > 0 && !filter.categories.includes(row.kategoriTernormalisasi)) {
    return false;
  }

  switch (filter.fullhomeFilter) {
    case 'fullhome_all':
      if (row.kandidatFullhome === null) return false;
      break;
    case 'full_home':
      if (row.kandidatFullhome !== 'Full Home (label eksplisit)') return false;
      break;
    case 'semi_full_home':
      if (row.kandidatFullhome !== 'Semi Full Home (label eksplisit)') return false;
      break;
    case 'multi_room':
      if (row.kandidatFullhome !== 'Paket Multi-Ruangan (>=3 ruang/item)') return false;
      break;
    case 'non_fullhome':
      if (row.kandidatFullhome !== null) return false;
      break;
  }

  switch (filter.funnelStage) {
    case 'konsul_only':
      if (!(row.hitungKonsul && !row.hitungSurvey && !row.hitungDeal)) return false;
      break;
    case 'survey_reached':
      if (!row.hitungSurvey) return false;
      break;
    case 'deal_reached':
      if (!row.hitungDeal) return false;
      break;
  }

  return true;
}

export function getRowStageContribution(
  row: ConsolidatedRow,
  filter: GlobalFilterState,
): StageContribution {
  if (!matchesDimensionFilters(row, filter)) {
    return {
      includeRow: false,
      konsul: false,
      survey: false,
      deal: false,
      omzet: 0,
      dealNominal: false,
      konsulPeriod: null,
      surveyPeriod: null,
      dealPeriod: null,
    };
  }

  const periodSet = filter.periods.length > 0 ? new Set(filter.periods) : null;

  if (filter.periodBasis === 'official_stage') {
    const k =
      row.hitungKonsul &&
      (!periodSet || (row.periodeKonsul !== null && periodSet.has(row.periodeKonsul)));
    const s =
      row.hitungSurvey &&
      (!periodSet || (row.periodeSurvey !== null && periodSet.has(row.periodeSurvey)));
    const d =
      row.hitungDeal &&
      (!periodSet || (row.periodeDeal !== null && periodSet.has(row.periodeDeal)));

    const includeRow = k || s || d;
    const hasNominal = d && row.hargaJualNet !== null && row.hargaJualNet > 0;
    return {
      includeRow,
      konsul: k,
      survey: s,
      deal: d,
      omzet: d && row.hargaJualNet !== null ? row.hargaJualNet : 0,
      dealNominal: hasNominal,
      konsulPeriod: k ? row.periodeKonsul : null,
      surveyPeriod: s ? row.periodeSurvey : null,
      dealPeriod: d ? row.periodeDeal : null,
    };
  }

  // Cohort modes filter the entire row by one chosen official period column
  const targetPeriods = periodSet ?? OFFICIAL_PERIOD_SET;
  let cohortMatch = false;
  if (filter.periodBasis === 'periode_konsul') {
    cohortMatch =
      row.hitungKonsul && row.periodeKonsul !== null && targetPeriods.has(row.periodeKonsul);
  } else if (filter.periodBasis === 'periode_survey') {
    cohortMatch =
      row.hitungSurvey && row.periodeSurvey !== null && targetPeriods.has(row.periodeSurvey);
  } else if (filter.periodBasis === 'periode_deal') {
    cohortMatch = row.hitungDeal && row.periodeDeal !== null && targetPeriods.has(row.periodeDeal);
  }

  if (!cohortMatch) {
    return {
      includeRow: false,
      konsul: false,
      survey: false,
      deal: false,
      omzet: 0,
      dealNominal: false,
      konsulPeriod: null,
      surveyPeriod: null,
      dealPeriod: null,
    };
  }

  const k = row.hitungKonsul;
  const s = row.hitungSurvey;
  const d = row.hitungDeal;
  const cohortPeriod =
    filter.periodBasis === 'periode_konsul'
      ? row.periodeKonsul
      : filter.periodBasis === 'periode_survey'
        ? row.periodeSurvey
        : row.periodeDeal;

  return {
    includeRow: true,
    konsul: k,
    survey: s,
    deal: d,
    omzet: d && row.hargaJualNet !== null ? row.hargaJualNet : 0,
    dealNominal: d && row.hargaJualNet !== null && row.hargaJualNet > 0,
    konsulPeriod: k ? cohortPeriod : null,
    surveyPeriod: s ? cohortPeriod : null,
    dealPeriod: d ? cohortPeriod : null,
  };
}

function safeDiv(num: number, den: number): number | null {
  return den > 0 ? num / den : null;
}

interface MutableAggBucket {
  konsul: number;
  survey: number;
  deal: number;
  dealBerNominal: number;
  omzetNet: number;
  kecComplete: number;
  uniqueK: Set<string>;
  categories?: Map<string, number>;
  accounts?: Map<string, number>;
}

function createBucket(trackBreakdown = false): MutableAggBucket {
  return {
    konsul: 0,
    survey: 0,
    deal: 0,
    dealBerNominal: 0,
    omzetNet: 0,
    kecComplete: 0,
    uniqueK: new Set<string>(),
    categories: trackBreakdown ? new Map() : undefined,
    accounts: trackBreakdown ? new Map() : undefined,
  };
}

function addToBucket(
  b: MutableAggBucket,
  row: ConsolidatedRow,
  contrib: StageContribution,
): void {
  if (contrib.konsul) {
    b.konsul += 1;
    b.uniqueK.add(row.kunciDedup);
    if (row.kecamatan !== MISSING_REGION_LABEL) b.kecComplete += 1;
    if (b.categories) {
      b.categories.set(
        row.kategoriTernormalisasi,
        (b.categories.get(row.kategoriTernormalisasi) ?? 0) + 1,
      );
    }
    if (b.accounts) {
      b.accounts.set(row.akun, (b.accounts.get(row.akun) ?? 0) + 1);
    }
  }
  if (contrib.survey) b.survey += 1;
  if (contrib.deal) {
    b.deal += 1;
    b.omzetNet += contrib.omzet;
    if (contrib.dealNominal) b.dealBerNominal += 1;
  }
}

function topMapKey(map: Map<string, number> | undefined): string {
  if (!map || map.size === 0) return '-';
  let bestKey = '-';
  let bestVal = -1;
  for (const [k, v] of map.entries()) {
    if (v > bestVal) {
      bestVal = v;
      bestKey = k;
    }
  }
  return bestKey;
}

function toRegionMetric(
  key: string,
  level: 'provinsi' | 'kotaKab' | 'kecamatan',
  provinsi: string,
  kotaKab: string,
  kecamatan: string,
  b: MutableAggBucket,
): RegionMetric {
  return {
    key,
    level,
    provinsi,
    kotaKab,
    kecamatan,
    konsul: b.konsul,
    uniqueKonsul: b.uniqueK.size,
    survey: b.survey,
    deal: b.deal,
    dealBerNominal: b.dealBerNominal,
    omzetNet: b.omzetNet,
    ticketSize: safeDiv(b.omzetNet, b.dealBerNominal),
    surveyPerKonsul: safeDiv(b.survey, b.konsul),
    dealPerKonsul: safeDiv(b.deal, b.konsul),
    dealPerSurvey: safeDiv(b.deal, b.survey),
    sampleStatus: b.konsul < SMALL_SAMPLE_THRESHOLD ? 'Sampel Kecil' : 'Volume Layak',
    kecamatanCompleteness: safeDiv(b.kecComplete, b.konsul),
    topKategori: topMapKey(b.categories),
    topAkun: topMapKey(b.accounts),
  };
}

export function computeDashboardAnalytics(
  dataset: WorkbookDataset,
  filter: GlobalFilterState,
): DashboardAnalytics {
  const accountMetaMap = new Map<string, AccountMeta>();
  for (const am of dataset.accountMetas) accountMetaMap.set(am.akun, am);

  const categoryMetaMap = new Map<string, CategoryMeta>();
  for (const cm of dataset.categoryMetas) categoryMetaMap.set(cm.kategori, cm);

  const monthBenchMap = new Map(
    dataset.benchmarks.monthlyBenchmarks.map((m) => [m.periode, m]),
  );

  // Summary accumulators
  let konsul = 0;
  let survey = 0;
  let deal = 0;
  let dealBerNominal = 0;
  let omzetNet = 0;
  let rekapSaldoDeals = 0;
  let rekapSaldoOmzet = 0;
  let kecComplete = 0;
  let missingProvinsiCount = 0;
  let missingKecamatanCount = 0;
  const uniqueK = new Set<string>();
  const uniqueS = new Set<string>();
  const uniqueD = new Set<string>();
  const matchingRows: ConsolidatedRow[] = [];

  // Monthly accumulators
  const periodIndexMap = new Map<string, number>();
  OFFICIAL_PERIODS.forEach((p, idx) => periodIndexMap.set(p, idx));
  const monthBuckets = OFFICIAL_PERIODS.map(() => createBucket(true));

  // Dimension accumulators
  const provMap = new Map<string, MutableAggBucket>();
  const kotaMap = new Map<string, { p: string; k: string; b: MutableAggBucket }>();
  const kecMap = new Map<string, { p: string; k: string; kec: string; b: MutableAggBucket }>();

  interface AccMutable {
    bucket: MutableAggBucket;
    monthlyK: number[];
    monthlyS: number[];
    monthlyD: number[];
    monthlyO: number[];
  }
  const accMap = new Map<string, AccMutable>();

  interface CatMutable {
    bucket: MutableAggBucket;
    cities: Map<string, { konsul: number; deal: number; omzetNet: number }>;
    accounts: Map<string, { konsul: number; deal: number; omzetNet: number }>;
  }
  const catMap = new Map<string, CatMutable>();

  // Fullhome accumulators
  let fhKonsul = 0;
  let fhSurvey = 0;
  let fhDeal = 0;
  let fhDealNominal = 0;
  let fhOmzet = 0;
  let nonFhKonsul = 0;
  let nonFhSurvey = 0;
  let nonFhDeal = 0;
  let nonFhDealNominal = 0;
  let nonFhOmzet = 0;

  const fhClassMap = new Map<string, MutableAggBucket>();
  const fhMonthlyMap = OFFICIAL_PERIODS.map(() => ({ konsul: 0, deal: 0, omzetNet: 0 }));
  const fhProvMap = new Map<string, MutableAggBucket>();
  const fhKotaMap = new Map<string, { p: string; k: string; b: MutableAggBucket }>();
  const fhKecMap = new Map<string, { p: string; k: string; kec: string; b: MutableAggBucket }>();
  const fhAccMap = new Map<string, MutableAggBucket>();
  const fhRows: ConsolidatedRow[] = [];

  for (const row of dataset.consolidatedRows) {
    const c = getRowStageContribution(row, filter);
    if (!c.includeRow) continue;

    matchingRows.push(row);

    if (c.konsul) {
      konsul += 1;
      uniqueK.add(row.kunciDedup);
      if (row.kecamatan !== MISSING_REGION_LABEL) kecComplete += 1;
      else missingKecamatanCount += 1;
      if (row.provinsi === MISSING_REGION_LABEL) missingProvinsiCount += 1;
    }
    if (c.survey) {
      survey += 1;
      uniqueS.add(row.kunciDedup);
    }
    if (c.deal) {
      deal += 1;
      uniqueD.add(row.kunciDedup);
      omzetNet += c.omzet;
      if (c.dealNominal) dealBerNominal += 1;
      if (row.asal.includes('Rekap Saldo')) {
        rekapSaldoDeals += 1;
        rekapSaldoOmzet += c.omzet;
      }
    }

    // Monthly series attribution
    if (c.konsul && c.konsulPeriod) {
      const idx = periodIndexMap.get(c.konsulPeriod);
      if (idx !== undefined) {
        const mb = monthBuckets[idx]!;
        mb.konsul += 1;
        mb.uniqueK.add(row.kunciDedup);
        if (row.kecamatan !== MISSING_REGION_LABEL) mb.kecComplete += 1;
        mb.categories?.set(
          row.kategoriTernormalisasi,
          (mb.categories.get(row.kategoriTernormalisasi) ?? 0) + 1,
        );
        mb.accounts?.set(row.akun, (mb.accounts.get(row.akun) ?? 0) + 1);
      }
    }
    if (c.survey && c.surveyPeriod) {
      const idx = periodIndexMap.get(c.surveyPeriod);
      if (idx !== undefined) monthBuckets[idx]!.survey += 1;
    }
    if (c.deal && c.dealPeriod) {
      const idx = periodIndexMap.get(c.dealPeriod);
      if (idx !== undefined) {
        const mb = monthBuckets[idx]!;
        mb.deal += 1;
        mb.omzetNet += c.omzet;
        if (c.dealNominal) mb.dealBerNominal += 1;
      }
    }

    // Region buckets
    if (!provMap.has(row.provinsi)) provMap.set(row.provinsi, createBucket(true));
    addToBucket(provMap.get(row.provinsi)!, row, c);

    const kotaKey = `${row.provinsi}||${row.kotaKab}`;
    if (!kotaMap.has(kotaKey)) {
      kotaMap.set(kotaKey, { p: row.provinsi, k: row.kotaKab, b: createBucket(true) });
    }
    addToBucket(kotaMap.get(kotaKey)!.b, row, c);

    const kecKey = `${row.provinsi}||${row.kotaKab}||${row.kecamatan}`;
    if (!kecMap.has(kecKey)) {
      kecMap.set(kecKey, {
        p: row.provinsi,
        k: row.kotaKab,
        kec: row.kecamatan,
        b: createBucket(true),
      });
    }
    addToBucket(kecMap.get(kecKey)!.b, row, c);

    // Account buckets
    if (!accMap.has(row.akun)) {
      accMap.set(row.akun, {
        bucket: createBucket(true),
        monthlyK: new Array(OFFICIAL_PERIODS.length).fill(0),
        monthlyS: new Array(OFFICIAL_PERIODS.length).fill(0),
        monthlyD: new Array(OFFICIAL_PERIODS.length).fill(0),
        monthlyO: new Array(OFFICIAL_PERIODS.length).fill(0),
      });
    }
    const accEntry = accMap.get(row.akun)!;
    addToBucket(accEntry.bucket, row, c);
    if (c.konsul && c.konsulPeriod) {
      const idx = periodIndexMap.get(c.konsulPeriod);
      if (idx !== undefined) accEntry.monthlyK[idx]! += 1;
    }
    if (c.survey && c.surveyPeriod) {
      const idx = periodIndexMap.get(c.surveyPeriod);
      if (idx !== undefined) accEntry.monthlyS[idx]! += 1;
    }
    if (c.deal && c.dealPeriod) {
      const idx = periodIndexMap.get(c.dealPeriod);
      if (idx !== undefined) {
        accEntry.monthlyD[idx]! += 1;
        accEntry.monthlyO[idx]! += c.omzet;
      }
    }

    // Category buckets
    if (!catMap.has(row.kategoriTernormalisasi)) {
      catMap.set(row.kategoriTernormalisasi, {
        bucket: createBucket(false),
        cities: new Map(),
        accounts: new Map(),
      });
    }
    const catEntry = catMap.get(row.kategoriTernormalisasi)!;
    addToBucket(catEntry.bucket, row, c);
    if (row.kotaKab !== MISSING_REGION_LABEL) {
      const cityRec = catEntry.cities.get(row.kotaKab) ?? { konsul: 0, deal: 0, omzetNet: 0 };
      if (c.konsul) cityRec.konsul += 1;
      if (c.deal) {
        cityRec.deal += 1;
        cityRec.omzetNet += c.omzet;
      }
      catEntry.cities.set(row.kotaKab, cityRec);
    }
    const accRec = catEntry.accounts.get(row.akun) ?? { konsul: 0, deal: 0, omzetNet: 0 };
    if (c.konsul) accRec.konsul += 1;
    if (c.deal) {
      accRec.deal += 1;
      accRec.omzetNet += c.omzet;
    }
    catEntry.accounts.set(row.akun, accRec);

    // Fullhome vs Non-Fullhome
    if (row.kandidatFullhome !== null) {
      fhRows.push(row);
      if (c.konsul) fhKonsul += 1;
      if (c.survey) fhSurvey += 1;
      if (c.deal) {
        fhDeal += 1;
        fhOmzet += c.omzet;
        if (c.dealNominal) fhDealNominal += 1;
      }

      if (!fhClassMap.has(row.kandidatFullhome)) {
        fhClassMap.set(row.kandidatFullhome, createBucket(false));
      }
      addToBucket(fhClassMap.get(row.kandidatFullhome)!, row, c);

      if (c.konsul && c.konsulPeriod) {
        const idx = periodIndexMap.get(c.konsulPeriod);
        if (idx !== undefined) fhMonthlyMap[idx]!.konsul += 1;
      }
      if (c.deal && c.dealPeriod) {
        const idx = periodIndexMap.get(c.dealPeriod);
        if (idx !== undefined) {
          fhMonthlyMap[idx]!.deal += 1;
          fhMonthlyMap[idx]!.omzetNet += c.omzet;
        }
      }

      if (!fhProvMap.has(row.provinsi)) fhProvMap.set(row.provinsi, createBucket(true));
      addToBucket(fhProvMap.get(row.provinsi)!, row, c);

      if (!fhKotaMap.has(kotaKey)) {
        fhKotaMap.set(kotaKey, { p: row.provinsi, k: row.kotaKab, b: createBucket(true) });
      }
      addToBucket(fhKotaMap.get(kotaKey)!.b, row, c);

      if (!fhKecMap.has(kecKey)) {
        fhKecMap.set(kecKey, {
          p: row.provinsi,
          k: row.kotaKab,
          kec: row.kecamatan,
          b: createBucket(true),
        });
      }
      addToBucket(fhKecMap.get(kecKey)!.b, row, c);

      if (!fhAccMap.has(row.akun)) fhAccMap.set(row.akun, createBucket(true));
      addToBucket(fhAccMap.get(row.akun)!, row, c);
    } else {
      if (c.konsul) nonFhKonsul += 1;
      if (c.survey) nonFhSurvey += 1;
      if (c.deal) {
        nonFhDeal += 1;
        nonFhOmzet += c.omzet;
        if (c.dealNominal) nonFhDealNominal += 1;
      }
    }
  }

  // Monthly series with MoM deltas
  const monthlySeries: MonthlyPoint[] = OFFICIAL_PERIODS.map((periode, idx) => {
    const mb = monthBuckets[idx]!;
    const prev = idx > 0 ? monthBuckets[idx - 1]! : null;
    const bench = monthBenchMap.get(periode);

    return {
      periode,
      bulan: PERIOD_LABELS[periode] ?? periode,
      shortLabel: PERIOD_SHORT_LABELS[periode] ?? periode,
      konsul: mb.konsul,
      uniqueKonsul: mb.uniqueK.size,
      survey: mb.survey,
      deal: mb.deal,
      dealBerNominal: mb.dealBerNominal,
      omzetNet: mb.omzetNet,
      ticketSize: safeDiv(mb.omzetNet, mb.dealBerNominal),
      surveyPerKonsul: safeDiv(mb.survey, mb.konsul),
      dealPerKonsul: safeDiv(mb.deal, mb.konsul),
      dealPerSurvey: safeDiv(mb.deal, mb.survey),
      kecamatanCompleteness: safeDiv(mb.kecComplete, mb.konsul),
      momKonsulPct: prev && prev.konsul > 0 ? (mb.konsul - prev.konsul) / prev.konsul : null,
      momDealPct: prev && prev.deal > 0 ? (mb.deal - prev.deal) / prev.deal : null,
      momOmzetPct: prev && prev.omzetNet > 0 ? (mb.omzetNet - prev.omzetNet) / prev.omzetNet : null,
      topKotaKab: bench?.topKotaKab ?? '-',
      topAkun: topMapKey(mb.accounts),
      topKategori: topMapKey(mb.categories),
      fileSumberKonsul: bench?.fileSumberKonsul ?? '-',
    };
  });

  // Sort regions by konsul desc, deal desc
  const sortRegion = (a: RegionMetric, b: RegionMetric) =>
    b.konsul - a.konsul || b.deal - a.deal || b.omzetNet - a.omzetNet;

  const provinsiMetrics = Array.from(provMap.entries())
    .map(([p, b]) => toRegionMetric(p, 'provinsi', p, '-', '-', b))
    .sort(sortRegion);

  const kotaMetrics = Array.from(kotaMap.entries())
    .map(([key, v]) => toRegionMetric(key, 'kotaKab', v.p, v.k, '-', v.b))
    .sort(sortRegion);

  const kecamatanMetrics = Array.from(kecMap.entries())
    .map(([key, v]) => toRegionMetric(key, 'kecamatan', v.p, v.k, v.kec, v.b))
    .sort(sortRegion);

  const accountMetrics: AccountMetric[] = Array.from(accMap.entries())
    .map(([akun, entry]) => {
      const meta = accountMetaMap.get(akun);
      const b = entry.bucket;
      // Peak month dynamically from filtered monthlyK
      let bestMonthIdx = -1;
      let bestMonthVal = 0;
      entry.monthlyK.forEach((val, idx) => {
        if (val > bestMonthVal) {
          bestMonthVal = val;
          bestMonthIdx = idx;
        }
      });
      const peakMonthName =
        bestMonthIdx >= 0
          ? (PERIOD_LABELS[OFFICIAL_PERIODS[bestMonthIdx]!] ?? '-').replace(' 2026', '')
          : meta?.bulanKonsulTertinggi ?? '-';

      return {
        akun,
        grupAsalGabungan: meta?.grupAsalGabungan ?? '-',
        variasiNamaAsli: meta?.variasiNamaAsli ?? akun,
        konsul: b.konsul,
        uniqueKonsul: b.uniqueK.size,
        survey: b.survey,
        deal: b.deal,
        dealBerNominal: b.dealBerNominal,
        omzetNet: b.omzetNet,
        ticketSize: safeDiv(b.omzetNet, b.dealBerNominal),
        surveyPerKonsul: safeDiv(b.survey, b.konsul),
        dealPerKonsul: safeDiv(b.deal, b.konsul),
        dealPerSurvey: safeDiv(b.deal, b.survey),
        kecamatanCompleteness: safeDiv(b.kecComplete, b.konsul),
        bulanKonsulTertinggi: peakMonthName,
        kategoriTeratas: topMapKey(b.categories) !== '-' ? topMapKey(b.categories) : meta?.kategoriTeratas ?? '-',
        monthlyKonsul: entry.monthlyK,
        monthlySurvey: entry.monthlyS,
        monthlyDeal: entry.monthlyD,
        monthlyOmzet: entry.monthlyO,
      };
    })
    .sort((a, b) => b.konsul - a.konsul || b.deal - a.deal || b.omzetNet - a.omzetNet);

  const categoryMetrics: CategoryMetric[] = Array.from(catMap.entries())
    .map(([kategori, entry]) => {
      const meta = categoryMetaMap.get(kategori);
      const b = entry.bucket;
      const topCities = Array.from(entry.cities.entries())
        .map(([name, vals]) => ({ name, ...vals }))
        .sort((a, b) => b.konsul - a.konsul || b.deal - a.deal)
        .slice(0, 5);
      const topAccounts = Array.from(entry.accounts.entries())
        .map(([name, vals]) => ({ name, ...vals }))
        .sort((a, b) => b.konsul - a.konsul || b.deal - a.deal)
        .slice(0, 5);

      return {
        kategori,
        variasiLabelAsli: meta?.variasiLabelAsli ?? '-',
        konsul: b.konsul,
        shareKonsul: safeDiv(b.konsul, konsul),
        survey: b.survey,
        deal: b.deal,
        dealBerNominal: b.dealBerNominal,
        omzetNet: b.omzetNet,
        shareOmzet: safeDiv(b.omzetNet, omzetNet),
        ticketSize: safeDiv(b.omzetNet, b.dealBerNominal),
        surveyPerKonsul: safeDiv(b.survey, b.konsul),
        dealPerKonsul: safeDiv(b.deal, b.konsul),
        dealPerSurvey: safeDiv(b.deal, b.survey),
        topKotaKabSummary: meta?.topKotaKabSheet04 ?? '-',
        topAkunSummary: meta?.topAkunSheet04 ?? '-',
        topCities,
        topAccounts,
      };
    })
    .sort((a, b) => b.konsul - a.konsul || b.omzetNet - a.omzetNet);

  // Fullhome analytics
  const fhClassOrder = [
    'Full Home (label eksplisit)',
    'Semi Full Home (label eksplisit)',
    'Paket Multi-Ruangan (>=3 ruang/item)',
  ];
  const byClassification = fhClassOrder
    .filter((k) => fhClassMap.has(k))
    .map((jenis) => {
      const b = fhClassMap.get(jenis)!;
      return {
        jenis,
        konsul: b.konsul,
        share: safeDiv(b.konsul, fhKonsul),
        survey: b.survey,
        deal: b.deal,
        omzetNet: b.omzetNet,
        ticketSize: safeDiv(b.omzetNet, b.dealBerNominal),
      };
    });

  const fullhomeComparison: FullhomeSegmentComparison[] = [
    {
      segment: 'Kandidat Fullhome',
      konsul: fhKonsul,
      shareKonsul: safeDiv(fhKonsul, konsul),
      survey: fhSurvey,
      deal: fhDeal,
      dealBerNominal: fhDealNominal,
      omzetNet: fhOmzet,
      shareOmzet: safeDiv(fhOmzet, omzetNet),
      ticketSize: safeDiv(fhOmzet, fhDealNominal),
      dealPerKonsul: safeDiv(fhDeal, fhKonsul),
      dealPerSurvey: safeDiv(fhDeal, fhSurvey),
    },
    {
      segment: 'Non-Fullhome',
      konsul: nonFhKonsul,
      shareKonsul: safeDiv(nonFhKonsul, konsul),
      survey: nonFhSurvey,
      deal: nonFhDeal,
      dealBerNominal: nonFhDealNominal,
      omzetNet: nonFhOmzet,
      shareOmzet: safeDiv(nonFhOmzet, omzetNet),
      ticketSize: safeDiv(nonFhOmzet, nonFhDealNominal),
      dealPerKonsul: safeDiv(nonFhDeal, nonFhKonsul),
      dealPerSurvey: safeDiv(nonFhDeal, nonFhSurvey),
    },
  ];

  const fhTopProv = Array.from(fhProvMap.entries())
    .map(([p, b]) => toRegionMetric(p, 'provinsi', p, '-', '-', b))
    .sort(sortRegion);
  const fhTopKota = Array.from(fhKotaMap.entries())
    .map(([key, v]) => toRegionMetric(key, 'kotaKab', v.p, v.k, '-', v.b))
    .sort(sortRegion);
  const fhTopKec = Array.from(fhKecMap.entries())
    .map(([key, v]) => toRegionMetric(key, 'kecamatan', v.p, v.k, v.kec, v.b))
    .sort(sortRegion);
  const fhTopAcc = Array.from(fhAccMap.entries())
    .map(([akun, b]) => ({
      akun,
      grupAsalGabungan: accountMetaMap.get(akun)?.grupAsalGabungan ?? '-',
      variasiNamaAsli: accountMetaMap.get(akun)?.variasiNamaAsli ?? akun,
      konsul: b.konsul,
      uniqueKonsul: b.uniqueK.size,
      survey: b.survey,
      deal: b.deal,
      dealBerNominal: b.dealBerNominal,
      omzetNet: b.omzetNet,
      ticketSize: safeDiv(b.omzetNet, b.dealBerNominal),
      surveyPerKonsul: safeDiv(b.survey, b.konsul),
      dealPerKonsul: safeDiv(b.deal, b.konsul),
      dealPerSurvey: safeDiv(b.deal, b.survey),
      kecamatanCompleteness: safeDiv(b.kecComplete, b.konsul),
      bulanKonsulTertinggi: '-',
      kategoriTeratas: topMapKey(b.categories),
      monthlyKonsul: [],
      monthlySurvey: [],
      monthlyDeal: [],
      monthlyOmzet: [],
    }))
    .sort((a, b) => b.konsul - a.konsul || b.deal - a.deal);

  const summary: SummaryMetrics = {
    konsul,
    survey,
    deal,
    uniqueKonsul: uniqueK.size,
    uniqueSurvey: uniqueS.size,
    uniqueDeal: uniqueD.size,
    omzetNet,
    dealBerNominal,
    rekapSaldoDeals,
    rekapSaldoOmzet,
    surveyPerKonsul: safeDiv(survey, konsul),
    dealPerKonsul: safeDiv(deal, konsul),
    dealPerSurvey: safeDiv(deal, survey),
    ticketSize: safeDiv(omzetNet, dealBerNominal),
    kecamatanCompleteCount: kecComplete,
    kecamatanCompleteness: safeDiv(kecComplete, konsul),
    missingProvinsiCount,
    missingKecamatanCount,
    matchedRowsCount: matchingRows.length,
  };

  const directInsights = synthesizeDirectInsights({
    summary,
    provinsiMetrics,
    kotaMetrics,
    kecamatanMetrics,
    accountMetrics,
    categoryMetrics,
    fhKonsul,
    fhDeal,
    fhOmzet,
    fhDealNominal,
    nonFhOmzet,
    nonFhDealNominal,
    fhTopProv,
    fhTopKota,
  });

  return {
    summary,
    monthlySeries,
    provinsiMetrics,
    kotaMetrics,
    kecamatanMetrics,
    accountMetrics,
    categoryMetrics,
    fullhome: {
      totalKonsul: fhKonsul,
      totalDeal: fhDeal,
      dealBerNominal: fhDealNominal,
      totalOmzet: fhOmzet,
      ticketSize: safeDiv(fhOmzet, fhDealNominal),
      shareKonsulTotal: safeDiv(fhKonsul, konsul),
      shareOmzetTotal: safeDiv(fhOmzet, omzetNet),
      byClassification,
      comparison: fullhomeComparison,
      monthlyTrend: OFFICIAL_PERIODS.map((periode, idx) => ({
        periode,
        shortLabel: PERIOD_SHORT_LABELS[periode] ?? periode,
        bulan: PERIOD_LABELS[periode] ?? periode,
        konsul: fhMonthlyMap[idx]!.konsul,
        deal: fhMonthlyMap[idx]!.deal,
        omzetNet: fhMonthlyMap[idx]!.omzetNet,
      })),
      topProvinsi: fhTopProv,
      topKotaKab: fhTopKota,
      topKecamatan: fhTopKec,
      topAccounts: fhTopAcc,
      matchingRows: fhRows,
    },
    directInsights,
    matchingRows,
  };
}

function synthesizeDirectInsights(ctx: {
  summary: SummaryMetrics;
  provinsiMetrics: RegionMetric[];
  kotaMetrics: RegionMetric[];
  kecamatanMetrics: RegionMetric[];
  accountMetrics: AccountMetric[];
  categoryMetrics: CategoryMetric[];
  fhKonsul: number;
  fhDeal: number;
  fhOmzet: number;
  fhDealNominal: number;
  nonFhOmzet: number;
  nonFhDealNominal: number;
  fhTopProv: RegionMetric[];
  fhTopKota: RegionMetric[];
}): BusinessQuestionAnswer[] {
  const validProv = ctx.provinsiMetrics.filter((p) => p.provinsi !== MISSING_REGION_LABEL);
  const validKota = ctx.kotaMetrics.filter((k) => k.kotaKab !== MISSING_REGION_LABEL);
  const validKec = ctx.kecamatanMetrics.filter((k) => k.kecamatan !== MISSING_REGION_LABEL);

  const topProv = validProv[0];
  const topKota = validKota[0];
  const topKec = validKec[0];

  const topSurveyProv = [...validProv].sort((a, b) => b.survey - a.survey)[0];
  const topSurveyKota = [...validKota].sort((a, b) => b.survey - a.survey)[0];

  const topDealKota = [...validKota].sort((a, b) => b.deal - a.deal)[0];
  const topConvKota = [...validKota]
    .filter((k) => k.konsul >= SMALL_SAMPLE_THRESHOLD)
    .sort((a, b) => (b.dealPerKonsul ?? 0) - (a.dealPerKonsul ?? 0))[0];
  const topConvKec = [...validKec]
    .filter((k) => k.konsul >= SMALL_SAMPLE_THRESHOLD)
    .sort((a, b) => (b.dealPerKonsul ?? 0) - (a.dealPerKonsul ?? 0))[0];

  const topAccKonsul = ctx.accountMetrics[0];
  const topAccOmzet = [...ctx.accountMetrics].sort((a, b) => b.omzetNet - a.omzetNet)[0];
  const lowConvHighVolAcc = [...ctx.accountMetrics]
    .filter((a) => a.konsul >= 200)
    .sort((a, b) => (a.dealPerKonsul ?? 0) - (b.dealPerKonsul ?? 0))[0];

  const topCat = ctx.categoryMetrics[0];
  const topCatOmzet = [...ctx.categoryMetrics].sort((a, b) => b.omzetNet - a.omzetNet)[0];

  const fhTicket = safeDiv(ctx.fhOmzet, ctx.fhDealNominal) ?? 0;
  const nonFhTicket = safeDiv(ctx.nonFhOmzet, ctx.nonFhDealNominal) ?? 0;
  const fhMult = nonFhTicket > 0 ? fhTicket / nonFhTicket : 0;

  const topFhProv = ctx.fhTopProv.find((p) => p.provinsi !== MISSING_REGION_LABEL);
  const topFhKota = ctx.fhTopKota.find((k) => k.kotaKab !== MISSING_REGION_LABEL);

  const fmtInt = (n: number) => n.toLocaleString('id-ID');
  const fmtPct = (v: number | null) =>
    v === null ? '—' : `${(v * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
  const fmtJt = (n: number) => `Rp${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;

  return [
    {
      id: 'q-konsul-region',
      title: '1. Area Konsul & Survey Terbanyak',
      headline: topProv
        ? `${topProv.provinsi} (${fmtInt(topProv.konsul)} konsul · ${fmtPct(safeDiv(topProv.konsul, ctx.summary.konsul))})`
        : 'Belum ada wilayah terpetakan',
      detail: [
        topKota ? `Kota/Kab teratas: ${topKota.kotaKab} (${fmtInt(topKota.konsul)} konsul)` : null,
        topKec ? `Kecamatan teratas: ${topKec.kecamatan} (${fmtInt(topKec.konsul)})` : null,
        topSurveyProv && topSurveyKota
          ? `Survey terbanyak: ${topSurveyProv.provinsi} (${fmtInt(topSurveyProv.survey)}) & ${topSurveyKota.kotaKab} (${fmtInt(topSurveyKota.survey)}).`
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
      targetRoute: 'regional',
    },
    {
      id: 'q-deal-region',
      title: '2. Wilayah Deal Tertinggi vs Rasio Konversi Layak (>= 10 Konsul)',
      headline: topDealKota
        ? `Volume: ${topDealKota.kotaKab} (${fmtInt(topDealKota.deal)} deal)`
        : 'Belum ada deal terpetakan',
      detail: [
        topConvKota
          ? `Rasio Kota/Kab terbaik (>=10 konsul): ${topConvKota.kotaKab} ${fmtPct(topConvKota.dealPerKonsul)} (${topConvKota.deal}/${topConvKota.konsul})`
          : null,
        topConvKec
          ? `Kecamatan terbaik: ${topConvKec.kecamatan}, ${topConvKec.kotaKab} ${fmtPct(topConvKec.dealPerKonsul)} (${topConvKec.deal}/${topConvKec.konsul})`
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
      targetRoute: 'regional',
    },
    {
      id: 'q-account-perf',
      title: '3. Akun Teratas vs Volume Besar Deal Rendah',
      headline: topAccKonsul
        ? `${topAccKonsul.akun} (${fmtInt(topAccKonsul.konsul)} konsul · ${fmtInt(topAccKonsul.deal)} deal)`
        : 'Tidak ada akun pada filter',
      detail: [
        topAccOmzet
          ? `Omzet tertinggi: ${topAccOmzet.akun} (${fmtJt(topAccOmzet.omzetNet)})`
          : null,
        lowConvHighVolAcc
          ? `Perhatian volume tinggi / deal rendah: ${lowConvHighVolAcc.akun} (${fmtInt(lowConvHighVolAcc.konsul)} konsul, ${lowConvHighVolAcc.deal} deal · ${fmtPct(lowConvHighVolAcc.dealPerKonsul)})`
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
      targetRoute: 'accounts',
    },
    {
      id: 'q-category-revenue',
      title: '4. Kategori Permintaan & Kontributor Omzet',
      headline: topCat
        ? `${topCat.kategori} (${fmtInt(topCat.konsul)} konsul · ${fmtPct(topCat.shareKonsul)})`
        : 'Tidak ada kategori',
      detail: topCatOmzet
        ? `Omzet terbesar: ${topCatOmzet.kategori} (${fmtJt(topCatOmzet.omzetNet)} · ${fmtPct(topCatOmzet.shareOmzet)} total omzet, rata-rata deal ${fmtJt(topCatOmzet.ticketSize ?? 0)}).`
        : 'Belum ada omzet pada filter aktif.',
      targetRoute: 'categories',
    },
    {
      id: 'q-fullhome-value',
      title: '5. Peluang & Nilai Transaksi Fullhome vs Bukan Fullhome',
      headline:
        ctx.fhKonsul > 0
          ? `${fmtInt(ctx.fhKonsul)} kandidat Fullhome (${fmtPct(safeDiv(ctx.fhKonsul, ctx.summary.konsul))}) · ${ctx.fhDeal} deal`
          : 'Tidak ada kandidat Fullhome pada filter aktif',
      detail:
        ctx.fhDealNominal > 0
          ? `Rata-rata deal Fullhome ${fmtJt(fhTicket)} vs Bukan Fullhome ${fmtJt(nonFhTicket)} (${fhMult.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}× lebih besar). Area utama: ${topFhProv?.provinsi ?? '-'} / ${topFhKota?.kotaKab ?? '-'}.`
          : 'Belum ada deal Fullhome ber-nominal pada filter aktif.',
      targetRoute: 'fullhome',
    },
  ];
}
