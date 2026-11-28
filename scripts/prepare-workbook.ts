import fs from 'node:fs';
import path from 'node:path';
import { parseWorkbookBuffer } from '../src/data/workbookParser';

const rootDir = process.cwd();
const xlsxPath = path.join(rootDir, 'REKAP_KONSUL_SURVEY_DEAL_2026_JAN_NOV.xlsx');
const outDir = path.join(rootDir, 'public', 'data');
const outPath = path.join(outDir, 'workbook-dataset.json');

if (!fs.existsSync(xlsxPath)) {
  console.error(`File workbook tidak ditemukan: ${xlsxPath}`);
  process.exit(1);
}

const rawBuffer = fs.readFileSync(xlsxPath);
const arrayBuffer = rawBuffer.buffer.slice(rawBuffer.byteOffset, rawBuffer.byteOffset + rawBuffer.byteLength);
const dataset = parseWorkbookBuffer(arrayBuffer);

// Verify core benchmark totals directly during build preparation
const konsulCount = dataset.consolidatedRows.filter((r) => r.hitungKonsul).length;
const surveyCount = dataset.consolidatedRows.filter((r) => r.hitungSurvey).length;
const dealCount = dataset.consolidatedRows.filter((r) => r.hitungDeal).length;
const omzetSum = dataset.consolidatedRows
  .filter((r) => r.hitungDeal && r.hargaJualNet !== null)
  .reduce((acc, r) => acc + (r.hargaJualNet ?? 0), 0);

if (
  konsulCount !== dataset.benchmarks.totalKonsul ||
  surveyCount !== dataset.benchmarks.totalSurvey ||
  dealCount !== dataset.benchmarks.totalDeal ||
  Math.abs(omzetSum - dataset.benchmarks.omzetNet) > 1
) {
  console.error('PARITY MISMATCH:', {
    konsulCount,
    expectedK: dataset.benchmarks.totalKonsul,
    surveyCount,
    expectedS: dataset.benchmarks.totalSurvey,
    dealCount,
    expectedD: dataset.benchmarks.totalDeal,
    omzetSum,
    expectedO: dataset.benchmarks.omzetNet,
  });
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(dataset), 'utf8');

const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
console.log(
  `Prepared workbook-dataset.json (${sizeMb} MB): ${dataset.consolidatedRows.length} consolidated rows, ${dataset.detailAccountMonths.length} detail account-month rows. Parity OK (${konsulCount} Konsul, ${surveyCount} Survey, ${dealCount} Deal, Rp${omzetSum.toLocaleString('id-ID')}).`,
);
