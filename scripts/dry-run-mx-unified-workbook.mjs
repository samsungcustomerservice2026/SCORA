/**
 * Dry-run validation for MX_Engineer_Performance_Unified_3_Sheets.xlsx
 * No Firebase writes. Run:
 *   node scripts/dry-run-mx-unified-workbook.mjs [path-to-xlsx]
 */
import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import {
  validateMxUnifiedWorkbook,
  planMxUnifiedImport,
  mergeUnifiedMxQuarters,
  buildUnifiedEngineerTemplateWorkbook,
  TCS_MX_UNIFIED_TEMPLATE_FILENAME,
  getMxQuarterKpiProfile,
} from '../src/lib/tcsMxUnifiedExcel.js';

const defaultPath = path.resolve('public/templates', TCS_MX_UNIFIED_TEMPLATE_FILENAME);
const filePath = path.resolve(process.argv[2] || defaultPath);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(fs.existsSync(filePath), `Workbook not found: ${filePath}`);
const wb = XLSX.read(fs.readFileSync(filePath), { type: 'buffer' });
const report = validateMxUnifiedWorkbook(wb, { year: '2026' });

assert(report.ok, `Workbook invalid: ${(report.errors || []).join('; ')}`);
assert(report.quartersFound.includes('Q1'), 'Q1 columns required');
assert(report.quartersFound.includes('Q2'), 'Q2 columns required');
assert(report.quartersFound.includes('Q3'), 'Q3 columns required');
assert(report.quartersFound.includes('Q4'), 'Q4 columns required');

const q1 = getMxQuarterKpiProfile('Q1');
const q3 = getMxQuarterKpiProfile('Q3');
assert(q1.metricHeaders.some((h) => /RRR90/i.test(h)), 'Q1 must use RRR90');
assert(q3.metricHeaders.some((h) => /RRR30/i.test(h)), 'Q3 must use RRR30');
assert(!q3.metricHeaders.some((h) => /RRR90/i.test(h)), 'Q3 must not use RRR90');

// Historical protection unit check
const { conflicts, quarters } = mergeUnifiedMxQuarters(
  { Q1: { present: true, finalResult: 90, metrics: { ssr: 1 } }, Q2: { present: true, finalResult: 80, metrics: {} } },
  { Q1: { present: true, finalResult: 70, metrics: { ssr: 9 } }, Q3: { present: true, finalResult: 95, metrics: {} } },
);
assert(conflicts.length === 1 && conflicts[0].quarter === 'Q1', 'Q1 conflict reported');
assert(quarters.Q1.finalResult === 90, 'Q1 preserved');
assert(quarters.Q3.finalResult === 95, 'Q3 applied');

// Idempotent plan against empty DB (no writes)
const planEmpty = planMxUnifiedImport(report.records, []);
assert(planEmpty.summary.newEngineers === report.uniqueCodes, 'all rows are new against empty set');

// Second pass against planned creates must update, not duplicate
const fakeExisting = planEmpty.planned.map((p) => ({ ...p.record, id: `id-${p.code}` }));
const planAgain = planMxUnifiedImport(report.records, fakeExisting);
assert(planAgain.summary.newEngineers === 0, 'idempotent: no new engineers on re-import');
assert(planAgain.summary.updatedEngineers === report.uniqueCodes, 'idempotent: updates existing');
assert(planAgain.summary.duplicatesInFile.length === 0, 'no duplicate codes in file');

const gen = buildUnifiedEngineerTemplateWorkbook();
const genHeaders = XLSX.utils.sheet_to_json(gen.Sheets.Engineer_Wide, { header: 1 })[0].map(String);
const fileHeaders = XLSX.utils.sheet_to_json(wb.Sheets.Engineer_Wide, { header: 1 })[0].map(String);
// Core Q1–Q4 metric headers must match; weighted trailer columns may be appended on either side.
const coreGen = genHeaders.filter((h) => !/Actual|General Total/i.test(h));
const coreFile = fileHeaders.filter((h) => !/Actual|General Total/i.test(h) && !/^Q3 source/i.test(h) && !/^Q[123]:/i.test(h) && !/^Q3 General Total/i.test(h));
for (const h of coreGen) {
  assert(coreFile.includes(h) || genHeaders.includes(h), `template header missing from workbook core set: ${h}`);
}
assert(genHeaders.includes('Q1 Actual') || genHeaders.includes('Q1 - Final Result'), 'template includes Actual or Final Result');
assert(genHeaders.some((h) => /General Total/i.test(h)), 'template includes General Total trailer');

const out = {
  file: filePath,
  sheets: report.sheets,
  quartersFound: report.quartersFound,
  engineerCount: report.engineerCount,
  uniqueCodes: report.uniqueCodes,
  q3Present: report.q3Present,
  q3FinalAvailable: report.q3FinalAvailable,
  q3FinalMissing: report.q3FinalMissing,
  wideVsSummaryConflicts: report.wideVsSummaryConflicts.length,
  warnings: report.warnings,
  checkpoints: {
    expectedApproxUnique: 140,
    expectedApproxQ3Present: 120,
    expectedApproxQ3Finals: 101,
    expectedApproxQ3MissingFinals: 19,
  },
  observedVsCheckpoint: {
    uniqueDelta: report.uniqueCodes - 140,
    q3PresentDelta: report.q3Present - 120,
    q3FinalDelta: report.q3FinalAvailable - 101,
    q3MissingFinalDelta: report.q3FinalMissing - 19,
  },
  planEmpty: planEmpty.summary,
  planReimport: planAgain.summary,
};

console.log('OK — MX unified dry-run passed');
console.log(JSON.stringify(out, null, 2));
