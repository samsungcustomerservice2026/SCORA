/**
 * Smoke-test unified Engineer_Wide parser + Q3/Q4 KPI architecture (no Firebase).
 * Run: node scripts/test-unified-engineer-wide.mjs
 */
import {
  parseEngineerWideSheetRows,
  getUnifiedAverageFinalResult,
  getUnifiedQuarterActualResult,
  getUnifiedQuarterGeneralTotal,
  engineerHasQuarter,
  toDisplayPercent,
  buildUnifiedEngineerTemplateWorkbook,
  mergeUnifiedMxQuarters,
  getMxQuarterKpiProfile,
  getUnifiedQuarterKpiCards,
  flattenQuarterForDisplay,
  listUnifiedQuarterKeys,
  recomputeUnifiedDerivedScores,
  pickLatestQuarterWithFinal,
} from '../src/lib/tcsMxUnifiedExcel.js';
import * as XLSX from 'xlsx';

const headers = [
  'Engineer Code',
  'Engineer Username',
  'ASC Code',
  'ASC Name',
  'Product',
  'Q1 - SSR %',
  'Q1 - SSR Score',
  'Q1 - Final Result',
  'Q1 - DRNPS %',
  'Q2 - Maintenance Mode %',
  'Q2 - DRNPS %',
  'Q2 - Final Result',
  'Q3 - RRR30 %',
  'Q3 - Final Result',
  'Q4 - Final Result',
  'Notes',
];

const rows = [
  headers,
  // Q1+Q2+Q3
  ['7886000001', 'both.q', '111', 'ASC A', 'MX', 0.21875, 35, 85.296, 96.45, 0.32, 94.2, 62.37, 0.12, 91.5, '', ''],
  // Q1 only
  ['7886000002', 'q1.only', '222', 'ASC B', 'MX', 0.5, 30, 87.5, 80, '', '', '', '', '', '', 'No Q2 record.'],
  // Q2 only — metrics present, Final Result blank (no Q1 baseline)
  ['7886000003', 'q2.newhire', '333', 'ASC C', 'MX', '', '', '', '', 0.25, 90, '', '', '', '', 'No Q1 baseline for 75/25 blend — Final Q2 Result not computable.'],
];

const { records, quartersFound } = parseEngineerWideSheetRows(rows, { year: '2026' });

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(
  quartersFound.includes('Q1') && quartersFound.includes('Q2') && quartersFound.includes('Q3') && quartersFound.includes('Q4'),
  'detect Q1–Q4 blocks',
);
assert(records.length === 3, `expected 3 engineers, got ${records.length}`);

const both = records.find((r) => r.code === '7886000001');
assert(both?.quarters?.Q1?.present && both?.quarters?.Q2?.present && both?.quarters?.Q3?.present, 'Q1–Q3 present');
assert(!both?.quarters?.Q4?.present, 'Q4 empty is not fabricated');
assert(Math.abs(both.quarters.Q1.metrics.ssr - 21.875) < 0.001, `SSR% scaled, got ${both.quarters.Q1.metrics.ssr}`);
assert(Math.abs(both.quarters.Q2.metrics.maintenancemode - 32) < 0.001, `Maint% scaled, got ${both.quarters.Q2.metrics.maintenancemode}`);
assert(Math.abs(both.quarters.Q2.metrics.drnps - 94.2) < 0.01, 'DRNPS already 0-100 kept');
assert(Math.abs(getUnifiedQuarterActualResult(both, 'Q3') - 91.5) < 0.01, 'Q3 Actual');
const q3Gt = getUnifiedQuarterGeneralTotal(both, 'Q3');
const expectedQ3Gt = 85.296 * 0.05 + 62.37 * 0.2 + 91.5 * 0.75;
assert(Math.abs(q3Gt - expectedQ3Gt) < 0.01, `Q3 General Total, got ${q3Gt}`);
const avg = getUnifiedAverageFinalResult(both);
assert(Math.abs(avg - (85.296 + 62.37 + 91.5) / 3) < 0.01, `avg Actual, got ${avg}`);
assert(JSON.stringify(listUnifiedQuarterKeys(both)) === JSON.stringify(['Q1', 'Q2', 'Q3', 'Q4']), 'always show Q1–Q4 tabs');

const q1only = records.find((r) => r.code === '7886000002');
assert(engineerHasQuarter(q1only, 'Q1') && !engineerHasQuarter(q1only, 'Q2'), 'Q1 only');
assert(getUnifiedAverageFinalResult(q1only) === 87.5, 'Q1-only avg = Q1 Actual');

const q2only = records.find((r) => r.code === '7886000003');
assert(!engineerHasQuarter(q2only, 'Q1') && engineerHasQuarter(q2only, 'Q2'), 'Q2 only present');
assert(q2only.quarters.Q2.actualResult == null && q2only.quarters.Q2.finalResult == null, 'Q2 scores null when blank');
assert(getUnifiedAverageFinalResult(q2only) == null, 'avg null when no Actuals');

assert(toDisplayPercent(0.21875, 'SSR %') === 21.875, 'toDisplayPercent');
assert(toDisplayPercent(94.2, 'DRNPS %') === 94.2, 'no double scale');

assert(getMxQuarterKpiProfile('Q1').metricHeaders.some((h) => /RRR90/.test(h)), 'Q1 RRR90');
assert(getMxQuarterKpiProfile('Q3').metricHeaders.some((h) => /RRR30/.test(h)), 'Q3 RRR30');
const q3Cards = getUnifiedQuarterKpiCards('Q3', flattenQuarterForDisplay(both.quarters.Q3));
assert(q3Cards.some((c) => c.label === 'RRR30 %'), 'Q3 cards use RRR30');

const merged = mergeUnifiedMxQuarters(
  { Q1: { present: true, finalResult: 88, metrics: {} } },
  { Q1: { present: true, finalResult: 10, metrics: {} }, Q3: { present: true, finalResult: 99, metrics: {} } },
);
assert(merged.conflicts.length === 1, 'historical conflict');
assert(merged.quarters.Q1.finalResult === 88, 'preserve Q1');
assert(merged.quarters.Q3.finalResult === 99, 'apply Q3');

const q3Only = recomputeUnifiedDerivedScores({
  product: 'MX',
  quarters: {
    Q3: { present: true, finalResult: 92.5, metrics: {} },
  },
});
assert(q3Only.tcsScore === 92.5, 'Q3-only average is Q3 Actual (not 0)');
assert(Math.abs(getUnifiedQuarterGeneralTotal(q3Only, 'Q3') - 69.375) < 0.001, 'Q3-only GT = 75% of Actual');
assert(pickLatestQuarterWithFinal(q3Only) === 'Q3', 'latest with final is Q3');

const q12 = recomputeUnifiedDerivedScores({
  product: 'MX',
  quarters: {
    Q1: { present: true, finalResult: 80, metrics: {} },
    Q2: { present: true, finalResult: 100, metrics: {} },
  },
});
assert(Math.abs(q12.tcsScore - 90) < 0.001, 'Q1+Q2 Actual average');
assert(q12.tcsScore !== 0, 'never coerce to 0');
assert(Math.abs(getUnifiedQuarterGeneralTotal(q12, 'Q2') - (80 * 0.25 + 100 * 0.75)) < 0.001, 'Q2 GT from Actuals');

const wb = buildUnifiedEngineerTemplateWorkbook();
assert(wb.SheetNames.includes('Engineer_Wide'), 'template wide');
assert(wb.SheetNames.includes('Engineer_Summary'), 'template summary');
assert(wb.SheetNames.includes('Engineer_KPI_Detail'), 'template detail');
const wideHeaders = XLSX.utils.sheet_to_json(wb.Sheets.Engineer_Wide, { header: 1 })[0];
assert(wideHeaders.some((h) => String(h).startsWith('Q3 -')), 'template includes Q3');
assert(wideHeaders.some((h) => String(h).startsWith('Q4 -')), 'template includes Q4');
assert(wideHeaders.includes('Q1 Actual'), 'template includes Q1 Actual trailer');
assert(wideHeaders.includes('Q3 General Total'), 'template includes Q3 General Total trailer');

console.log('OK — unified Engineer_Wide parser checks passed');
console.log(JSON.stringify({
  bothAvg: avg,
  q1only: { Q1: q1only.quarters.Q1.finalResult, Q2: q1only.quarters.Q2.present },
  q2only: { present: q2only.quarters.Q2.present, final: q2only.quarters.Q2.finalResult },
  q3Final: both.quarters.Q3.finalResult,
}, null, 2));
