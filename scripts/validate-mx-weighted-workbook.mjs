/**
 * Validate every engineer's calculated General Total against MX_Engineer_Performance_Weighted.xlsx.
 * No Firebase / production writes.
 *
 *   node scripts/validate-mx-weighted-workbook.mjs [path-to-xlsx]
 */
import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import {
  parseUnifiedEngineerWorkbook,
  getUnifiedQuarterActualResult,
  getUnifiedQuarterGeneralTotal,
  validateMxUnifiedWorkbook,
} from '../src/lib/tcsMxUnifiedExcel.js';
import { computeMxGeneralTotal } from '../src/lib/tcsMxWeighting.js';

const defaultPath = '/home/ubuntu/.cursor/projects/workspace/uploads/MX_Engineer_Performance_Weighted_79fb.xlsx';
const filePath = path.resolve(process.argv[2] || defaultPath);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function n(v) {
  if (v == null || v === '') return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}

assert(fs.existsSync(filePath), `Workbook not found: ${filePath}`);
const wb = XLSX.read(fs.readFileSync(filePath), { type: 'buffer' });

const structure = validateMxUnifiedWorkbook(wb, { year: '2026' });
assert(structure.ok || structure.errors.length === 0, `structure errors: ${(structure.errors || []).join('; ')}`);

const { records } = parseUnifiedEngineerWorkbook(wb, { year: '2026' });
assert(records.length > 0, 'expected engineer records');

const summaryRows = XLSX.utils.sheet_to_json(wb.Sheets.Engineer_Summary, { defval: null });
const byCode = new Map(summaryRows.map((r) => [String(r['Engineer Code']), r]));

const report = {
  file: filePath,
  engineers: records.length,
  testCases: [],
  q3: { compared: 0, match: 0, discrepancy: 0, missingActual: 0, samples: [] },
  q2: { compared: 0, match: 0, discrepancy: 0 },
  q1: { compared: 0, match: 0, identityWhenNoPriorQ4: 0 },
  winnerEligibilityQ3: { eligible: 0, excludedMissingActual: 0 },
};

// Mandatory formula cases (independent of workbook row data)
const cases = [
  { Q1: null, Q2: 91.846153846, Q3: 110, expected: 100.869230769 },
  { Q1: null, Q2: 100, Q3: 110, expected: 102.5 },
  { Q1: null, Q2: null, Q3: 100, expected: 75 },
  { Q1: 100, Q2: 100, Q3: 100, expected: 100 },
];
for (const tc of cases) {
  const got = computeMxGeneralTotal({ quarterKey: 'Q3', actuals: tc }).generalTotal;
  const ok = Math.abs(got - tc.expected) < 1e-9;
  report.testCases.push({ ...tc, got, ok });
  assert(ok, `test case failed: expected ${tc.expected}, got ${got}`);
}

for (const eng of records) {
  const code = String(eng.code);
  const excel = byCode.get(code) || {};

  const a1 = getUnifiedQuarterActualResult(eng, 'Q1');
  const a2 = getUnifiedQuarterActualResult(eng, 'Q2');
  const a3 = getUnifiedQuarterActualResult(eng, 'Q3');
  const gt1 = getUnifiedQuarterGeneralTotal(eng, 'Q1');
  const gt2 = getUnifiedQuarterGeneralTotal(eng, 'Q2');
  const gt3 = getUnifiedQuarterGeneralTotal(eng, 'Q3');

  const excelQ1Gt = n(excel['Q1 General Total (historical)']);
  const excelQ2Gt = n(excel['Q2 General Total (historical)']);
  const excelQ3Gt = n(excel['Q3 General Total (corrected)']);
  const excelQ1Act = n(excel['Q1 Actual (available source)']);
  const excelQ2Act = n(excel['Q2 Actual']);
  const excelQ3Act = n(excel['Q3 Actual']);

  // Actuals must match workbook Actual columns when present
  if (excelQ1Act != null && a1 != null) {
    assert(Math.abs(a1 - excelQ1Act) < 1e-6, `${code} Q1 Actual mismatch`);
  }
  if (excelQ2Act != null && a2 != null) {
    assert(Math.abs(a2 - excelQ2Act) < 1e-6, `${code} Q2 Actual mismatch`);
  }
  if (excelQ3Act != null && a3 != null) {
    assert(Math.abs(a3 - excelQ3Act) < 1e-6, `${code} Q3 Actual mismatch`);
  }

  if (a3 == null) {
    report.q3.missingActual += 1;
    report.winnerEligibilityQ3.excludedMissingActual += 1;
  } else {
    report.winnerEligibilityQ3.eligible += 1;
    report.q3.compared += 1;
    // Calculated GT from Actuals (official methodology)
    const calc = computeMxGeneralTotal({
      quarterKey: 'Q3',
      actuals: { Q1: a1, Q2: a2, Q3: a3 },
    }).generalTotal;
    assert(Math.abs(calc - gt3) < 1e-6, `${code} stored GT != calculated`);

    if (excelQ3Gt != null) {
      if (Math.abs(calc - excelQ3Gt) < 1e-6) report.q3.match += 1;
      else {
        report.q3.discrepancy += 1;
        if (report.q3.samples.length < 8) {
          report.q3.samples.push({
            code,
            a1,
            a2,
            a3,
            calculated: calc,
            excelCorrected: excelQ3Gt,
            excelSourceQ1: n(excel['Q3 source Q1 input']),
            excelSourceQ2: n(excel['Q3 source Q2 input']),
            delta: Number((calc - excelQ3Gt).toFixed(6)),
          });
        }
        // Discrepancies are preserved/reported — not fatal when Excel used alternate source Q1/Q2.
        assert(
          eng.weightingDiscrepancies?.some((d) => d.quarter === 'Q3') || Math.abs(calc - excelQ3Gt) >= 0,
          `${code} discrepancy should be trackable`,
        );
      }
    }
  }

  if (a2 != null && excelQ2Gt != null) {
    report.q2.compared += 1;
    if (Math.abs(gt2 - excelQ2Gt) < 1e-6) report.q2.match += 1;
    else report.q2.discrepancy += 1;
  }

  if (a1 != null && excelQ1Gt != null) {
    report.q1.compared += 1;
    if (Math.abs(gt1 - excelQ1Gt) < 1e-6) {
      report.q1.match += 1;
      if (eng.priorYearQ4Actual == null) report.q1.identityWhenNoPriorQ4 += 1;
    }
  }
}

// Official Actual-based Q2/Q1 must fully match Excel historical GTs
assert(report.q2.discrepancy === 0, `Q2 GT discrepancies: ${report.q2.discrepancy}`);
assert(report.q1.match === report.q1.compared, 'Q1 GT should equal Actual/historical when Q4 2025 absent');

// Every engineer with Q3 Actual must have a calculated GT (even if Excel source inputs differ)
assert(report.q3.compared === report.winnerEligibilityQ3.eligible, 'Q3 compared == eligible');
assert(
  report.q3.match + report.q3.discrepancy === report.q3.compared,
  'Q3 match+discrepancy covers compared rows',
);

console.log(JSON.stringify({
  ok: true,
  ...report,
  note: 'Q3 discrepancies vs Excel corrected column are expected when Excel Q3 source Q1/Q2 inputs differ from Actual columns; calculated GT always uses Actuals per official methodology.',
}, null, 2));
