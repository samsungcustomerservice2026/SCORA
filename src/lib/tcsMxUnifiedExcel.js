/**
 * TCS MX unified engineer workbook (MX_Engineer_Performance_Unified_3_Sheets.xlsx).
 * Primary sheet: Engineer_Wide — one row per engineer, Q1–Q4 column blocks.
 *
 * Weighted workbooks may also carry trailer columns:
 *   Q4 2025 Actual (input), Qn Actual, Qn General Total — see tcsMxWeighting.js.
 */
import * as XLSX from 'xlsx';
import { DEFAULT_ENGINEER_PHOTO_URL } from '../constants.js';
import {
  applyMxWeightingToQuarters,
  isMxWeightingApplicable,
  parseNullableScore,
} from './tcsMxWeighting.js';

export const TCS_MX_UNIFIED_FORMAT = 'unified_wide';
export const TCS_MX_UNIFIED_WIDE_SHEET = 'Engineer_Wide';
export const TCS_MX_UNIFIED_SUMMARY_SHEET = 'Engineer_Summary';
export const TCS_MX_UNIFIED_KPI_DETAIL_SHEET = 'Engineer_KPI_Detail';
export const TCS_MX_UNIFIED_TEMPLATE_FILENAME = 'MX_Engineer_Performance_Unified_3_Sheets.xlsx';
/** Served from /public for admin “Download template” (Q1–Q4). */
export const TCS_MX_UNIFIED_TEMPLATE_PUBLIC_PATH = `/templates/${TCS_MX_UNIFIED_TEMPLATE_FILENAME}`;
export const TCS_MX_UNIFIED_QUARTER_KEYS = ['Q1', 'Q2', 'Q3', 'Q4'];
/** Cache-bust when the checked-in workbook changes. */
export const TCS_MX_UNIFIED_TEMPLATE_VERSION = 'q3-2026-weighted-actual-gt';

/** Trailer columns for Actual vs General Total (weighted methodology). */
export const TCS_MX_WEIGHTED_TRAILER_HEADERS = [
  'Q4 2025 Actual (input)',
  'Q1 Actual',
  'Q2 Actual',
  'Q3 Actual',
  'Q4 Actual',
  'Q1 General Total',
  'Q2 General Total',
  'Q3 General Total',
  'Q4 General Total',
];

export const QUARTER_END_MONTH = {
  Q1: 'March',
  Q2: 'June',
  Q3: 'September',
  Q4: 'December',
};

export const TCS_MX_UNIFIED_WIDE_GENERAL_HEADERS = [
  'Engineer Code',
  'Engineer Username',
  'ASC Code',
  'ASC Name',
  'Product',
];

/** Canonical Q1 metric headers (exact labels from the redesigned workbook). */
export const TCS_MX_UNIFIED_Q1_METRIC_HEADERS = [
  'SSR %',
  'SSR Score',
  'RRR90 %',
  'RRR90 Score',
  'Repair Cases',
  'IQC Skip %',
  'IQC Score',
  'Core Parts %',
  'Core Parts Score',
  'MPU %',
  'Training (of 300)',
  'Training Score',
  'Bonus',
  'DRNPS %',
  'Exam',
  'TCS Score',
  'Engineer Evaluation (pre-bonus)',
  'Final Result',
];

/** Canonical Q2+ metric headers (Q2 / Q3 / Q4 share the same criteria set). */
export const TCS_MX_UNIFIED_Q2_METRIC_HEADERS = [
  'LCD/OCTA %',
  'OCTA Points',
  'PBA %',
  'PBA Points',
  'OCTA or PBA % (combined)',
  'Multi Parts (P+L) %',
  'Multi Parts Points',
  'IQC Skip %',
  'IQC Skip Points',
  'RRR30 %',
  'RRR30 Points',
  'Training (of 300)',
  'Training Points',
  'DRNPS %',
  'DRNPS Points',
  'Maintenance Mode %',
  'Maintenance Mode Points',
  'OQC Fail %',
  'OQC Points',
  'Total Points (pre-blend)',
  'Final Result',
];

export const TCS_MX_UNIFIED_Q3_METRIC_HEADERS = [...TCS_MX_UNIFIED_Q2_METRIC_HEADERS];
export const TCS_MX_UNIFIED_Q4_METRIC_HEADERS = [...TCS_MX_UNIFIED_Q2_METRIC_HEADERS];

/**
 * Reusable quarter KPI architecture.
 * Q1 keeps the original methodology; Q2/Q3/Q4 share one structure (do not mix RRR90 with RRR30).
 */
export const MX_QUARTER_KPI_PROFILES = {
  Q1: {
    id: 'q1_legacy',
    label: 'Q1 evaluation criteria',
    blurb: 'SSR % · RRR90 % · IQC Skip % · Core Parts · MPU % · DRNPS % · Exam',
    metricHeaders: TCS_MX_UNIFIED_Q1_METRIC_HEADERS,
    cardKeys: [
      { label: 'SSR %', from: 'ssrScore', type: 'pct' },
      { label: 'RRR90 %', from: 'rrrScore', type: 'pct' },
      { label: 'IQC Skip %', from: 'iqcSkipRatio', type: 'pct' },
      { label: 'Core Parts %', from: 'corePartsScore', type: 'pct' },
      { label: 'Core Parts Score', from: 'corePartsPoints', type: 'num' },
      { label: 'MPU %', from: 'multiPartsRatio', type: 'pct' },
      { label: 'DRNPS %', from: 'drnpsScore', type: 'pct' },
      { label: 'Exam', from: 'examScore', type: 'num' },
    ],
  },
  Q2: {
    id: 'q2_plus_unified',
    label: 'Q2 evaluation criteria',
    blurb: 'LCD/OCTA % · PBA % · Multi Parts % · IQC Skip % · RRR30 % · Training · DRNPS % · Maintenance % · OQC Fail %',
    metricHeaders: TCS_MX_UNIFIED_Q2_METRIC_HEADERS,
    cardKeys: [
      { label: 'LCD/OCTA %', fromRaw: ['lcdocta', 'lcdoctapercent'], type: 'pct' },
      { label: 'PBA %', fromRaw: ['pba', 'pbapercent'], type: 'pct' },
      { label: 'OCTA or PBA % (combined)', fromRaw: ['octaorpba', 'octaorpbapercentcombined'], type: 'pct' },
      { label: 'Multi Parts (P+L) %', from: 'multiPartsRatio', type: 'pct' },
      { label: 'IQC Skip %', from: 'iqcSkipRatio', type: 'pct' },
      { label: 'RRR30 %', from: 'rrrScore', type: 'pct' },
      { label: 'Training (of 300)', from: 'q1TrainingScore', type: 'num' },
      { label: 'DRNPS %', from: 'drnpsScore', type: 'pct' },
      { label: 'Maintenance Mode %', from: 'maintenanceModeRatio', type: 'pct' },
      { label: 'OQC Fail %', from: 'oqcPassRate', type: 'pct' },
    ],
  },
};

MX_QUARTER_KPI_PROFILES.Q3 = {
  ...MX_QUARTER_KPI_PROFILES.Q2,
  id: 'q3_unified',
  label: 'Q3 evaluation criteria',
  metricHeaders: TCS_MX_UNIFIED_Q3_METRIC_HEADERS,
};
MX_QUARTER_KPI_PROFILES.Q4 = {
  ...MX_QUARTER_KPI_PROFILES.Q2,
  id: 'q4_unified',
  label: 'Q4 evaluation criteria',
  metricHeaders: TCS_MX_UNIFIED_Q4_METRIC_HEADERS,
};

/** Quarters whose Final Result must not be silently overwritten on re-import. */
export const MX_HISTORICAL_PROTECTED_QUARTERS = ['Q1', 'Q2'];

const MONTH_ORDER = Object.values(QUARTER_END_MONTH);

export function normalizeMxEngineerCode(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits && /^\d+$/.test(raw.replace(/\s/g, ''))) return digits;
  return raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

export function getMxQuarterKpiProfile(quarterKey) {
  const q = String(quarterKey || '').toUpperCase();
  return MX_QUARTER_KPI_PROFILES[q] || MX_QUARTER_KPI_PROFILES.Q2;
}

function normalizeHeader(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cell(rows, rowIdx, colIdx) {
  if (colIdx < 0) return '';
  const r = rows[rowIdx] || [];
  const v = r[colIdx];
  return v === undefined || v === null ? '' : v;
}

function isBlankCell(value) {
  if (value === undefined || value === null) return true;
  const s = String(value).trim();
  return !s || /^n\/?a$/i.test(s) || /^-$/.test(s);
}

function isAbsentQuarterMarker(value) {
  const s = String(value ?? '').trim().toLowerCase();
  if (!s) return false;
  return /no\s*q[1-4]\s*record/.test(s) || /not\s*computable/.test(s) || /no\s*q[1-4]\s*baseline/.test(s);
}

/** Parse numeric cells; returns null for blank / text markers (does not coerce to 0). */
export function parseNullableNumber(value) {
  if (isBlankCell(value) || isAbsentQuarterMarker(value)) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const s = String(value).trim().replace(/%/g, '').replace(/,/g, '');
  if (!s || /^#/i.test(s)) return null;
  const n = parseFloat(s.replace(/[^0-9.\-eE]/g, ''));
  return Number.isFinite(n) ? n : null;
}

/**
 * Display percent convention: 21.875 (not 0.21875).
 * Only scale when the header is a % column and raw value is in (0, 1].
 */
export function toDisplayPercent(raw, headerLabel = '') {
  const n = parseNullableNumber(raw);
  if (n == null) return null;
  const isPctHeader = String(headerLabel).includes('%');
  if (isPctHeader && n > 0 && n <= 1) {
    return Number((n * 100).toFixed(6));
  }
  return n;
}

function slugMetric(label) {
  return normalizeHeader(label);
}

function parseQuarterPrefix(header) {
  const m = String(header || '').trim().match(/^Q([1-4])\s*[-–—:]\s*(.+)$/i);
  if (!m) return null;
  return { quarter: `Q${m[1]}`, metric: String(m[2]).trim() };
}

export function isUnifiedEngineerRecord(eng) {
  if (!eng) return false;
  // DA/AV also uses quarters{} — never treat those docs as MX Engineer_Wide.
  if (eng.format === 'da_av_quarterly_wide') return false;
  if (eng.format === TCS_MX_UNIFIED_FORMAT) return true;
  if (eng.format && eng.format !== TCS_MX_UNIFIED_FORMAT) return false;
  const q1m = eng?.quarters?.Q1?.metrics;
  if (q1m && ('chatbot' in q1m || 'linkageRatio' in q1m || 'accCoreParts' in q1m)) return false;
  const q2m = eng?.quarters?.Q2?.metrics;
  if (q2m && ('rnps' in q2m || 'stCon' in q2m || 'repairVolume' in q2m || 'totalPoints' in q2m)) return false;
  return Boolean(eng?.quarters && typeof eng.quarters === 'object');
}

export function emptyUnifiedQuarterBlock(notes = '') {
  return {
    present: false,
    finalResult: null,
    actualResult: null,
    generalTotal: null,
    sourceGeneralTotal: null,
    metrics: {},
    notes: notes || '',
  };
}

/** Ensure Q1–Q4 keys always exist on a quarters map (missing ≠ zero). */
export function normalizeUnifiedQuarters(quarters = {}) {
  const out = {};
  for (const q of TCS_MX_UNIFIED_QUARTER_KEYS) {
    const block = quarters?.[q] || quarters?.[q.toLowerCase()];
    out[q] = block && typeof block === 'object' ? { ...emptyUnifiedQuarterBlock(), ...block } : emptyUnifiedQuarterBlock();
  }
  return out;
}

export function listPresentQuarters(eng) {
  const quarters = normalizeUnifiedQuarters(eng?.quarters || {});
  return TCS_MX_UNIFIED_QUARTER_KEYS.filter((q) => {
    const block = quarters[q];
    if (!block || block.present === false) return false;
    // Match DA/AV / GC behavior: empty Q4 cells (pending weighting, no Final) stay hidden.
    if (block.weighting?.pending && block.finalResult == null && block.actualResult == null) {
      return false;
    }
    return (
      (block.finalResult != null && Number.isFinite(Number(block.finalResult))) ||
      (block.actualResult != null && Number.isFinite(Number(block.actualResult))) ||
      (block.generalTotal != null && Number.isFinite(Number(block.generalTotal))) ||
      (block.present === true &&
        Object.values(block.metrics || {}).some((v) => v != null && Number.isFinite(Number(v))))
    );
  });
}

/** Always show Q1–Q4 tabs in search/dossier, merging any extra keys from the doc. */
export function listUnifiedQuarterKeys(eng) {
  const fromDoc = Object.keys(eng?.quarters || {}).filter((q) => /^Q[1-4]$/i.test(q));
  const merged = new Set([
    ...TCS_MX_UNIFIED_QUARTER_KEYS,
    ...fromDoc.map((q) => String(q).toUpperCase()),
  ]);
  return [...merged].sort();
}

/**
 * Actual Quarterly Result for a quarter (standalone performance).
 * Prefers explicit actualResult; falls back to pre-blend points / legacy final when needed.
 */
export function getUnifiedQuarterActualResult(eng, quarterKey) {
  const q = String(quarterKey || '').toUpperCase();
  const block = normalizeUnifiedQuarters(eng?.quarters || {})[q];
  if (!block) return null;
  const direct = parseNullableScore(block.actualResult);
  if (direct != null) return direct;
  const preBlend = parseNullableScore(block.metrics?.totalpointspreblend);
  if (preBlend != null) return preBlend;
  // Q1 legacy: Final Result historically equals Actual when no trailer Actual column exists.
  if (q === 'Q1') {
    const fr = parseNullableScore(block.finalResult);
    if (fr != null && parseNullableScore(block.generalTotal) == null) return fr;
  }
  return null;
}

/** Accumulated weighted General Total used for MX winner selection. */
export function getUnifiedQuarterGeneralTotal(eng, quarterKey) {
  const q = String(quarterKey || '').toUpperCase();
  const block = normalizeUnifiedQuarters(eng?.quarters || {})[q];
  if (!block) return null;
  const gt = parseNullableScore(block.generalTotal);
  if (gt != null) return gt;
  // Legacy rows may only have finalResult already equal to GT (post-weight workbooks).
  if (parseNullableScore(block.actualResult) != null && parseNullableScore(block.finalResult) != null) {
    const actual = parseNullableScore(block.actualResult);
    const fr = parseNullableScore(block.finalResult);
    if (actual != null && fr != null && Math.abs(actual - fr) > 1e-6) return fr;
  }
  return parseNullableScore(block.sourceGeneralTotal);
}

/**
 * Average Actual Results across every available quarter.
 * Missing quarters are skipped — never treated as 0. Used for performance history.
 */
export function getUnifiedAverageFinalResult(eng) {
  const quarters = normalizeUnifiedQuarters(eng?.quarters || {});
  const vals = TCS_MX_UNIFIED_QUARTER_KEYS
    .map((q) => getUnifiedQuarterActualResult({ ...eng, quarters }, q))
    .filter((v) => v != null && Number.isFinite(Number(v)))
    .map(Number);
  if (!vals.length) {
    // Legacy fallback: average finalResult when Actuals were never stored.
    const legacy = TCS_MX_UNIFIED_QUARTER_KEYS
      .map((q) => quarters[q]?.finalResult)
      .filter((v) => v != null && Number.isFinite(Number(v)))
      .map(Number);
    if (!legacy.length) return null;
    return Number((legacy.reduce((a, b) => a + b, 0) / legacy.length).toFixed(3));
  }
  return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(3));
}

/**
 * Display / history score for a quarter: Actual first, then legacy Final Result.
 * Winner ranking must use getUnifiedQuarterGeneralTotal instead.
 */
export function getUnifiedQuarterFinalResult(eng, quarterKey) {
  const actual = getUnifiedQuarterActualResult(eng, quarterKey);
  if (actual != null) return actual;
  const q = String(quarterKey || '').toUpperCase();
  const block = normalizeUnifiedQuarters(eng?.quarters || {})[q];
  if (!block) return null;
  const v = block.finalResult;
  if (v != null && Number.isFinite(Number(v))) return Number(v);
  return null;
}

export function engineerHasQuarter(eng, quarterKey) {
  const q = String(quarterKey || '').toUpperCase();
  const block = normalizeUnifiedQuarters(eng?.quarters || {})[q];
  if (!block) return false;
  if (block.present) return true;
  if (block.actualResult != null && Number.isFinite(Number(block.actualResult))) return true;
  if (block.generalTotal != null && Number.isFinite(Number(block.generalTotal))) return true;
  return block.finalResult != null && Number.isFinite(Number(block.finalResult));
}

/** Latest available quarter that has a numeric Actual (or legacy Final). */
export function pickLatestQuarterWithFinal(eng) {
  const keys = listPresentQuarters(eng);
  for (let i = keys.length - 1; i >= 0; i -= 1) {
    const q = keys[i];
    if (getUnifiedQuarterActualResult(eng, q) != null || getUnifiedQuarterFinalResult(eng, q) != null) return q;
  }
  return keys[keys.length - 1] || null;
}

/**
 * Ensure Actual/General Total fields are populated and MX weighting is applied.
 * Safe to call repeatedly; DA/AV products are left untouched by the weighting module.
 */
export function ensureMxWeightedQuarterScores(eng) {
  const quarters = normalizeUnifiedQuarters(eng?.quarters || {});
  const product = String(eng?.product || 'MX').toUpperCase();

  // Backfill Actual from metrics / legacy Final when trailer columns were absent.
  for (const q of TCS_MX_UNIFIED_QUARTER_KEYS) {
    const block = { ...quarters[q] };
    if (parseNullableScore(block.actualResult) == null) {
      const preBlend = parseNullableScore(block.metrics?.totalpointspreblend);
      if (preBlend != null) {
        block.actualResult = preBlend;
      } else if (
        parseNullableScore(block.generalTotal) == null &&
        parseNullableScore(block.sourceGeneralTotal) == null
      ) {
        // Legacy docs (pre-weighting): Final Result was the standalone quarterly score.
        const fr = parseNullableScore(block.finalResult);
        if (fr != null) block.actualResult = fr;
      }
    }
    quarters[q] = block;
  }

  if (!isMxWeightingApplicable(product)) {
    return { ...eng, quarters };
  }

  const sourceGeneralTotals = {};
  for (const q of TCS_MX_UNIFIED_QUARTER_KEYS) {
    sourceGeneralTotals[q] = quarters[q]?.sourceGeneralTotal ?? null;
  }

  const { quarters: weighted, discrepancies } = applyMxWeightingToQuarters({
    quarters,
    priorYearQ4Actual: eng?.priorYearQ4Actual ?? null,
    product,
    sourceGeneralTotals,
  });

  return {
    ...eng,
    quarters: normalizeUnifiedQuarters(weighted),
    weightingDiscrepancies: discrepancies,
  };
}

/** Recompute TCS / evaluation fields from available Actuals (null when none — never 0). */
export function recomputeUnifiedDerivedScores(eng) {
  let next = { ...eng, quarters: normalizeUnifiedQuarters(eng?.quarters || {}) };
  next = ensureMxWeightedQuarterScores(next);
  const avg = getUnifiedAverageFinalResult(next);
  const latest = pickLatestQuarterWithFinal(next) || 'Q1';
  return {
    ...next,
    format: TCS_MX_UNIFIED_FORMAT,
    engineerEvaluation: avg,
    tcsScore: avg,
    finalResultAvg: avg,
    quarter: latest,
    month: QUARTER_END_MONTH[latest] || eng.month || 'March',
  };
}

/** Map a calendar month name to Q1–Q4. */
export function monthNameToQuarter(monthName) {
  const m = String(monthName || '').toLowerCase();
  if (['january', 'february', 'march'].includes(m)) return 'Q1';
  if (['april', 'may', 'june'].includes(m)) return 'Q2';
  if (['july', 'august', 'september'].includes(m)) return 'Q3';
  if (['october', 'november', 'december'].includes(m)) return 'Q4';
  return '';
}

/**
 * Flatten a quarter block onto legacy field names used by existing MX KPI cards.
 * Missing values stay null (callers must not treat as 0).
 */
export function flattenQuarterForDisplay(quarterBlock) {
  if (!quarterBlock?.present) return null;
  const m = quarterBlock.metrics || {};
  const pick = (...keys) => {
    for (const k of keys) {
      if (m[k] != null && Number.isFinite(Number(m[k]))) return Number(m[k]);
    }
    return null;
  };
  const actual = parseNullableScore(quarterBlock.actualResult)
    ?? pick('totalpointspreblend')
    ?? null;
  const generalTotal = parseNullableScore(quarterBlock.generalTotal);
  return {
    finalResult: quarterBlock.finalResult,
    actualResult: actual,
    generalTotal,
    engineerEvaluation: actual ?? quarterBlock.finalResult,
    tcsScore: pick('tcsscore') ?? actual ?? quarterBlock.finalResult,
    ssrScore: pick('ssr', 'ssrpercent'),
    ssrPoints: pick('ssrscore'),
    rrrScore: pick('rrr90', 'rrr90percent', 'rrr30', 'rrr30percent'),
    rrrPoints: pick('rrr90score', 'rrr30points', 'rrr30score'),
    repairCasesCount: pick('repaircases'),
    iqcSkipRatio: pick('iqcskip', 'iqcskippercent'),
    iqcPoints: pick('iqcscore', 'iqcskippoints'),
    corePartsScore: pick('coreparts', 'corepartspercent', 'pba', 'pbapercent', 'lcdocta', 'lcdoctapercent', 'octaorpba', 'octaorpbapercentcombined'),
    corePartsPoints: pick('corepartsscore', 'pbapoints', 'octapoints'),
    multiPartsRatio: pick('mpu', 'mpupercent', 'multipartsp', 'multipartspl', 'multipartsplpercent'),
    multiPartsPoints: pick('multipartspoints'),
    q1TrainingScore: pick('trainingof300', 'training'),
    trainingPoints: pick('trainingscore', 'trainingpoints'),
    bonus: pick('bonus'),
    drnpsScore: pick('drnps', 'drnpspercent'),
    drnpsPoints: pick('drnpspoints'),
    examScore: pick('exam'),
    maintenanceModeRatio: pick('maintenancemode', 'maintenancemodepercent'),
    maintenancePoints: pick('maintenancemodepoints'),
    oqcPassRate: pick('oqcfail', 'oqcfailpercent'),
    oqcPoints: pick('oqcpoints'),
    totalPointsPreBlend: pick('totalpointspreblend'),
    engineerEvalPreBonus: pick('engineerevaluationprebonus'),
    notes: quarterBlock.notes || '',
    rawMetrics: m,
  };
}

/**
 * KPI cards for search/dossier — driven by MX_QUARTER_KPI_PROFILES (Q1 vs Q2/Q3/Q4).
 * Score/points tiles and Final Result are omitted (shown in the header instead).
 */
export function getUnifiedQuarterKpiCards(quarterKey, flat) {
  const profile = getMxQuarterKpiProfile(quarterKey);
  const m = flat?.rawMetrics || {};
  const read = (v) => (v == null || !Number.isFinite(Number(v)) ? null : Number(v));

  return (profile.cardKeys || []).map((card) => {
    let value = null;
    if (card.fromRaw) {
      for (const key of card.fromRaw) {
        if (m[key] != null && Number.isFinite(Number(m[key]))) {
          value = Number(m[key]);
          break;
        }
      }
    } else if (card.from) {
      value = read(flat?.[card.from]);
    }
    return { label: card.label, value, type: card.type || 'num' };
  });
}

/**
 * Merge incoming quarters onto an existing engineer doc.
 * Protects Q1/Q2 Actual / Final / General Total from silent overwrite when both sides have numeric scores.
 */
export function mergeUnifiedMxQuarters(existingQuarters = {}, incomingQuarters = {}, options = {}) {
  const protect = options.protectQuarters || MX_HISTORICAL_PROTECTED_QUARTERS;
  const tolerance = options.tolerance ?? 0.001;
  const merged = { ...(existingQuarters || {}) };
  const conflicts = [];

  for (const [rawQ, incoming] of Object.entries(incomingQuarters || {})) {
    const q = String(rawQ).toUpperCase();
    if (!incoming) continue;
    const prev = existingQuarters?.[q] || existingQuarters?.[rawQ];

    if (protect.includes(q) && prev?.present) {
      const prevActual = parseNullableScore(prev.actualResult) ?? parseNullableScore(prev.finalResult);
      const nextActual = parseNullableScore(incoming.actualResult) ?? parseNullableScore(incoming.finalResult);
      const bothNumeric =
        prevActual != null &&
        nextActual != null &&
        Number.isFinite(Number(prevActual)) &&
        Number.isFinite(Number(nextActual));
      if (bothNumeric && Math.abs(Number(prevActual) - Number(nextActual)) > tolerance) {
        conflicts.push({
          quarter: q,
          existingFinal: Number(prevActual),
          incomingFinal: Number(nextActual),
          existingActual: parseNullableScore(prev.actualResult),
          incomingActual: parseNullableScore(incoming.actualResult),
          existingGeneralTotal: parseNullableScore(prev.generalTotal),
          incomingGeneralTotal: parseNullableScore(incoming.generalTotal),
          action: 'preserved_existing',
        });
        merged[q] = prev;
        continue;
      }
      // Keep historical block intact when already present (even if finals match).
      merged[q] = prev;
      continue;
    }

    merged[q] = incoming;
  }

  return {
    quarters: normalizeUnifiedQuarters(merged),
    conflicts,
  };
}

/**
 * Build an idempotent MX unified import plan (no DB writes).
 * existingRows: Firestore-like engineer docs for TCS MX engineers collection only.
 */
export function planMxUnifiedImport(incomingRecords = [], existingRows = []) {
  const byCode = new Map();
  for (const row of existingRows || []) {
    const key = normalizeMxEngineerCode(row.code || row.engineerCode);
    if (key) byCode.set(key, row);
  }

  const summary = {
    processed: 0,
    newEngineers: 0,
    updatedEngineers: 0,
    unchangedProtected: 0,
    q3Present: 0,
    q3FinalAvailable: 0,
    q3FinalMissing: 0,
    historicalConflicts: [],
    ascConflicts: [],
    duplicatesInFile: [],
  };

  const seen = new Set();
  const planned = [];

  for (const rec of incomingRecords || []) {
    summary.processed += 1;
    const codeKey = normalizeMxEngineerCode(rec.code || rec.engineerCode);
    if (!codeKey) continue;
    if (seen.has(codeKey)) {
      summary.duplicatesInFile.push(codeKey);
      continue;
    }
    seen.add(codeKey);

    const q3 = rec.quarters?.Q3;
    if (q3?.present) {
      summary.q3Present += 1;
      if (q3.finalResult != null && Number.isFinite(Number(q3.finalResult))) summary.q3FinalAvailable += 1;
      else summary.q3FinalMissing += 1;
    }

    const existing = byCode.get(codeKey);
    if (!existing) {
      summary.newEngineers += 1;
      planned.push({ action: 'create', code: codeKey, record: { ...rec, photoUrl: rec.photoUrl || DEFAULT_ENGINEER_PHOTO_URL } });
      continue;
    }

    const { quarters, conflicts } = mergeUnifiedMxQuarters(existing.quarters || {}, rec.quarters || {});
    if (conflicts.length) {
      summary.historicalConflicts.push({ code: codeKey, conflicts });
      summary.unchangedProtected += conflicts.length;
    }

    const existingAsc = String(existing.asc || existing.ascName || '').trim();
    const incomingAsc = String(rec.asc || '').trim();
    if (existingAsc && incomingAsc && existingAsc.toLowerCase() !== incomingAsc.toLowerCase()) {
      summary.ascConflicts.push({
        code: codeKey,
        existingAsc,
        incomingAsc,
        action: 'preserved_existing_asc',
      });
    }

    const existingAscCode = String(existing.ascCode || '').trim();
    const incomingAscCode = String(rec.ascCode || '').trim();
    const keepAsc = existingAsc || incomingAsc;
    const keepAscCode = existingAscCode || incomingAscCode;

    planned.push({
      action: 'update',
      code: codeKey,
      record: {
        ...existing,
        ...rec,
        id: existing.id,
        code: existing.code || rec.code,
        engineerCode: existing.engineerCode || rec.engineerCode || rec.code,
        photoUrl: existing.photoUrl || rec.photoUrl || DEFAULT_ENGINEER_PHOTO_URL,
        asc: keepAsc,
        ascCode: keepAscCode,
        quarters,
        format: TCS_MX_UNIFIED_FORMAT,
      },
      conflicts,
    });
    summary.updatedEngineers += 1;
  }

  return { planned, summary };
}

/**
 * Validate the 3-sheet MX workbook structure + Summary vs Wide Final Result consistency.
 * Does not write to any database.
 */
export function validateMxUnifiedWorkbook(workbook, options = {}) {
  const year = options.year || String(new Date().getFullYear());
  const names = workbook?.SheetNames || [];
  const errors = [];
  const warnings = [];

  for (const required of [TCS_MX_UNIFIED_WIDE_SHEET, TCS_MX_UNIFIED_SUMMARY_SHEET, TCS_MX_UNIFIED_KPI_DETAIL_SHEET]) {
    if (!names.some((n) => normalizeHeader(n) === normalizeHeader(required))) {
      errors.push(`Missing required sheet: ${required}`);
    }
  }

  const parsed = parseUnifiedEngineerWorkbook(workbook, { year });
  if (parsed.headerRow < 0) errors.push('Engineer_Wide header row not detected');

  const summaryName = names.find((n) => normalizeHeader(n) === normalizeHeader(TCS_MX_UNIFIED_SUMMARY_SHEET));
  const summaryRows = summaryName
    ? XLSX.utils.sheet_to_json(workbook.Sheets[summaryName], { header: 1, raw: true, defval: '' })
    : [];
  const summaryHeader = (summaryRows[0] || []).map((h) => String(h || '').trim());
  const idx = (label) => summaryHeader.findIndex((h) => normalizeHeader(h) === normalizeHeader(label));
  const codeIdx = idx('Engineer Code');
  const qFinalIdx = {
    Q1: idx('Q1 Final Result'),
    Q2: idx('Q2 Final Result'),
    Q3: idx('Q3 Final Result'),
    Q4: idx('Q4 Final Result'),
  };

  const summaryByCode = new Map();
  if (codeIdx >= 0) {
    for (let i = 1; i < summaryRows.length; i++) {
      const code = normalizeMxEngineerCode(summaryRows[i]?.[codeIdx]);
      if (!code) continue;
      const finals = {};
      for (const q of TCS_MX_UNIFIED_QUARTER_KEYS) {
        const col = qFinalIdx[q];
        finals[q] = col >= 0 ? parseNullableNumber(summaryRows[i][col]) : null;
      }
      summaryByCode.set(code, finals);
    }
  }

  let q3Present = 0;
  let q3FinalAvailable = 0;
  let q3FinalMissing = 0;
  const wideVsSummaryConflicts = [];

  for (const eng of parsed.records) {
    const code = normalizeMxEngineerCode(eng.code);
    const q3 = eng.quarters?.Q3;
    if (q3?.present) {
      q3Present += 1;
      if (q3.finalResult != null) q3FinalAvailable += 1;
      else q3FinalMissing += 1;
    }
    const sum = summaryByCode.get(code);
    if (!sum) continue;
    for (const q of TCS_MX_UNIFIED_QUARTER_KEYS) {
      const wideFinal = eng.quarters?.[q]?.finalResult;
      const sumFinal = sum[q];
      if (wideFinal == null || sumFinal == null) continue;
      if (Math.abs(Number(wideFinal) - Number(sumFinal)) > 0.05) {
        wideVsSummaryConflicts.push({
          code,
          quarter: q,
          wideFinal: Number(wideFinal),
          summaryFinal: Number(sumFinal),
        });
      }
    }
  }

  if (wideVsSummaryConflicts.length) {
    warnings.push(`${wideVsSummaryConflicts.length} Wide vs Summary Final Result mismatches (Wide is authoritative for import)`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    sheets: names,
    quartersFound: parsed.quartersFound,
    engineerCount: parsed.records.length,
    uniqueCodes: new Set(parsed.records.map((r) => normalizeMxEngineerCode(r.code))).size,
    q3Present,
    q3FinalAvailable,
    q3FinalMissing,
    wideVsSummaryConflicts,
    records: parsed.records,
    sheetName: parsed.sheetName,
    headerRow: parsed.headerRow,
  };
}

export function formatUnifiedKpiValue(card) {
  if (!card || card.value == null || !Number.isFinite(Number(card.value))) return 'N/A';
  const n = Number(card.value);
  if (card.type === 'pct') return `${n.toFixed(1)}%`;
  return n.toFixed(1);
}

/**
 * Classify non-prefixed trailer headers (Actual / General Total / prior-year Q4).
 * Prefers more specific General Total labels (corrected > recalculated > historical > previous).
 */
function classifyWeightedTrailerHeader(rawHeader) {
  const raw = String(rawHeader || '').trim();
  if (!raw) return null;
  const n = normalizeHeader(raw);

  if (
    n === 'q42025actualinput' ||
    n === 'q42025actual' ||
    (n.includes('q42025') && n.includes('actual')) ||
    (n.includes('prior') && n.includes('q4') && n.includes('actual'))
  ) {
    return { kind: 'priorYearQ4Actual', rank: 1 };
  }

  const qMatch = n.match(/^q([1-4])/);
  if (!qMatch) return null;
  const quarter = `Q${qMatch[1]}`;

  if (n.includes('generaltotal') || (n.includes('general') && n.includes('total'))) {
    let rank = 1;
    if (n.includes('corrected')) rank = 40;
    else if (n.includes('recalculated')) rank = 30;
    else if (n.includes('historical')) rank = 20;
    else if (n.includes('previous')) rank = 10;
    return { kind: 'generalTotal', quarter, rank };
  }

  // "Q1 Actual (available source)" / "Q2 Actual" — exclude component columns like "Q3: Q1 x 5%"
  if (n.includes('actual') && !n.includes('x5') && !n.includes('x20') && !n.includes('x25') && !n.includes('x75')) {
    // Avoid matching "Q3 source Q1 input" style — those are audit inputs, not Actual columns.
    if (n.includes('source') && n.includes('input')) return null;
    return { kind: 'actual', quarter, rank: n.includes('available') ? 2 : 1 };
  }

  return null;
}

function detectWideHeaderRow(rows, maxScan = 30) {
  let best = { row: -1, score: 0, cols: null };
  for (let i = 0; i < Math.min(rows.length, maxScan); i++) {
    const r = rows[i] || [];
    let hasCode = false;
    let quarterCols = 0;
    const colMap = {
      general: {},
      quarters: {},
      weighted: {
        priorYearQ4Actual: null,
        actual: {},
        generalTotal: {},
      },
    };
    for (let j = 0; j < r.length; j++) {
      const raw = String(r[j] || '').trim();
      if (!raw) continue;
      const n = normalizeHeader(raw);
      if (n === 'engineercode' || (n.includes('engineer') && n.includes('code'))) {
        colMap.general.code = j;
        hasCode = true;
      } else if (n === 'engineerusername' || n === 'username') colMap.general.username = j;
      else if (n === 'asccode') colMap.general.ascCode = j;
      else if (n === 'ascname') colMap.general.ascName = j;
      else if (n === 'product') colMap.general.product = j;
      else if (n === 'notes') colMap.general.notes = j;
      else {
        const pq = parseQuarterPrefix(raw);
        if (pq) {
          quarterCols++;
          if (!colMap.quarters[pq.quarter]) colMap.quarters[pq.quarter] = {};
          colMap.quarters[pq.quarter][slugMetric(pq.metric)] = { index: j, label: pq.metric };
          if (slugMetric(pq.metric) === 'finalresult') {
            colMap.quarters[pq.quarter].__finalResult = { index: j, label: pq.metric };
          }
          continue;
        }
        const trailer = classifyWeightedTrailerHeader(raw);
        if (!trailer) continue;
        if (trailer.kind === 'priorYearQ4Actual') {
          const prev = colMap.weighted.priorYearQ4Actual;
          if (!prev || trailer.rank >= (prev.rank || 0)) {
            colMap.weighted.priorYearQ4Actual = { index: j, label: raw, rank: trailer.rank };
          }
        } else if (trailer.kind === 'actual') {
          const prev = colMap.weighted.actual[trailer.quarter];
          if (!prev || trailer.rank >= (prev.rank || 0)) {
            colMap.weighted.actual[trailer.quarter] = { index: j, label: raw, rank: trailer.rank };
          }
        } else if (trailer.kind === 'generalTotal') {
          const prev = colMap.weighted.generalTotal[trailer.quarter];
          if (!prev || trailer.rank >= (prev.rank || 0)) {
            colMap.weighted.generalTotal[trailer.quarter] = { index: j, label: raw, rank: trailer.rank };
          }
        }
      }
    }
    const score = (hasCode ? 10 : 0) + quarterCols;
    if (score > best.score && hasCode && quarterCols >= 2) {
      best = { row: i, score, cols: colMap };
    }
  }
  return best;
}

function buildQuarterBlock(rows, rowIdx, quarterKey, metricCols, rowNotes) {
  const entries = Object.entries(metricCols || {}).filter(([k]) => !k.startsWith('__'));
  const metrics = {};
  let nonEmpty = 0;
  let sawAbsentMarker = false;

  for (const [slug, meta] of entries) {
    const raw = cell(rows, rowIdx, meta.index);
    if (isAbsentQuarterMarker(raw)) {
      sawAbsentMarker = true;
      continue;
    }
    if (isBlankCell(raw)) {
      metrics[slug] = null;
      continue;
    }
    const num = toDisplayPercent(raw, meta.label);
    if (num != null) {
      metrics[slug] = num;
      nonEmpty++;
    } else {
      metrics[slug] = String(raw).trim();
      nonEmpty++;
    }
  }

  const finalMeta = metricCols.__finalResult || metricCols.finalresult;
  let finalResult = null;
  if (finalMeta) {
    const rawFinal = cell(rows, rowIdx, finalMeta.index);
    if (isAbsentQuarterMarker(rawFinal)) sawAbsentMarker = true;
    else finalResult = parseNullableNumber(rawFinal);
  } else if (metrics.finalresult != null && typeof metrics.finalresult === 'number') {
    finalResult = metrics.finalresult;
  }

  const preBlend = parseNullableNumber(metrics.totalpointspreblend);
  // Standalone Actual: prefer explicit pre-blend points when present (Q2/Q3), else leave null
  // for trailer/backfill. Never treat Final Result as Actual for Q2+ (Final Result stores GT).
  let actualResult = null;
  if (preBlend != null) actualResult = preBlend;
  else if (String(quarterKey).toUpperCase() === 'Q1' && finalResult != null) {
    actualResult = finalResult;
  }

  // When pre-blend Actual differs from Final Result, Excel Final Result is the source General Total.
  let sourceGeneralTotal = null;
  if (
    actualResult != null &&
    finalResult != null &&
    Math.abs(actualResult - finalResult) > 1e-6
  ) {
    sourceGeneralTotal = finalResult;
  }

  const notesHint = String(rowNotes || '');
  const notesSayMissing = new RegExp(`no\\s*${quarterKey}\\s*record`, 'i').test(notesHint);

  const present = !notesSayMissing && !sawAbsentMarker && (nonEmpty > 0 || finalResult != null || actualResult != null);
  if (!present) {
    return {
      ...emptyUnifiedQuarterBlock(notesSayMissing || sawAbsentMarker ? `No ${quarterKey} record.` : ''),
    };
  }

  return {
    present: true,
    finalResult: finalResult != null ? Number(Number(finalResult).toFixed(6)) : null,
    actualResult: actualResult != null ? Number(Number(actualResult).toFixed(6)) : null,
    generalTotal: null,
    sourceGeneralTotal: sourceGeneralTotal != null ? Number(Number(sourceGeneralTotal).toFixed(6)) : null,
    metrics,
    notes: '',
  };
}

function applyWeightedTrailerColumns(quarters, rows, rowIdx, weightedCols = {}) {
  const next = normalizeUnifiedQuarters(quarters);
  const priorYearQ4Actual = weightedCols.priorYearQ4Actual
    ? parseNullableNumber(cell(rows, rowIdx, weightedCols.priorYearQ4Actual.index))
    : null;

  for (const q of TCS_MX_UNIFIED_QUARTER_KEYS) {
    const block = { ...next[q] };
    const actualMeta = weightedCols.actual?.[q];
    if (actualMeta) {
      const trailerActual = parseNullableNumber(cell(rows, rowIdx, actualMeta.index));
      // Trailer Actual is authoritative when present; preserve null (do not invent 0).
      if (trailerActual != null) block.actualResult = Number(Number(trailerActual).toFixed(6));
      else if (block.actualResult == null) block.actualResult = null;
    }
    const gtMeta = weightedCols.generalTotal?.[q];
    if (gtMeta) {
      const sourceGt = parseNullableNumber(cell(rows, rowIdx, gtMeta.index));
      block.sourceGeneralTotal = sourceGt != null ? Number(Number(sourceGt).toFixed(6)) : null;
    }
    // Mark present when trailer Actual exists even if KPI block was empty.
    if (block.actualResult != null || block.sourceGeneralTotal != null) {
      block.present = true;
    }
    next[q] = block;
  }

  return { quarters: next, priorYearQ4Actual };
}

/**
 * Parse Engineer_Wide rows into one record per engineer with quarters{}.
 */
export function parseEngineerWideSheetRows(rows, { year = String(new Date().getFullYear()) } = {}) {
  const detected = detectWideHeaderRow(rows);
  if (detected.row < 0 || detected.cols?.general?.code == null || detected.cols.general.code < 0) {
    return { records: [], headerRow: -1, quartersFound: [] };
  }

  const { general, quarters: quarterCols, weighted: weightedCols } = detected.cols;
  const quartersFound = Object.keys(quarterCols).sort();
  const records = [];

  for (let i = detected.row + 1; i < rows.length; i++) {
    const rawCode = cell(rows, i, general.code);
    if (isBlankCell(rawCode)) continue;
    const codeStr = String(rawCode).trim();
    const codeKey = codeStr.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (!codeKey || codeKey === 'ENGINEERCODE') continue;

    const username = general.username != null ? String(cell(rows, i, general.username) || '').trim() : '';
    const ascCode = general.ascCode != null ? String(cell(rows, i, general.ascCode) || '').trim() : '';
    const ascName = general.ascName != null ? String(cell(rows, i, general.ascName) || '').trim() : '';
    const product = general.product != null
      ? String(cell(rows, i, general.product) || 'MX').trim().toUpperCase() || 'MX'
      : 'MX';
    const notes = general.notes != null ? String(cell(rows, i, general.notes) || '').trim() : '';

    const quarters = {};
    for (const q of quartersFound) {
      quarters[q] = buildQuarterBlock(rows, i, q, quarterCols[q], notes);
    }

    const { quarters: withTrailers, priorYearQ4Actual } = applyWeightedTrailerColumns(
      quarters,
      rows,
      i,
      weightedCols || {},
    );
    const normalizedQuarters = normalizeUnifiedQuarters(withTrailers);
    const presentQs = TCS_MX_UNIFIED_QUARTER_KEYS.filter((q) => normalizedQuarters[q]?.present);
    if (!presentQs.length && !notes) continue;

    const latestQ = pickLatestQuarterWithFinal({ quarters: normalizedQuarters }) || presentQs[presentQs.length - 1] || 'Q1';
    let eng = {
      id: '',
      format: TCS_MX_UNIFIED_FORMAT,
      name: username || codeStr,
      username,
      code: /^\d+$/.test(codeStr) ? codeStr : codeStr.toUpperCase(),
      engineerCode: /^\d+$/.test(codeStr) ? codeStr : codeStr.toUpperCase(),
      ascCode,
      asc: ascName || 'N/A',
      partnerName: 'MX Division',
      product,
      photoUrl: DEFAULT_ENGINEER_PHOTO_URL,
      notes,
      year: String(year),
      priorYearQ4Actual,
      quarters: normalizedQuarters,
    };
    eng = recomputeUnifiedDerivedScores(eng);

    // Seed legacy flat fields from latest present quarter for older UI bits.
    // Keep nulls as null — never coerce missing KPI / TCS values to 0.
    const flat = flattenQuarterForDisplay(eng.quarters[latestQ]);
    if (flat) {
      eng.ssrScore = flat.ssrScore;
      eng.rrrScore = flat.rrrScore;
      eng.iqcSkipRatio = flat.iqcSkipRatio;
      eng.corePartsScore = flat.corePartsScore;
      eng.q1TrainingScore = flat.q1TrainingScore;
      eng.drnpsScore = flat.drnpsScore;
      eng.examScore = flat.examScore;
      eng.bonus = flat.bonus;
      eng.repairCasesCount = flat.repairCasesCount;
      eng.multiPartsRatio = flat.multiPartsRatio;
      eng.maintenanceModeRatio = flat.maintenanceModeRatio;
      eng.oqcPassRate = flat.oqcPassRate;
    }

    records.push(eng);
  }

  return { records, headerRow: detected.row, quartersFound };
}

/** True if workbook looks like the unified MX engineer file. */
export function workbookHasEngineerWide(workbook) {
  const names = workbook?.SheetNames || [];
  return names.some((n) => normalizeHeader(n) === 'engineerwide');
}

export function parseUnifiedEngineerWorkbook(workbook, options = {}) {
  const sheetName =
    (workbook.SheetNames || []).find((n) => normalizeHeader(n) === 'engineerwide') ||
    workbook.SheetNames?.[0];
  if (!sheetName) return { records: [], sheetName: '', headerRow: -1, quartersFound: [] };
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '' });
  const parsed = parseEngineerWideSheetRows(rows, options);
  return { ...parsed, sheetName };
}

/** Build downloadable unified template (3 sheets, Q1–Q4). Fallback if static file missing. */
export function buildUnifiedEngineerTemplateWorkbook() {
  const wb = XLSX.utils.book_new();

  const wideHeaders = [
    ...TCS_MX_UNIFIED_WIDE_GENERAL_HEADERS,
    ...TCS_MX_UNIFIED_Q1_METRIC_HEADERS.map((h) => `Q1 - ${h}`),
    ...TCS_MX_UNIFIED_Q2_METRIC_HEADERS.map((h) => `Q2 - ${h}`),
    ...TCS_MX_UNIFIED_Q3_METRIC_HEADERS.map((h) => `Q3 - ${h}`),
    ...TCS_MX_UNIFIED_Q4_METRIC_HEADERS.map((h) => `Q4 - ${h}`),
    'Notes',
    ...TCS_MX_WEIGHTED_TRAILER_HEADERS,
  ];
  const wideWs = XLSX.utils.aoa_to_sheet([wideHeaders]);
  XLSX.utils.book_append_sheet(wb, wideWs, TCS_MX_UNIFIED_WIDE_SHEET);

  const summaryHeaders = [
    'Engineer Code',
    'Engineer Username',
    'ASC Code',
    'ASC Name',
    'Product',
    'Q1 Final Result',
    'Q2 Final Result',
    'Q3 Final Result',
    'Q4 Final Result',
    'Notes',
    ...TCS_MX_WEIGHTED_TRAILER_HEADERS,
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([summaryHeaders]), TCS_MX_UNIFIED_SUMMARY_SHEET);

  const detailHeaders = [
    'Engineer Code',
    'Quarter',
    'KPI Category',
    'KPI Name',
    'Value (%)',
    'Points',
    'Notes',
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([detailHeaders]), TCS_MX_UNIFIED_KPI_DETAIL_SHEET);

  return wb;
}

export function downloadUnifiedEngineerTemplate() {
  const wb = buildUnifiedEngineerTemplateWorkbook();
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
}

/**
 * Prefer the checked-in MX_Engineer_Performance_Unified_3_Sheets.xlsx from /public/templates.
 * Falls back to a generated empty Q1–Q4 workbook if fetch fails.
 */
export async function fetchUnifiedEngineerTemplateBuffer() {
  if (typeof fetch === 'function') {
    try {
      const res = await fetch(TCS_MX_UNIFIED_TEMPLATE_PUBLIC_PATH, { cache: 'no-store' });
      if (res.ok) return new Uint8Array(await res.arrayBuffer());
    } catch {
      /* fall through */
    }
  }
  return new Uint8Array(downloadUnifiedEngineerTemplate());
}
