import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeDashboardAnalytics,
  DEFAULT_GLOBAL_FILTER,
  type GlobalFilterState,
} from '@/data/aggregator';
import { parseWorkbookBuffer } from '@/data/workbookParser';

const XLSX_PATH = path.resolve(process.cwd(), 'REKAP_KONSUL_SURVEY_DEAL_2026_JAN_NOV.xlsx');
const raw = fs.readFileSync(XLSX_PATH);
const dataset = parseWorkbookBuffer(
  raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
);

describe('aggregator — BI metrics, edge cases, cohort modes & workbook parity', () => {
  it('matches Sheet 01 executive KPIs and Rekap Saldo counts on default official_stage filter', () => {
    const res = computeDashboardAnalytics(dataset, DEFAULT_GLOBAL_FILTER);
    expect(res.summary.konsul).toBe(13077);
    expect(res.summary.survey).toBe(1928);
    expect(res.summary.deal).toBe(559);
    expect(res.summary.uniqueKonsul).toBe(11333);
    expect(res.summary.uniqueSurvey).toBe(1731);
    expect(res.summary.uniqueDeal).toBe(518);
    expect(res.summary.dealBerNominal).toBe(543);
    expect(res.summary.omzetNet).toBeCloseTo(21631226654.5, 2);
    expect(res.summary.rekapSaldoDeals).toBe(17);
    expect(res.summary.surveyPerKonsul).toBeCloseTo(1928 / 13077, 6);
    expect(res.summary.dealPerKonsul).toBeCloseTo(559 / 13077, 6);
    expect(res.summary.dealPerSurvey).toBeCloseTo(559 / 1928, 6);
    expect(res.summary.ticketSize).toBeCloseTo(21631226654.5 / 543, 2);
    expect(res.summary.missingKecamatanCount).toBe(9617);
    expect(res.summary.missingProvinsiCount).toBe(1215);
  });

  it('matches Sheet 06 monthly figures and Sheet 05 Fullhome vs Non-Fullhome parity', () => {
    const res = computeDashboardAnalytics(dataset, DEFAULT_GLOBAL_FILTER);
    expect(res.monthlySeries).toHaveLength(11);
    res.monthlySeries.forEach((m, idx) => {
      const b = dataset.benchmarks.monthlyBenchmarks[idx]!;
      expect(m.konsul).toBe(b.konsul);
      expect(m.uniqueKonsul).toBe(b.konsumenUnik);
      expect(m.survey).toBe(b.survey);
      expect(m.deal).toBe(b.deal);
      expect(m.omzetNet).toBeCloseTo(b.omzetNet, 2);
    });

    expect(res.fullhome.totalKonsul).toBe(925);
    expect(res.fullhome.totalDeal).toBe(66);
    expect(res.fullhome.dealBerNominal).toBe(64);
    expect(res.fullhome.totalOmzet).toBeCloseTo(5479195280, 2);
    expect(res.fullhome.ticketSize).toBeCloseTo(85612426.25, 2);

    const nonFh = res.fullhome.comparison.find((c) => c.segment === 'Non-Fullhome')!;
    expect(nonFh.deal).toBe(493);
    expect(nonFh.dealBerNominal).toBe(479);
    expect(nonFh.ticketSize).toBeCloseTo(33720316.02, 2);
  });

  it('preserves Deal/Survey > 100% without clamping (e.g. Belum Dikonfirmasi 16/3 = 533.3%)', () => {
    const res = computeDashboardAnalytics(dataset, DEFAULT_GLOBAL_FILTER);
    const unconfirmed = res.categoryMetrics.find((c) => c.kategori === 'Belum Dikonfirmasi')!;
    expect(unconfirmed.konsul).toBe(1122);
    expect(unconfirmed.survey).toBe(3);
    expect(unconfirmed.deal).toBe(16);
    expect(unconfirmed.dealPerSurvey).toBeCloseTo(16 / 3, 4);
  });

  it('flags small sample regions (< 10 Konsul) and performs cascading regional filters accurately', () => {
    const res = computeDashboardAnalytics(dataset, DEFAULT_GLOBAL_FILTER);
    const kiaracondong = res.kecamatanMetrics.find(
      (k) => k.kotaKab === 'Kota Bandung' && k.kecamatan === 'Kiaracondong',
    )!;
    expect(kiaracondong.konsul).toBe(10);
    expect(kiaracondong.deal).toBe(5);
    expect(kiaracondong.sampleStatus).toBe('Volume Layak');

    const smallSamples = res.kecamatanMetrics.filter((k) => k.konsul < 10);
    expect(smallSamples.every((k) => k.sampleStatus === 'Sampel Kecil')).toBe(true);

    const jabarFilter: GlobalFilterState = {
      ...DEFAULT_GLOBAL_FILTER,
      provinsi: 'Jawa Barat',
      kotaKab: 'Kota Bandung',
    };
    const bandung = computeDashboardAnalytics(dataset, jabarFilter);
    expect(bandung.summary.konsul).toBe(1326);
    expect(bandung.summary.survey).toBe(304);
    expect(bandung.summary.deal).toBe(109);
  });

  it('switches cleanly between official_stage month filter and periode_konsul cohort filter', () => {
    const aprilOfficial: GlobalFilterState = {
      ...DEFAULT_GLOBAL_FILTER,
      periodBasis: 'official_stage',
      periods: ['2026-04'],
    };
    const resOfficial = computeDashboardAnalytics(dataset, aprilOfficial);
    expect(resOfficial.summary.konsul).toBe(649);
    expect(resOfficial.summary.survey).toBe(217);
    expect(resOfficial.summary.deal).toBe(59);

    const aprilCohort: GlobalFilterState = {
      ...DEFAULT_GLOBAL_FILTER,
      periodBasis: 'periode_konsul',
      periods: ['2026-04'],
    };
    const resCohort = computeDashboardAnalytics(dataset, aprilCohort);
    expect(resCohort.summary.konsul).toBe(649);
    // Cohort deals come strictly from leads whose Konsul happened in 2026-04
    expect(resCohort.summary.deal).not.toBe(59);
  });
});
