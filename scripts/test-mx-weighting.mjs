/**
 * MX Actual vs General Total methodology tests (no Firebase / no prod writes).
 * Run: node scripts/test-mx-weighting.mjs
 */
import {
  computeMxGeneralTotal,
  computeActualImprovement,
  isEligibleForMxWinnerRanking,
  isMxWeightingApplicable,
  applyMxWeightingToQuarters,
} from '../src/lib/tcsMxWeighting.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function nearly(a, b, tol = 1e-9) {
  return Math.abs(Number(a) - Number(b)) <= tol;
}

// Product gate
assert(isMxWeightingApplicable('MX'), 'MX applicable');
assert(!isMxWeightingApplicable('DA'), 'DA not applicable');
assert(!isMxWeightingApplicable('AV'), 'AV not applicable');

// Mandatory validation examples (Q3)
const cases = [
  {
    name: 'Test Case 1',
    actuals: { Q1: null, Q2: 91.846153846, Q3: 110 },
    expected: 100.869230769,
  },
  {
    name: 'Test Case 2',
    actuals: { Q1: null, Q2: 100, Q3: 110 },
    expected: 102.5,
  },
  {
    name: 'Test Case 3',
    actuals: { Q1: null, Q2: null, Q3: 100 },
    expected: 75,
  },
  {
    name: 'Test Case 4',
    actuals: { Q1: 100, Q2: 100, Q3: 100 },
    expected: 100,
  },
];

for (const tc of cases) {
  const got = computeMxGeneralTotal({ quarterKey: 'Q3', actuals: tc.actuals });
  assert(got.ok, `${tc.name}: should be ok`);
  assert(nearly(got.generalTotal, tc.expected), `${tc.name}: expected ${tc.expected}, got ${got.generalTotal}`);
}

// Missing current-quarter Actual → no GT / not eligible
const missCurrent = computeMxGeneralTotal({
  quarterKey: 'Q3',
  actuals: { Q1: 100, Q2: 100, Q3: null },
});
assert(!missCurrent.ok && missCurrent.generalTotal == null, 'missing Q3 Actual → no GT');
assert(!isEligibleForMxWinnerRanking('Q3', null, 75), 'exclude without current Actual');
assert(isEligibleForMxWinnerRanking('Q3', 100, 75), 'eligible with Actual + GT');
assert(!isEligibleForMxWinnerRanking('Q3', 100, null), 'exclude without GT');

// Missing historical → zero-fill only inside weighting; never redistribute
const q3miss = computeMxGeneralTotal({
  quarterKey: 'Q3',
  actuals: { Q1: null, Q2: null, Q3: 100 },
});
assert(q3miss.missingTreatedAsZero.includes('Q1') && q3miss.missingTreatedAsZero.includes('Q2'), 'track zero-fills');
assert(nearly(q3miss.components.find((c) => c.key === 'Q1').weight, 0.05), 'Q1 weight stays 5%');
assert(nearly(q3miss.components.find((c) => c.key === 'Q3').weight, 0.75), 'Q3 weight stays 75%');

// Q2 formula
const q2 = computeMxGeneralTotal({
  quarterKey: 'Q2',
  actuals: { Q1: null, Q2: 100 },
});
assert(nearly(q2.generalTotal, 75), 'Q2 with missing Q1 → 75');

// Q1: do not fabricate Q4 2025 — identity when prior year Q4 missing
const q1id = computeMxGeneralTotal({
  quarterKey: 'Q1',
  actuals: { Q1: 86.71525 },
  priorYearQ4Actual: null,
});
assert(nearly(q1id.generalTotal, 86.71525), 'Q1 GT = Actual when Q4 2025 missing');
assert(q1id.reason === 'prior_year_q4_unavailable_identity', 'identity reason');

const q1w = computeMxGeneralTotal({
  quarterKey: 'Q1',
  actuals: { Q1: 100 },
  priorYearQ4Actual: 80,
});
assert(nearly(q1w.generalTotal, 80 * 0.25 + 100 * 0.75), 'Q1 with prior Q4');

// Q4 pending
const q4 = computeMxGeneralTotal({ quarterKey: 'Q4', actuals: { Q4: 90 } });
assert(q4.pending && q4.generalTotal == null, 'Q4 weighting pending');

// Never re-weight General Total: applyMxWeighting uses Actuals only
const applied = applyMxWeightingToQuarters({
  quarters: {
    Q1: { present: true, actualResult: null, finalResult: 999 },
    Q2: { present: true, actualResult: 100, finalResult: 999 },
    Q3: { present: true, actualResult: 110, finalResult: 999 },
    Q4: { present: false },
  },
  sourceGeneralTotals: { Q3: 102.5 },
});
assert(nearly(applied.quarters.Q3.generalTotal, 102.5), 'GT from Actuals not from Final Result');
assert(applied.discrepancies.length === 0, 'matches source GT');

const disc = applyMxWeightingToQuarters({
  quarters: {
    Q1: { present: true, actualResult: 100 },
    Q2: { present: true, actualResult: 100 },
    Q3: { present: true, actualResult: 100, sourceGeneralTotal: 99 },
    Q4: { present: false },
  },
});
assert(disc.discrepancies.length === 1, 'report source discrepancy');
assert(nearly(disc.discrepancies[0].calculatedGeneralTotal, 100), 'calculated 100');

// Improvement uses Actual only
assert(nearly(computeActualImprovement(90, 100), 10), 'improvement');
assert(computeActualImprovement(null, 100) == null, 'improvement needs both Actuals');

// DA product short-circuit
const da = applyMxWeightingToQuarters({
  product: 'DA',
  quarters: { Q3: { present: true, actualResult: 100 } },
});
assert(da.weightingApplied === false, 'DA skipped');

console.log(JSON.stringify({ ok: true, cases: cases.length }, null, 2));
