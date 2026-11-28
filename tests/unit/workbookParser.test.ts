import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseWorkbookBuffer } from '@/data/workbookParser';

const XLSX_PATH = path.resolve(process.cwd(), 'REKAP_KONSUL_SURVEY_DEAL_2026_JAN_NOV.xlsx');

function loadRealWorkbook() {
  const raw = fs.readFileSync(XLSX_PATH);
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  return parseWorkbookBuffer(ab);
}

describe('workbookParser — full 9-sheet parity against REKAP_KONSUL_SURVEY_DEAL_2026_JAN_NOV.xlsx', () => {
  const dataset = loadRealWorkbook();

  it('extracts official Sheet 01 benchmarks accurately', () => {
    expect(dataset.benchmarks.totalKonsul).toBe(13077);
    expect(dataset.benchmarks.totalSurvey).toBe(1928);
    expect(dataset.benchmarks.totalDeal).toBe(559);
    expect(dataset.benchmarks.omzetNet).toBeCloseTo(21631226654.5, 2);
    expect(dataset.benchmarks.dealBerNominal).toBe(543);
    expect(dataset.benchmarks.uniqueKonsul).toBe(11333);
    expect(dataset.benchmarks.uniqueSurvey).toBe(1731);
    expect(dataset.benchmarks.uniqueDeal).toBe(518);
    expect(dataset.benchmarks.kecamatanCompleteness).toBeCloseTo(0.265, 3);
    expect(dataset.benchmarks.directAnswers).toHaveLength(5);
  });

  it('extracts all 11 official months in Sheet 06', () => {
    expect(dataset.benchmarks.monthlyBenchmarks).toHaveLength(11);
    const totalK = dataset.benchmarks.monthlyBenchmarks.reduce((s, m) => s + m.konsul, 0);
    const totalS = dataset.benchmarks.monthlyBenchmarks.reduce((s, m) => s + m.survey, 0);
    const totalD = dataset.benchmarks.monthlyBenchmarks.reduce((s, m) => s + m.deal, 0);
    const totalO = dataset.benchmarks.monthlyBenchmarks.reduce((s, m) => s + m.omzetNet, 0);
    expect(totalK).toBe(13077);
    expect(totalS).toBe(1928);
    expect(totalD).toBe(559);
    expect(totalO).toBeCloseTo(21631226654.5, 2);
  });

  it('parses Sheet 02, 03, 04, 05, 07, 08, 09 structures and sanitizes host paths & WA privacy', () => {
    expect(dataset.regionCompletenessSheet02.kecamatanCount).toBe(3460);
    expect(dataset.accountMetas.length).toBeGreaterThanOrEqual(68);
    expect(dataset.categoryMetas).toHaveLength(17);
    expect(dataset.fullhomeNonFhBenchmark.fullhomeDeal).toBe(66);
    expect(dataset.fullhomeNonFhBenchmark.fullhomeTicketSize).toBeCloseTo(85612426.25, 2);
    expect(dataset.fullhomeNonFhBenchmark.nonFullhomeTicketSize).toBeCloseTo(33720316.02, 2);
    expect(dataset.audit.usedTotals.barisDibaca).toBe(14500);
    expect(dataset.audit.usedTotals.barisLeadValid).toBe(14208);
    expect(dataset.audit.usedTotals.dipakaiUnik).toBe(13347);
    expect(dataset.audit.usedTotals.duplikatSkip).toBe(861);
    expect(dataset.detailAccountMonths).toHaveLength(7929);
    expect(dataset.consolidatedRows).toHaveLength(13158);

    // Privacy check: no raw C:\Users paths exposed in audit UI sources, and no WA field on ConsolidatedRow
    for (const src of dataset.audit.usedSources) {
      expect(src.sourceDisplay).not.toMatch(/C:\\Users\\/i);
    }
    const sampleRow = dataset.consolidatedRows[0] as Record<string, unknown>;
    expect('wa' in sampleRow).toBe(false);
    expect('waDisamarkan' in sampleRow).toBe(false);
  });
});
