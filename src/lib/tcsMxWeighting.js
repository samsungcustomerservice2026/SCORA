/**
 * MX-only Actual Quarterly Result vs General Total (accumulated weighted) methodology.
 * Do NOT apply these weights to DA or AV.
 *
 * Official 2026 weights:
 *   Q1 GT = (Q4 2025 Actual × 25%) + (Q1 Actual × 75%)
 *   Q2 GT = (Q1 Actual × 25%) + (Q2 Actual × 75%)
 *   Q3 GT = (Q1 Actual × 5%) + (Q2 Actual × 20%) + (Q3 Actual × 75%)
 *   Q4 GT = pending confirmation
 *
 * Missing historical Actuals are treated as 0 only inside the weighted sum — weights are
 * never redistributed. Stored Actuals stay null when missing. Q4 2025 is never fabricated:
 * when it is absent, Q1 General Total equals Q1 Actual (identity; no 0×25% penalty).
 */

export const MX_WEIGHTING_PRODUCT = 'MX';

/** @typedef {'Q1'|'Q2'|'Q3'|'Q4'} MxQuarterKey */

export const MX_GENERAL_TOTAL_WEIGHTS = Object.freeze({
  Q1: Object.freeze({ priorYearQ4: 0.25, Q1: 0.75 }),
  Q2: Object.freeze({ Q1: 0.25, Q2: 0.75 }),
  Q3: Object.freeze({ Q1: 0.05, Q2: 0.2, Q3: 0.75 }),
  Q4: null, // pending confirmation
});

export function isMxWeightingApplicable(product) {
  return String(product || '').trim().toUpperCase() === MX_WEIGHTING_PRODUCT;
}

export function parseNullableScore(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'string' && /^\s*(n\/?a|null|nil|-|—|–)\s*$/i.test(value)) return null;
  const n = typeof value === 'number' ? value : Number(String(value).trim().replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** Missing historical inputs become 0 inside a weighted sum only — never rewrite stored Actuals. */
export function zeroFillForWeighting(actual) {
  const n = parseNullableScore(actual);
  return n == null ? 0 : n;
}

/**
 * Quarter-to-quarter improvement uses Actual scores only (never General Total).
 * @returns {number|null}
 */
export function computeActualImprovement(previousActual, currentActual) {
  const prev = parseNullableScore(previousActual);
  const curr = parseNullableScore(currentActual);
  if (prev == null || curr == null) return null;
  return Number((curr - prev).toFixed(6));
}

/**
 * Compute MX General Total for one quarter from Actual quarterly results.
 * Never multiplies an already-weighted General Total by another factor.
 *
 * @param {object} args
 * @param {MxQuarterKey|string} args.quarterKey
 * @param {{ Q1?: number|null, Q2?: number|null, Q3?: number|null, Q4?: number|null }} args.actuals
 * @param {number|null|undefined} args.priorYearQ4Actual Q4 of previous year (for Q1 only); never fabricated
 * @param {string} [args.product='MX']
 */
export function computeMxGeneralTotal({
  quarterKey,
  actuals = {},
  priorYearQ4Actual = null,
  product = MX_WEIGHTING_PRODUCT,
} = {}) {
  const q = String(quarterKey || '').toUpperCase();
  if (!isMxWeightingApplicable(product)) {
    return {
      ok: false,
      pending: false,
      applicable: false,
      generalTotal: null,
      components: [],
      missingTreatedAsZero: [],
      reason: 'weighting_not_applicable',
    };
  }

  const weights = MX_GENERAL_TOTAL_WEIGHTS[q];
  if (weights == null) {
    return {
      ok: false,
      pending: true,
      applicable: true,
      generalTotal: null,
      components: [],
      missingTreatedAsZero: [],
      reason: 'q4_weighting_pending',
    };
  }

  const a1 = parseNullableScore(actuals.Q1);
  const a2 = parseNullableScore(actuals.Q2);
  const a3 = parseNullableScore(actuals.Q3);
  const a4 = parseNullableScore(actuals.Q4);
  const priorQ4 = parseNullableScore(priorYearQ4Actual);

  if (q === 'Q1') {
    if (a1 == null) {
      return {
        ok: false,
        pending: false,
        applicable: true,
        generalTotal: null,
        components: [],
        missingTreatedAsZero: [],
        reason: 'missing_current_quarter_actual',
      };
    }
    // Do not fabricate Q4 2025: when absent, Q1 GT = Q1 Actual (Excel historical behavior).
    if (priorQ4 == null) {
      return {
        ok: true,
        pending: false,
        applicable: true,
        generalTotal: a1,
        components: [
          { key: 'priorYearQ4', weight: weights.priorYearQ4, actual: null, contribution: null, skipped: true },
          { key: 'Q1', weight: weights.Q1, actual: a1, contribution: a1, skipped: false },
        ],
        missingTreatedAsZero: [],
        reason: 'prior_year_q4_unavailable_identity',
      };
    }
    const cPrior = priorQ4 * weights.priorYearQ4;
    const cQ1 = a1 * weights.Q1;
    return {
      ok: true,
      pending: false,
      applicable: true,
      generalTotal: cPrior + cQ1,
      components: [
        { key: 'priorYearQ4', weight: weights.priorYearQ4, actual: priorQ4, contribution: cPrior, skipped: false },
        { key: 'Q1', weight: weights.Q1, actual: a1, contribution: cQ1, skipped: false },
      ],
      missingTreatedAsZero: [],
      reason: 'ok',
    };
  }

  if (q === 'Q2') {
    if (a2 == null) {
      return {
        ok: false,
        pending: false,
        applicable: true,
        generalTotal: null,
        components: [],
        missingTreatedAsZero: [],
        reason: 'missing_current_quarter_actual',
      };
    }
    const missing = [];
    if (a1 == null) missing.push('Q1');
    const c1 = zeroFillForWeighting(a1) * weights.Q1;
    const c2 = a2 * weights.Q2;
    return {
      ok: true,
      pending: false,
      applicable: true,
      generalTotal: c1 + c2,
      components: [
        { key: 'Q1', weight: weights.Q1, actual: a1, contribution: c1, skipped: false },
        { key: 'Q2', weight: weights.Q2, actual: a2, contribution: c2, skipped: false },
      ],
      missingTreatedAsZero: missing,
      reason: 'ok',
    };
  }

  if (q === 'Q3') {
    if (a3 == null) {
      return {
        ok: false,
        pending: false,
        applicable: true,
        generalTotal: null,
        components: [],
        missingTreatedAsZero: [],
        reason: 'missing_current_quarter_actual',
      };
    }
    const missing = [];
    if (a1 == null) missing.push('Q1');
    if (a2 == null) missing.push('Q2');
    const c1 = zeroFillForWeighting(a1) * weights.Q1;
    const c2 = zeroFillForWeighting(a2) * weights.Q2;
    const c3 = a3 * weights.Q3;
    return {
      ok: true,
      pending: false,
      applicable: true,
      generalTotal: c1 + c2 + c3,
      components: [
        { key: 'Q1', weight: weights.Q1, actual: a1, contribution: c1, skipped: false },
        { key: 'Q2', weight: weights.Q2, actual: a2, contribution: c2, skipped: false },
        { key: 'Q3', weight: weights.Q3, actual: a3, contribution: c3, skipped: false },
      ],
      missingTreatedAsZero: missing,
      reason: 'ok',
    };
  }

  return {
    ok: false,
    pending: false,
    applicable: true,
    generalTotal: null,
    components: [],
    missingTreatedAsZero: [],
    reason: 'unsupported_quarter',
  };
}

/**
 * Apply MX weighting across Q1–Q4 for one engineer. Mutates nothing; returns new quarters map
 * plus discrepancy reports when source (Excel) General Totals differ from the calculated ones.
 */
export function applyMxWeightingToQuarters({
  quarters = {},
  priorYearQ4Actual = null,
  product = MX_WEIGHTING_PRODUCT,
  sourceGeneralTotals = {},
  tolerance = 1e-6,
} = {}) {
  if (!isMxWeightingApplicable(product)) {
    return { quarters, discrepancies: [], weightingApplied: false };
  }

  const actuals = {
    Q1: parseNullableScore(quarters.Q1?.actualResult),
    Q2: parseNullableScore(quarters.Q2?.actualResult),
    Q3: parseNullableScore(quarters.Q3?.actualResult),
    Q4: parseNullableScore(quarters.Q4?.actualResult),
  };

  const next = { ...quarters };
  const discrepancies = [];

  for (const q of ['Q1', 'Q2', 'Q3', 'Q4']) {
    const prev = quarters[q] && typeof quarters[q] === 'object' ? { ...quarters[q] } : { present: false, metrics: {} };
    const computed = computeMxGeneralTotal({
      quarterKey: q,
      actuals,
      priorYearQ4Actual,
      product,
    });

    const sourceGt = parseNullableScore(
      sourceGeneralTotals[q] ?? prev.sourceGeneralTotal,
    );

    let generalTotal = computed.generalTotal;
    if (computed.pending) {
      generalTotal = null;
    }

    // Preserve Excel/source GT for audit when present.
    if (sourceGt != null) {
      prev.sourceGeneralTotal = sourceGt;
      if (generalTotal != null && Math.abs(generalTotal - sourceGt) > tolerance) {
        discrepancies.push({
          quarter: q,
          calculatedGeneralTotal: generalTotal,
          sourceGeneralTotal: sourceGt,
          delta: Number((generalTotal - sourceGt).toFixed(6)),
          actuals: { ...actuals, priorYearQ4Actual: parseNullableScore(priorYearQ4Actual) },
          missingTreatedAsZero: computed.missingTreatedAsZero,
          reason: computed.reason,
        });
      }
    }

    prev.actualResult = actuals[q];
    prev.generalTotal = generalTotal;
    prev.weighting = {
      pending: Boolean(computed.pending),
      reason: computed.reason,
      components: computed.components,
      missingTreatedAsZero: computed.missingTreatedAsZero,
    };

    // finalResult stays as General Total when available (Excel Final Result == GT for Q2/Q3),
    // otherwise Actual — never a fabricated zero.
    if (generalTotal != null) prev.finalResult = generalTotal;
    else if (actuals[q] != null) prev.finalResult = actuals[q];
    else if (prev.finalResult != null && Number.isFinite(Number(prev.finalResult))) {
      /* keep legacy finalResult */
    } else {
      prev.finalResult = null;
    }

    next[q] = prev;
  }

  return { quarters: next, discrepancies, weightingApplied: true, actuals };
}

/**
 * Winner ranking eligibility: current-quarter Actual required; rank by General Total.
 * Missing prior-quarter Actuals do NOT exclude the engineer.
 */
export function isEligibleForMxWinnerRanking(quarterKey, actualResult, generalTotal) {
  const actual = parseNullableScore(actualResult);
  const gt = parseNullableScore(generalTotal);
  if (actual == null) return false;
  if (gt == null) return false;
  return true;
}

export function compareMxGeneralTotalScores(a, b) {
  const na = parseNullableScore(a);
  const nb = parseNullableScore(b);
  if (na == null && nb == null) return 0;
  if (na == null) return 1;
  if (nb == null) return -1;
  return nb - na;
}
