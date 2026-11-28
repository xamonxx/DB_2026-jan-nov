import { z } from 'zod';

export const MISSING_REGION_LABEL = '(Tidak Tercantum / Perlu Cek Alamat)';
export const SMALL_SAMPLE_THRESHOLD = 10;

export const PeriodBasisSchema = z.enum([
  'official_stage',
  'periode_konsul',
  'periode_survey',
  'periode_deal',
]);
export type PeriodBasis = z.infer<typeof PeriodBasisSchema>;

export const ConsolidatedRowSchema = z.object({
  id: z.number().int().nonnegative(),
  kunciDedup: z.string(),
  fileSumber: z.string(),
  sheet: z.string(),
  baris: z.number().int().nullable(),
  labelSumber: z.string(),
  asal: z.string(),
  grupAsalRaw: z.string(),
  grupAsal: z.string(),
  akun: z.string(),
  akunAsli: z.string(),
  tglKonsul: z.string().nullable(),
  tglSurvey: z.string().nullable(),
  tglKontrak: z.string().nullable(),
  periodeKonsul: z.string().nullable(),
  periodeSurvey: z.string().nullable(),
  periodeDeal: z.string().nullable(),
  hitungKonsul: z.boolean(),
  hitungSurvey: z.boolean(),
  hitungDeal: z.boolean(),
  statusSumber: z.string(),
  provinsi: z.string(),
  kotaKab: z.string(),
  kecamatan: z.string(),
  sumberKecamatan: z.string().nullable(),
  kategoriAsli: z.string(),
  kategoriTernormalisasi: z.string(),
  kandidatFullhome: z.string().nullable(),
  hargaJualNet: z.number().nullable(),
  jmlSalinan: z.number().int().nullable(),
  duplikatDari: z.string().nullable(),
  refRekapSaldo: z.string().nullable(),
});
export type ConsolidatedRow = z.infer<typeof ConsolidatedRowSchema>;

export const DetailAccountMonthRowSchema = z.object({
  id: z.number().int().nonnegative(),
  akun: z.string(),
  bulan: z.string(),
  periode: z.string(),
  provinsi: z.string(),
  kotaKab: z.string(),
  kecamatan: z.string(),
  kategori: z.string(),
  konsul: z.number().int(),
  survey: z.number().int(),
  deal: z.number().int(),
  omzetNet: z.number(),
});
export type DetailAccountMonthRow = z.infer<typeof DetailAccountMonthRowSchema>;

export const OfficialBenchmarkSchema = z.object({
  title: z.string(),
  periodCoverage: z.string(),
  generatedAt: z.string(),
  sourceSummary: z.string(),
  totalKonsul: z.number().int(),
  totalSurvey: z.number().int(),
  totalDeal: z.number().int(),
  surveyPerKonsul: z.number(),
  dealPerKonsul: z.number(),
  dealPerSurvey: z.number(),
  omzetNet: z.number(),
  dealBerNominal: z.number().int(),
  uniqueKonsul: z.number().int(),
  uniqueSurvey: z.number().int(),
  uniqueDeal: z.number().int(),
  kecamatanCompleteness: z.number(),
  directAnswers: z.array(
    z.object({
      question: z.string(),
      answer: z.string(),
    }),
  ),
  monthlyBenchmarks: z.array(
    z.object({
      periode: z.string(),
      bulan: z.string(),
      konsul: z.number().int(),
      konsumenUnik: z.number().int(),
      survey: z.number().int(),
      deal: z.number().int(),
      surveyPerKonsul: z.number(),
      dealPerKonsul: z.number(),
      omzetNet: z.number(),
      kecamatanCompleteness: z.number(),
      topKotaKab: z.string(),
      topAkun: z.string(),
      topKategori: z.string(),
      fileSumberKonsul: z.string(),
    }),
  ),
});
export type OfficialBenchmark = z.infer<typeof OfficialBenchmarkSchema>;

export const AccountMetaSchema = z.object({
  akun: z.string(),
  grupAsalGabungan: z.string(),
  variasiNamaAsli: z.string(),
  bulanKonsulTertinggi: z.string(),
  kategoriTeratas: z.string(),
  konsumenUnikSheet03: z.number().int(),
});
export type AccountMeta = z.infer<typeof AccountMetaSchema>;

export const CategoryMetaSchema = z.object({
  kategori: z.string(),
  variasiLabelAsli: z.string(),
  topKotaKabSheet04: z.string(),
  topAkunSheet04: z.string(),
});
export type CategoryMeta = z.infer<typeof CategoryMetaSchema>;

export const FullhomeItemDemandSchema = z.object({
  item: z.string(),
  jumlahMenyebut: z.number().int(),
  porsiDariBerRincian: z.number(),
});
export type FullhomeItemDemand = z.infer<typeof FullhomeItemDemandSchema>;

export const FullhomeDetailNoteSchema = z.object({
  periodeKonsul: z.string().nullable(),
  periodeDeal: z.string().nullable(),
  provinsi: z.string(),
  kotaKab: z.string(),
  kecamatan: z.string(),
  akun: z.string(),
  kategoriAsli: z.string(),
  keteranganItem: z.string().nullable(),
  jenisKandidat: z.string(),
  statusFunnel: z.string(),
  hargaJualNet: z.number().nullable(),
  asal: z.string(),
  fileSumber: z.string(),
  sheet: z.string(),
  baris: z.number().int().nullable(),
});
export type FullhomeDetailNote = z.infer<typeof FullhomeDetailNoteSchema>;

export const AuditUsedSourceSchema = z.object({
  sourceDisplay: z.string(),
  sheet: z.string(),
  label: z.string(),
  barisDibaca: z.number().int(),
  barisLeadValid: z.number().int(),
  dipakaiUnik: z.number().int(),
  duplikatSkip: z.number().int(),
  keputusan: z.string(),
});
export type AuditUsedSource = z.infer<typeof AuditUsedSourceSchema>;

export const AuditExcludedSourceSchema = z.object({
  sourceDisplay: z.string(),
  sheet: z.string(),
  alasan: z.string(),
});
export type AuditExcludedSource = z.infer<typeof AuditExcludedSourceSchema>;

export const AuditGapItemSchema = z.object({
  jenis: z.string(),
  lokasi: z.string(),
  catatan: z.string(),
});
export type AuditGapItem = z.infer<typeof AuditGapItemSchema>;

export const AuditDateSwapSchema = z.object({
  file: z.string(),
  baris: z.number().int(),
  kolom: z.string(),
  tanggalAsli: z.string(),
  tanggalDipakai: z.string(),
});
export type AuditDateSwap = z.infer<typeof AuditDateSwapSchema>;

export const AuditSaldoMatchSchema = z.object({
  fileRekapSaldo: z.string(),
  noQuotation: z.string(),
  akun: z.string(),
  hargaJualNet: z.number(),
  hasil: z.string(),
  metodeCocok: z.string(),
  pasanganDbLeads: z.string(),
});
export type AuditSaldoMatch = z.infer<typeof AuditSaldoMatchSchema>;

export const AuditDatasetSchema = z.object({
  usedSources: z.array(AuditUsedSourceSchema),
  usedTotals: z.object({
    barisDibaca: z.number().int(),
    barisLeadValid: z.number().int(),
    dipakaiUnik: z.number().int(),
    duplikatSkip: z.number().int(),
  }),
  excludedSources: z.array(AuditExcludedSourceSchema),
  gaps: z.array(AuditGapItemSchema),
  dateSwaps: z.array(AuditDateSwapSchema),
  saldoReconciliation: z.array(AuditSaldoMatchSchema),
});
export type AuditDataset = z.infer<typeof AuditDatasetSchema>;

export const WorkbookDatasetSchema = z.object({
  schemaVersion: z.literal(1),
  benchmarks: OfficialBenchmarkSchema,
  regionCompletenessSheet02: z.object({
    provinsiCount: z.number().int(),
    kotaKabCount: z.number().int(),
    kecamatanCount: z.number().int(),
    totalKonsul: z.number().int(),
  }),
  accountMetas: z.array(AccountMetaSchema),
  categoryMetas: z.array(CategoryMetaSchema),
  fullhomeItemDemand: z.array(FullhomeItemDemandSchema),
  fullhomeDetailNotes: z.array(FullhomeDetailNoteSchema),
  fullhomeNonFhBenchmark: z.object({
    fullhomeDeal: z.number().int(),
    fullhomeDealNominal: z.number().int(),
    fullhomeOmzet: z.number(),
    fullhomeTicketSize: z.number(),
    nonFullhomeDeal: z.number().int(),
    nonFullhomeDealNominal: z.number().int(),
    nonFullhomeOmzet: z.number(),
    nonFullhomeTicketSize: z.number(),
  }),
  audit: AuditDatasetSchema,
  detailAccountMonths: z.array(DetailAccountMonthRowSchema),
  consolidatedRows: z.array(ConsolidatedRowSchema),
});
export type WorkbookDataset = z.infer<typeof WorkbookDatasetSchema>;
