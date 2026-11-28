import * as XLSX from 'xlsx';
import { canonicalizeGroup, OFFICIAL_PERIODS } from '@/lib/formatters';
import {
  MISSING_REGION_LABEL,
  WorkbookDatasetSchema,
  type AccountMeta,
  type AuditDateSwap,
  type AuditExcludedSource,
  type AuditGapItem,
  type AuditSaldoMatch,
  type AuditUsedSource,
  type CategoryMeta,
  type ConsolidatedRow,
  type DetailAccountMonthRow,
  type FullhomeDetailNote,
  type FullhomeItemDemand,
  type OfficialBenchmark,
  type WorkbookDataset,
} from './schemas';

type Cell = string | number | boolean | null | undefined;
type RowArray = Cell[];

function asString(val: Cell): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function asNullableString(val: Cell): string | null {
  const s = asString(val);
  if (!s || s === '-') return null;
  return s;
}

function asNumber(val: Cell): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.-]+/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function asNullableNumber(val: Cell): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || trimmed === '-') return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asInt(val: Cell): number {
  return Math.round(asNumber(val));
}

function asNullableInt(val: Cell): number | null {
  const num = asNullableNumber(val);
  return num === null ? null : Math.round(num);
}

/**
 * Strips host-specific local directory prefixes (e.g. C:\Users\Administrator\Videos\#BACKUP DATABASE\)
 * while keeping logical folder context and filename for Data Audit transparency.
 */
export function sanitizeArchivePath(rawPath: string): string {
  const cleaned = rawPath.trim();
  const backupMarker = '#BACKUP DATABASE';
  const idx = cleaned.indexOf(backupMarker);
  if (idx >= 0) {
    return cleaned.slice(idx).replace(/\\/g, ' / ');
  }
  const segments = cleaned.split(/[\\/]+/).filter(Boolean);
  if (segments.length >= 2) {
    return `${segments[segments.length - 2]} / ${segments[segments.length - 1]}`;
  }
  return cleaned;
}

function sheetToRows(workbook: XLSX.WorkBook, sheetName: string): RowArray[] {
  const ws = workbook.Sheets[sheetName];
  if (!ws) {
    throw new Error(`Sheet wajib tidak ditemukan dalam workbook: "${sheetName}"`);
  }
  return XLSX.utils.sheet_to_json<RowArray>(ws, {
    header: 1,
    defval: null,
    raw: true,
  });
}

function findRowIndex(rows: RowArray[], predicate: (r: RowArray, idx: number) => boolean, startAt = 0): number {
  for (let i = startAt; i < rows.length; i++) {
    if (predicate(rows[i] ?? [], i)) return i;
  }
  return -1;
}

function parseIndonesianMonthPeriod(bulanText: string, indexFallback: number): string {
  const lower = bulanText.toLowerCase();
  const map: Array<[string, string]> = [
    ['januari', '2026-01'],
    ['februari', '2026-02'],
    ['maret', '2026-03'],
    ['april', '2026-04'],
    ['mei', '2026-05'],
    ['juni', '2026-06'],
    ['juli', '2026-07'],
    ['agustus', '2026-08'],
    ['september', '2026-09'],
    ['oktober', '2026-10'],
    ['november', '2026-11'],
  ];
  for (const [key, code] of map) {
    if (lower.includes(key)) return code;
  }
  return OFFICIAL_PERIODS[indexFallback] ?? '2026-01';
}

function parseSheet01And06(
  rows01: RowArray[],
  rows06: RowArray[],
): OfficialBenchmark {
  const title = asString(rows01[0]?.[0]) || 'REKAP KONSUL - SURVEY - DEAL 2026 (JANUARI - NOVEMBER)';
  const metaLine = asString(rows01[1]?.[0]);
  const metaParts = metaLine.split('|').map((s) => s.trim());
  const periodCoverage = metaParts[0]?.replace(/^Periode cakupan:\s*/i, '') ?? '';
  const generatedAt = metaParts[1]?.replace(/^Digenerate:\s*/i, '') ?? '';
  const sourceSummary = metaParts[2]?.replace(/^Sumber:\s*/i, '') ?? '';

  const kpiHeaderIdx = findRowIndex(rows01, (r) => asString(r[0]) === 'Total Konsul');
  const kpiRow = rows01[kpiHeaderIdx + 1] ?? [];
  const totalKonsul = asInt(kpiRow[0]);
  const totalSurvey = asInt(kpiRow[2]);
  const totalDeal = asInt(kpiRow[4]);
  const surveyPerKonsul = asNumber(kpiRow[6]);
  const dealPerKonsul = asNumber(kpiRow[8]);
  const dealPerSurvey = asNumber(kpiRow[10]);

  const subtitleLine = asString(rows01[kpiHeaderIdx + 2]?.[0]);
  const matchUniqueK = subtitleLine.match(/Konsul\s+([\d.]+)/i);
  const matchUniqueS = subtitleLine.match(/Survey\s+([\d.]+)/i);
  const matchUniqueD = subtitleLine.match(/Deal\s+([\d.]+)/i);
  const matchNom = subtitleLine.match(/\((\d+)\s+dari\s+\d+\s+deal/i);
  const matchKec = subtitleLine.match(/Kecamatan:\s*([\d.,]+)%/i);

  const parseDotInt = (raw?: string) => (raw ? Number(raw.replace(/\./g, '')) : 0);

  const uniqueKonsul = parseDotInt(matchUniqueK?.[1]);
  const uniqueSurvey = parseDotInt(matchUniqueS?.[1]);
  const uniqueDeal = parseDotInt(matchUniqueD?.[1]);
  const dealBerNominal = matchNom ? Number(matchNom[1]) : 0;
  const kecamatanCompleteness = matchKec ? Number(matchKec[1].replace(',', '.')) / 100 : 0;

  const directAnswers: Array<{ question: string; answer: string }> = [];
  const qaStart = findRowIndex(rows01, (r) => asString(r[0]).includes('JAWABAN LANGSUNG'));
  if (qaStart >= 0) {
    for (let i = qaStart + 1; i < rows01.length; i++) {
      const q = asString(rows01[i]?.[0]);
      const a = asString(rows01[i]?.[3]);
      if (!q && !a) break;
      if (q && a) directAnswers.push({ question: q, answer: a });
    }
  }

  const totalRow01 = rows01.find((r) => asString(r[0]) === 'TOTAL');
  const omzetNetFrom01 = totalRow01 ? asNumber(totalRow01[6]) : 0;

  const header06Idx = findRowIndex(rows06, (r) => asString(r[0]) === 'Bulan');
  const monthlyBenchmarks: OfficialBenchmark['monthlyBenchmarks'] = [];
  if (header06Idx >= 0) {
    for (let i = header06Idx + 1; i < rows06.length; i++) {
      const r = rows06[i] ?? [];
      const bulan = asString(r[0]);
      if (!bulan || bulan === 'TOTAL') break;
      monthlyBenchmarks.push({
        periode: parseIndonesianMonthPeriod(bulan, monthlyBenchmarks.length),
        bulan,
        konsul: asInt(r[1]),
        konsumenUnik: asInt(r[2]),
        survey: asInt(r[3]),
        deal: asInt(r[4]),
        surveyPerKonsul: asNumber(r[5]),
        dealPerKonsul: asNumber(r[6]),
        omzetNet: asNumber(r[7]),
        kecamatanCompleteness: asNumber(r[8]),
        topKotaKab: asString(r[9]),
        topAkun: asString(r[10]),
        topKategori: asString(r[11]),
        fileSumberKonsul: asString(r[12]),
      });
    }
  }

  return {
    title,
    periodCoverage,
    generatedAt,
    sourceSummary,
    totalKonsul,
    totalSurvey,
    totalDeal,
    surveyPerKonsul,
    dealPerKonsul,
    dealPerSurvey,
    omzetNet: omzetNetFrom01,
    dealBerNominal,
    uniqueKonsul,
    uniqueSurvey,
    uniqueDeal,
    kecamatanCompleteness,
    directAnswers,
    monthlyBenchmarks,
  };
}

function parseSheet02Completeness(rows02: RowArray[]) {
  const titleIdx = findRowIndex(rows02, (r) => asString(r[0]).includes('Kelengkapan Data Wilayah'));
  let provinsiCount = 0;
  let kotaKabCount = 0;
  let kecamatanCount = 0;
  let totalKonsul = 0;

  if (titleIdx >= 0) {
    for (let i = titleIdx + 1; i < rows02.length; i++) {
      const r = rows02[i] ?? [];
      const level = asString(r[0]);
      if (level === 'Provinsi') {
        provinsiCount = asInt(r[1]);
        totalKonsul = asInt(r[2]);
      } else if (level === 'Kota/Kab') {
        kotaKabCount = asInt(r[1]);
      } else if (level === 'Kecamatan') {
        kecamatanCount = asInt(r[1]);
      }
    }
  }

  return { provinsiCount, kotaKabCount, kecamatanCount, totalKonsul };
}

function parseSheet03AccountMetas(rows03: RowArray[]): AccountMeta[] {
  const headerIdx = findRowIndex(rows03, (r) => asString(r[0]) === 'Akun (Ternormalisasi)');
  if (headerIdx < 0) return [];
  const metas: AccountMeta[] = [];
  for (let i = headerIdx + 1; i < rows03.length; i++) {
    const r = rows03[i] ?? [];
    const akun = asString(r[0]);
    if (!akun || akun === 'TOTAL') break;
    metas.push({
      akun,
      grupAsalGabungan: asString(r[1]),
      variasiNamaAsli: asString(r[2]),
      konsumenUnikSheet03: asInt(r[4]),
      bulanKonsulTertinggi: asString(r[14]) || '-',
      kategoriTeratas: asString(r[15]) || '-',
    });
  }
  return metas;
}

function parseSheet04CategoryMetas(rows04: RowArray[]): CategoryMeta[] {
  const headerIdx = findRowIndex(rows04, (r) => asString(r[0]) === 'Kategori Ternormalisasi');
  if (headerIdx < 0) return [];
  const metas: CategoryMeta[] = [];
  for (let i = headerIdx + 1; i < rows04.length; i++) {
    const r = rows04[i] ?? [];
    const kategori = asString(r[0]);
    if (!kategori || kategori === 'TOTAL') break;
    metas.push({
      kategori,
      variasiLabelAsli: asString(r[1]),
      topKotaKabSheet04: asString(r[11]),
      topAkunSheet04: asString(r[12]),
    });
  }
  return metas;
}

function parseSheet05Fullhome(rows05: RowArray[]) {
  const itemHeaderIdx = findRowIndex(rows05, (r) => asString(r[0]) === 'Item / Ruangan');
  const fullhomeItemDemand: FullhomeItemDemand[] = [];
  if (itemHeaderIdx >= 0) {
    for (let i = itemHeaderIdx + 1; i < rows05.length; i++) {
      const r = rows05[i] ?? [];
      const item = asString(r[0]);
      if (!item || item.startsWith('Tren ') || item === 'TOTAL') break;
      fullhomeItemDemand.push({
        item,
        jumlahMenyebut: asInt(r[1]),
        porsiDariBerRincian: asNumber(r[2]),
      });
    }
  }

  const segHeaderIdx = findRowIndex(rows05, (r) => asString(r[0]) === 'Segmen');
  let fullhomeDeal = 0;
  let fullhomeDealNominal = 0;
  let fullhomeOmzet = 0;
  let fullhomeTicketSize = 0;
  let nonFullhomeDeal = 0;
  let nonFullhomeDealNominal = 0;
  let nonFullhomeOmzet = 0;
  let nonFullhomeTicketSize = 0;

  if (segHeaderIdx >= 0) {
    for (let i = segHeaderIdx + 1; i < segHeaderIdx + 4; i++) {
      const r = rows05[i] ?? [];
      const label = asString(r[0]);
      if (label === 'Kandidat Fullhome') {
        fullhomeDeal = asInt(r[1]);
        fullhomeDealNominal = asInt(r[2]);
        fullhomeOmzet = asNumber(r[3]);
        fullhomeTicketSize = asNumber(r[4]);
      } else if (label === 'Non-Fullhome') {
        nonFullhomeDeal = asInt(r[1]);
        nonFullhomeDealNominal = asInt(r[2]);
        nonFullhomeOmzet = asNumber(r[3]);
        nonFullhomeTicketSize = asNumber(r[4]);
      }
    }
  }

  const detailHeaderIdx = findRowIndex(
    rows05,
    (r) => asString(r[0]) === 'Periode Konsul' && asString(r[1]) === 'Periode Deal',
  );
  const fullhomeDetailNotes: FullhomeDetailNote[] = [];
  if (detailHeaderIdx >= 0) {
    for (let i = detailHeaderIdx + 1; i < rows05.length; i++) {
      const r = rows05[i] ?? [];
      if (!r.some((c) => c !== null && c !== '')) continue;
      fullhomeDetailNotes.push({
        periodeKonsul: asNullableString(r[0]),
        periodeDeal: asNullableString(r[1]),
        provinsi: asString(r[2]) || MISSING_REGION_LABEL,
        kotaKab: asString(r[3]) || MISSING_REGION_LABEL,
        kecamatan: asString(r[4]) || MISSING_REGION_LABEL,
        akun: asString(r[5]) || '(Akun Kosong)',
        kategoriAsli: asString(r[6]) || '-',
        keteranganItem: asNullableString(r[7]),
        jenisKandidat: asString(r[8]),
        statusFunnel: asString(r[9]),
        hargaJualNet: asNullableNumber(r[10]),
        asal: asString(r[11]),
        fileSumber: asString(r[12]),
        sheet: asString(r[13]),
        baris: asNullableInt(r[14]),
      });
    }
  }

  return {
    fullhomeItemDemand,
    fullhomeDetailNotes,
    fullhomeNonFhBenchmark: {
      fullhomeDeal,
      fullhomeDealNominal,
      fullhomeOmzet,
      fullhomeTicketSize,
      nonFullhomeDeal,
      nonFullhomeDealNominal,
      nonFullhomeOmzet,
      nonFullhomeTicketSize,
    },
  };
}

function parseSheet07Audit(rows07: RowArray[]) {
  const usedSources: AuditUsedSource[] = [];
  const usedTotals = {
    barisDibaca: 0,
    barisLeadValid: 0,
    dipakaiUnik: 0,
    duplikatSkip: 0,
  };

  const aHeaderIdx = findRowIndex(rows07, (r) => asString(r[0]) === 'Path' && asString(r[2]) === 'Label');
  if (aHeaderIdx >= 0) {
    for (let i = aHeaderIdx + 1; i < rows07.length; i++) {
      const r = rows07[i] ?? [];
      const first = asString(r[0]);
      if (first === 'TOTAL') {
        usedTotals.barisDibaca = asInt(r[3]);
        usedTotals.barisLeadValid = asInt(r[4]);
        usedTotals.dipakaiUnik = asInt(r[5]);
        usedTotals.duplikatSkip = asInt(r[6]);
        break;
      }
      if (!first) continue;
      usedSources.push({
        sourceDisplay: sanitizeArchivePath(first),
        sheet: asString(r[1]),
        label: asString(r[2]),
        barisDibaca: asInt(r[3]),
        barisLeadValid: asInt(r[4]),
        dipakaiUnik: asInt(r[5]),
        duplikatSkip: asInt(r[6]),
        keputusan: asString(r[7]),
      });
    }
  }

  const excludedSources: AuditExcludedSource[] = [];
  const bHeaderIdx = findRowIndex(rows07, (r) => asString(r[0]) === 'Path' && asString(r[2]) === 'Alasan');
  if (bHeaderIdx >= 0) {
    for (let i = bHeaderIdx + 1; i < rows07.length; i++) {
      const r = rows07[i] ?? [];
      const first = asString(r[0]);
      if (!first || first.startsWith('C.')) break;
      excludedSources.push({
        sourceDisplay: sanitizeArchivePath(first),
        sheet: asString(r[1]),
        alasan: asString(r[2]),
      });
    }
  }

  const gaps: AuditGapItem[] = [];
  const cHeaderIdx = findRowIndex(rows07, (r) => asString(r[0]) === 'Jenis' && asString(r[1]) === 'Lokasi');
  if (cHeaderIdx >= 0) {
    for (let i = cHeaderIdx + 1; i < rows07.length; i++) {
      const r = rows07[i] ?? [];
      const first = asString(r[0]);
      if (!first || first.startsWith('C2.')) break;
      gaps.push({
        jenis: first,
        lokasi: asString(r[1]),
        catatan: asString(r[2]),
      });
    }
  }

  const dateSwaps: AuditDateSwap[] = [];
  const c2HeaderIdx = findRowIndex(rows07, (r) => asString(r[0]) === 'File' && asString(r[1]) === 'Baris');
  if (c2HeaderIdx >= 0) {
    for (let i = c2HeaderIdx + 1; i < rows07.length; i++) {
      const r = rows07[i] ?? [];
      const first = asString(r[0]);
      if (!first || first.startsWith('D.')) break;
      dateSwaps.push({
        file: first,
        baris: asInt(r[1]),
        kolom: asString(r[2]),
        tanggalAsli: asString(r[3]),
        tanggalDipakai: asString(r[4]),
      });
    }
  }

  const saldoReconciliation: AuditSaldoMatch[] = [];
  const dHeaderIdx = findRowIndex(rows07, (r) => asString(r[0]) === 'File Rekap Saldo');
  if (dHeaderIdx >= 0) {
    for (let i = dHeaderIdx + 1; i < rows07.length; i++) {
      const r = rows07[i] ?? [];
      const first = asString(r[0]);
      if (!first) continue;
      saldoReconciliation.push({
        fileRekapSaldo: first,
        noQuotation: asString(r[1]),
        akun: asString(r[2]),
        hargaJualNet: asNumber(r[3]),
        hasil: asString(r[4]),
        metodeCocok: asString(r[5]),
        pasanganDbLeads: asString(r[6]),
      });
    }
  }

  return {
    usedSources,
    usedTotals,
    excludedSources,
    gaps,
    dateSwaps,
    saldoReconciliation,
  };
}

function parseSheet08DetailAccountMonths(rows08: RowArray[]): DetailAccountMonthRow[] {
  const headerIdx = findRowIndex(
    rows08,
    (r) => asString(r[0]) === 'Akun' && asString(r[1]) === 'Bulan' && asString(r[2]) === 'Periode',
  );
  if (headerIdx < 0) return [];
  const items: DetailAccountMonthRow[] = [];
  for (let i = headerIdx + 1; i < rows08.length; i++) {
    const r = rows08[i] ?? [];
    const akun = asString(r[0]);
    if (!akun || akun === 'TOTAL') continue;
    items.push({
      id: items.length,
      akun,
      bulan: asString(r[1]),
      periode: asString(r[2]),
      provinsi: asString(r[3]) || MISSING_REGION_LABEL,
      kotaKab: asString(r[4]) || MISSING_REGION_LABEL,
      kecamatan: asString(r[5]) || MISSING_REGION_LABEL,
      kategori: asString(r[6]) || 'Belum Dikonfirmasi',
      konsul: asInt(r[7]),
      survey: asInt(r[8]),
      deal: asInt(r[9]),
      omzetNet: asNumber(r[10]),
    });
  }
  return items;
}

function parseSheet09Consolidated(rows09: RowArray[]): ConsolidatedRow[] {
  const headerIdx = findRowIndex(rows09, (r) => asString(r[0]) === 'Kunci Dedup Konsumen');
  if (headerIdx < 0) {
    throw new Error('Header "Kunci Dedup Konsumen" tidak ditemukan di Sheet 09 Data Konsolidasi.');
  }

  const rows: ConsolidatedRow[] = [];
  for (let i = headerIdx + 1; i < rows09.length; i++) {
    const r = rows09[i] ?? [];
    const kunciDedup = asString(r[0]);
    if (!kunciDedup) continue;

    const grupAsalRaw = asString(r[6]) || '(Tanpa Grup)';

    rows.push({
      id: rows.length,
      kunciDedup,
      fileSumber: asString(r[1]),
      sheet: asString(r[2]),
      baris: asNullableInt(r[3]),
      labelSumber: asString(r[4]),
      asal: asString(r[5]),
      grupAsalRaw,
      grupAsal: canonicalizeGroup(grupAsalRaw),
      akun: asString(r[7]) || '(Akun Kosong)',
      akunAsli: asString(r[8]) || '(Akun Kosong)',
      tglKonsul: asNullableString(r[9]),
      tglSurvey: asNullableString(r[10]),
      tglKontrak: asNullableString(r[11]),
      periodeKonsul: asNullableString(r[12]),
      periodeSurvey: asNullableString(r[13]),
      periodeDeal: asNullableString(r[14]),
      hitungKonsul: asString(r[15]).toLowerCase() === 'ya',
      hitungSurvey: asString(r[16]).toLowerCase() === 'ya',
      hitungDeal: asString(r[17]).toLowerCase() === 'ya',
      statusSumber: asString(r[18]),
      provinsi: asString(r[19]) || MISSING_REGION_LABEL,
      kotaKab: asString(r[20]) || MISSING_REGION_LABEL,
      kecamatan: asString(r[21]) || MISSING_REGION_LABEL,
      sumberKecamatan: asNullableString(r[22]),
      kategoriAsli: asString(r[23]) || '(kosong)',
      kategoriTernormalisasi: asString(r[24]) || 'Belum Dikonfirmasi',
      kandidatFullhome: asNullableString(r[25]),
      hargaJualNet: asNullableNumber(r[26]),
      // Index 27 is WA (disamarkan) — intentionally excluded for data privacy
      jmlSalinan: asNullableInt(r[28]),
      duplikatDari: asNullableString(r[29]),
      refRekapSaldo: asNullableString(r[30]),
    });
  }
  return rows;
}

/**
 * Parses all 9 sheets of the REKAP_KONSUL_SURVEY_DEAL Excel workbook via SheetJS
 * and validates the structured dataset against Zod schemas.
 */
export function parseWorkbookBuffer(buffer: ArrayBuffer | Uint8Array): WorkbookDataset {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const workbook = XLSX.read(bytes, { type: 'array', cellDates: false });

  const rows01 = sheetToRows(workbook, '01 Ringkasan Eksekutif');
  const rows02 = sheetToRows(workbook, '02 Rekap Wilayah');
  const rows03 = sheetToRows(workbook, '03 Analisis per Akun');
  const rows04 = sheetToRows(workbook, '04 Kategori Kebutuhan');
  const rows05 = sheetToRows(workbook, '05 Kandidat Fullhome');
  const rows06 = sheetToRows(workbook, '06 Tren Bulanan Jan-Nov');
  const rows07 = sheetToRows(workbook, '07 Audit Sumber & Dedup');
  const rows08 = sheetToRows(workbook, '08 Detail Akun per Bulan');
  const rows09 = sheetToRows(workbook, '09 Data Konsolidasi');

  const benchmarks = parseSheet01And06(rows01, rows06);
  const regionCompletenessSheet02 = parseSheet02Completeness(rows02);
  const accountMetas = parseSheet03AccountMetas(rows03);
  const categoryMetas = parseSheet04CategoryMetas(rows04);
  const fullhomeData = parseSheet05Fullhome(rows05);
  const audit = parseSheet07Audit(rows07);
  const detailAccountMonths = parseSheet08DetailAccountMonths(rows08);
  const consolidatedRows = parseSheet09Consolidated(rows09);

  const dataset: WorkbookDataset = {
    schemaVersion: 1,
    benchmarks,
    regionCompletenessSheet02,
    accountMetas,
    categoryMetas,
    fullhomeItemDemand: fullhomeData.fullhomeItemDemand,
    fullhomeDetailNotes: fullhomeData.fullhomeDetailNotes,
    fullhomeNonFhBenchmark: fullhomeData.fullhomeNonFhBenchmark,
    audit,
    detailAccountMonths,
    consolidatedRows,
  };

  return WorkbookDatasetSchema.parse(dataset);
}
