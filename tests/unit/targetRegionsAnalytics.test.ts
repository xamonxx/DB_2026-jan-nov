import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_GLOBAL_FILTER, type GlobalFilterState } from '@/data/aggregator';
import {
  computeTargetRegionsAnalytics,
  DEFAULT_TARGET_REGIONS_FILTER,
  type TargetRegionsLocalFilter,
} from '@/data/targetRegionsAnalytics';
import { parseWorkbookBuffer } from '@/data/workbookParser';

const XLSX_PATH = path.resolve(process.cwd(), 'REKAP_KONSUL_SURVEY_DEAL_2026_JAN_NOV.xlsx');
const raw = fs.readFileSync(XLSX_PATH);
const dataset = parseWorkbookBuffer(
  raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
);

describe('targetRegionsAnalytics — 5 West Java areas (Sukabumi, Purwakarta, Subang, Indramayu, Cirebon)', () => {
  it('computes exact baseline metrics across 5 grouped areas and 33 accounts', () => {
    const res = computeTargetRegionsAnalytics(
      dataset,
      DEFAULT_GLOBAL_FILTER,
      DEFAULT_TARGET_REGIONS_FILTER,
    );

    expect(res.externalRegionConflict).toBeNull();
    expect(res.summary.konsul).toBe(257);
    expect(res.summary.matchedRowsCount).toBe(260);
    expect(res.summary.carryOverRowsCount).toBe(3);
    expect(res.summary.survey).toBe(31);
    expect(res.summary.deal).toBe(15);
    expect(res.summary.omzetNet).toBeCloseTo(638403160, 2);
    expect(res.summary.activeAccountsCount).toBe(33);
    expect(res.summary.activeCategoriesCount).toBe(16);
    expect(res.itemNotes).toHaveLength(22);

    const byId = new Map(res.regionMetrics.map((r) => [r.id, r]));
    expect(byId.get('sukabumi')).toMatchObject({ konsul: 65, survey: 7, deal: 2 });
    expect(byId.get('purwakarta')).toMatchObject({
      konsul: 75,
      matchedRows: 77,
      carryOverRows: 2,
      survey: 11,
      deal: 7,
    });
    expect(byId.get('subang')).toMatchObject({ konsul: 59, survey: 6, deal: 1 });
    expect(byId.get('indramayu')).toMatchObject({ konsul: 17, survey: 5, deal: 2 });
    expect(byId.get('cirebon')).toMatchObject({
      konsul: 41,
      matchedRows: 42,
      carryOverRows: 1,
      survey: 2,
      deal: 3,
    });
  });

  it('splits Kota vs Kabupaten accurately in 7_kota mode', () => {
    const local: TargetRegionsLocalFilter = {
      ...DEFAULT_TARGET_REGIONS_FILTER,
      areaGrouping: '7_kota',
    };
    const res = computeTargetRegionsAnalytics(dataset, DEFAULT_GLOBAL_FILTER, local);

    expect(res.regionMetrics).toHaveLength(7);
    const byId = new Map(res.regionMetrics.map((r) => [r.id, r]));
    expect(byId.get('Kab. Sukabumi')?.konsul).toBe(34);
    expect(byId.get('Kota Sukabumi')?.konsul).toBe(31);
    expect(byId.get('Kab. Cirebon')?.konsul).toBe(18);
    expect(byId.get('Kab. Cirebon')?.carryOverRows).toBe(1);
    expect(byId.get('Kota Cirebon')?.konsul).toBe(23);
  });

  it('supports filtering by area, account, category, and free-text item search', () => {
    const accFilter: TargetRegionsLocalFilter = {
      ...DEFAULT_TARGET_REGIONS_FILTER,
      selectedAccounts: ['INTERIOR SUKABUMI'],
    };
    const resAcc = computeTargetRegionsAnalytics(dataset, DEFAULT_GLOBAL_FILTER, accFilter);
    expect(resAcc.summary.konsul).toBe(15);
    expect(resAcc.accountMetrics).toHaveLength(1);
    expect(resAcc.accountMetrics[0]?.dominantRegion).toBe('Sukabumi');

    const itemSearchFilter: TargetRegionsLocalFilter = {
      ...DEFAULT_TARGET_REGIONS_FILTER,
      searchQuery: 'walking closet',
    };
    const resSearch = computeTargetRegionsAnalytics(
      dataset,
      DEFAULT_GLOBAL_FILTER,
      itemSearchFilter,
    );
    expect(resSearch.rows).toHaveLength(1);
    expect(resSearch.rows[0]?.row.kotaKab).toBe('Kota Cirebon');
    expect(resSearch.rows[0]?.row.akun).toBe('NISCALA FURNITURE');

    const catFilter: TargetRegionsLocalFilter = {
      ...DEFAULT_TARGET_REGIONS_FILTER,
      selectedCategories: ['Kitchen Set'],
    };
    const resCat = computeTargetRegionsAnalytics(dataset, DEFAULT_GLOBAL_FILTER, catFilter);
    expect(resCat.summary.matchedRowsCount).toBe(143);
  });

  it('detects external global region conflicts and synthesizes dynamic insights', () => {
    const baseline = computeTargetRegionsAnalytics(
      dataset,
      DEFAULT_GLOBAL_FILTER,
      DEFAULT_TARGET_REGIONS_FILTER,
    );
    expect(baseline.insights.some((i) => i.title.includes('Purwakarta'))).toBe(true);
    expect(baseline.insights.some((i) => i.title.includes('Subang'))).toBe(true);

    const bandungGlobal: GlobalFilterState = {
      ...DEFAULT_GLOBAL_FILTER,
      provinsi: 'Jawa Barat',
      kotaKab: 'Kota Bandung',
    };
    const conflictRes = computeTargetRegionsAnalytics(
      dataset,
      bandungGlobal,
      DEFAULT_TARGET_REGIONS_FILTER,
    );
    expect(conflictRes.externalRegionConflict).toBe('Kota/Kab: Kota Bandung');
    expect(conflictRes.summary.matchedRowsCount).toBe(0);
  });
});
