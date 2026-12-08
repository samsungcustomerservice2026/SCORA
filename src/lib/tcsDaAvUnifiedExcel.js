/**
 * TCS DA/AV unified engineer workbook (Master Results / Q1–Q4 wide).
 * Admin template: DA_AV_Q1_Q2_Q3_Unified_Review.xlsx — one row per engineer.
 * Parser also accepts legacy single-sheet KPI templates and multi-sheet masters.
 */
import * as XLSX from 'xlsx';
import { DEFAULT_ENGINEER_PHOTO_URL } from '../constants.js';
import { TCS_DA_AV_NAME_DIRECTORY } from './tcsDaAvNameDirectory.js';
import { TCS_DA_AV_KPI_DIRECTORY } from './tcsDaAvKpiDirectory.js';

export const TCS_DA_AV_UNIFIED_FORMAT = 'da_av_quarterly_wide';
export const TCS_DA_AV_ENGINEERS_SHEET = 'Engineers';
export const TCS_DA_AV_QUARTERLY_SHEET = 'Quarterly Results';
export const TCS_DA_AV_SUMMARY_SHEET = 'Summary';
/** Canonical upload/download sheet (matches DA_AV_Q1_Q2_Q3_Unified_Review). */
export const TCS_DA_AV_TEMPLATE_SHEET = 'Master Results';
/** Legacy single-tab name still accepted on import. */
export const TCS_DA_AV_LEGACY_TEMPLATE_SHEET = 'DA AV KPIs';
export const TCS_DA_AV_UNIFIED_TEMPLATE_FILENAME = 'DA_AV_Q1_Q2_Q3_Unified_Review.xlsx';
export const TCS_DA_AV_UNIFIED_TEMPLATE_PUBLIC_PATH = `/templates/${TCS_DA_AV_UNIFIED_TEMPLATE_FILENAME}`;
export const TCS_DA_AV_UNIFIED_TEMPLATE_VERSION = 'q1-q3-2026-master-names';

export const TCS_DA_AV_ENGINEERS_HEADERS = [
  'Engineer Code',
  'Engineer Name',
  'ASC Name',
  'Partner',
  'Service Type',
  'Status',
  'Product Group',
  'Dedicated / Non Dedicated',
  'Major / Minor',
  'Evaluation Target (Yes/No)',
  'SBA ID',
  'Product',
];

/**
 * Master Results headers (exact layout from DA_AV_Q1_Q2_Q3_Unified_Review).
 * Engineer Name may be blank in source data — search still works by Engineer Code.
 */
export const TCS_DA_AV_MASTER_HEADERS = [
  'Engineer Code',
  'Engineer Name',
  'Partner',
  'ASC Name',
  'Service Type',
  'Product Group',
  'Q3 Status',
  'Q3 Evaluation Target',
  'Q1 Final Score',
  'Q1 SSR',
  'Q1 REDO',
  'Q1 Chatbot',
  'Q1 HASS',
  'Q1 Acc Core Parts',
  'Q1 Training Attendance',
  'Q1 Linkage Ratio',
  'Q2 Final Score',
  'Q2 Redo Points',
  'Q2 Training Attendance Points',
  'Q2 RNPS Points',
  'Q2 ST Con Points',
  'Q2 MJ % Points',
  'Q2 Complete Repair Points',
  'Q2 Kahoot Points',
  'Q2 Total Points',
  'Q2 HASS Points',
  'Q2 Repair Volume Score',
  'Q3 Final Score',
  'Q3 Redo Points',
  'Q3 Training Attendance Points',
  'Q3 RNPS Points',
  'Q3 ST Con Points',
  'Q3 MJ % Points',
  'Q3 Complete Repair Points',
  'Q3 Kahoot Points',
  'Q3 Total Points',
  'Q3 HASS Points',
  'Q3 Repair Volume Score',
  'Q4 Final Score',
  'Q4 Redo Points',
  'Q4 Training Attendance Points',
  'Q4 RNPS Points',
  'Q4 ST Con Points',
  'Q4 MJ % Points',
  'Q4 Complete Repair Points',
  'Q4 Kahoot Points',
  'Q4 Total Points',
  'Q4 HASS Points',
  'Q4 Repair Volume Score',
  '2026 Average Score',
];

/** @deprecated Prefer TCS_DA_AV_MASTER_HEADERS — kept for older short templates. */
export const TCS_DA_AV_TEMPLATE_HEADERS = [
  'Engineer Name',
  'Engineer Code',
  'Partner',
  'ASC',
  'Service Type',
  'Q1 Final',
  'Q1 SSR',
  'Q1 REDO',
  'Q1 Chatbot',
  'Q1 HASS',
  'Q1 ACP',
  'Q1 Training',
  'Q1 Linkage',
  'Q2 Final',
  'Q2 RNPS',
  'Q2 REDO',
  'Q2 Training',
  'Q2 ST',
  'Q2 MJ',
  'Q2 CR',
  'Q2 Kahoot',
  'Q2 HASS',
  'Q2 RepairVol',
];

/** Identity + static columns on Quarterly Results (left block) — master workbook. */
export const TCS_DA_AV_QUARTERLY_IDENTITY_HEADERS = [
  'Engineer Code',
  'Engineer Name',
  'Partner',
  'ASC Name',
  'Service Type',
];

export const TCS_DA_AV_Q1_METRIC_HEADERS = [
  'Q1 Final Score',
  'Q1 SSR',
  'Q1 REDO',
  'Q1 Chatbot',
  'Q1 HASS',
  'Q1 Acc Core Parts',
  'Q1 Training Attendance',
  'Q1 Linkage Ratio',
];

export const TCS_DA_AV_Q2_METRIC_HEADERS = [
  'Q2 Final Score',
  'Q2 Redo Points',
  'Q2 Training Attendance Points',
  'Q2 RNPS Points',
  'Q2 ST Con Points',
  'Q2 MJ % Points',
  'Q2 Complete Repair Points',
  'Q2 Kahoot Points',
  'Q2 Total Points',
  'Q2 HASS Points',
  'Q2 Repair Volume Score',
];

export const TCS_DA_AV_Q3_METRIC_HEADERS = [
  'Q3 Final Score',
  'Q3 Redo Points',
  'Q3 Training Attendance Points',
  'Q3 RNPS Points',
  'Q3 ST Con Points',
  'Q3 MJ % Points',
  'Q3 Complete Repair Points',
  'Q3 Kahoot Points',
  'Q3 Total Points',
  'Q3 HASS Points',
  'Q3 Repair Volume Score',
];

export const TCS_DA_AV_Q4_METRIC_HEADERS = [
  'Q4 Final Score',
  'Q4 Redo Points',
  'Q4 Training Attendance Points',
  'Q4 RNPS Points',
  'Q4 ST Con Points',
  'Q4 MJ % Points',
  'Q4 Complete Repair Points',
  'Q4 Kahoot Points',
  'Q4 Total Points',
  'Q4 HASS Points',
  'Q4 Repair Volume Score',
];

export const TCS_DA_AV_QUARTERLY_HEADERS = [
  ...TCS_DA_AV_QUARTERLY_IDENTITY_HEADERS,
  ...TCS_DA_AV_Q1_METRIC_HEADERS,
  ...TCS_DA_AV_Q2_METRIC_HEADERS,
  ...TCS_DA_AV_Q3_METRIC_HEADERS,
  ...TCS_DA_AV_Q4_METRIC_HEADERS,
];

export const TCS_DA_AV_SUMMARY_HEADERS = [
  'Engineer Code',
  'Engineer Name',
  'Product',
  'Q1 Final Score',
  'Q2 Final Score',
  'Q3 Final Score',
  'Q4 Final Score',
  'Annual Average',
  'Best Quarter',
  'Worst Quarter',
  'Quarter Improvement',
  'Annual Rank',
];

const MONTH_BY_QUARTER = {
  Q1: 'March',
  Q2: 'June',
  Q3: 'September',
  Q4: 'December',
};

function normalizeHeader(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9%]/g, '');
}

function cell(rows, rowIdx, colIdx) {
  if (colIdx < 0) return '';
  const r = rows[rowIdx] || [];
  const v = r[colIdx];
  return v === undefined || v === null ? '' : v;
}

function isBlank(value) {
  if (value === undefined || value === null) return true;
  const s = String(value).trim();
  return !s || /^n\/?a$/i.test(s) || /^-$/.test(s);
}

/**
 * Parse DA/AV metric cells.
 * @param {*} value
 * @param {{ asRatio?: boolean }} [options] — Q1 ratio KPIs (0–1) scale to 0–100. Never use for Final Score or Q2/Q3 points.
 */
export function parseDaAvMetricNumber(value, options = {}) {
  if (isBlank(value)) return null;
  const asRatio = Boolean(options.asRatio);
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (asRatio && value > 0 && value <= 1) return Number((value * 100).toFixed(4));
    return value;
  }
  const s = String(value).trim();
  if (/no\s*history/i.test(s)) return null;
  const hasPct = s.includes('%');
  const cleaned = s.replace(/,/g, '').replace(/%/g, '').trim();
  const n = parseFloat(cleaned);
  if (!Number.isFinite(n)) return null;
  if (hasPct) return n;
  if (asRatio && n > 0 && n <= 1) return Number((n * 100).toFixed(4));
  return n;
}

export function normalizeEngineerCode(value) {
  const s = String(value ?? '').trim();
  if (!s) return '';
  if (/^\d+(\.0+)?$/.test(s)) return String(parseInt(s, 10));
  return s.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || s;
}

/** True when a value looks like a real person name (not a numeric code / GSPN id). */
export function isDaAvHumanName(value, code = '') {
  const n = String(value || '').trim();
  const codeKey = normalizeEngineerCode(code);
  if (!n) return false;
  if (codeKey && normalizeEngineerCode(n) === codeKey) return false;
  if (/^\d+$/.test(n)) return false;
  if (/^gspn\./i.test(n)) return false;
  if (/^n\/?a$/i.test(n) || n === '—' || n === '-') return false;
  return /[A-Za-z\u0600-\u06FF]{2,}/.test(n);
}

export function cleanDaAvSbaDisplayName(sbaId) {
  const s = String(sbaId || '').trim();
  if (!s) return '';
  const cleaned = s.replace(/^GSPN\./i, '').replace(/[._]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned || /^\d+$/.test(cleaned)) return '';
  return cleaned;
}

export function lookupDaAvDirectoryIdentity(code) {
  const key = normalizeEngineerCode(code);
  if (!key) return null;
  const hit = TCS_DA_AV_NAME_DIRECTORY[key];
  if (!hit) return null;
  return {
    name: String(hit.name || '').trim(),
    sbaId: String(hit.sbaId || '').trim(),
  };
}

/**
 * Prefer a human Engineer Name over blank/code placeholders.
 * Used on Excel parse and Firestore merge so re-uploads with blank Name columns
 * do not wipe previously stored names.
 */
export function preferDaAvPersonName(...candidates) {
  for (const c of candidates) {
    if (c && typeof c === 'object' && ('name' in c || 'code' in c || 'sbaId' in c)) {
      const resolved = resolveDaAvDisplayName(c);
      if (isDaAvHumanName(resolved, c.code || c.engineerCode)) return resolved;
      continue;
    }
    const n = String(c || '').trim();
    if (isDaAvHumanName(n)) return n;
  }
  return '';
}

/** Map Product Group from source sheets → app Product (DA / AV). */
export function mapDaAvProductGroup(productGroup) {
  const g = String(productGroup || '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (!g) return '';
  if (g === 'DA' || g === 'HA' || g === 'HOME APPLIANCES') return 'DA';
  if (g === 'AV' || g === 'VD' || g === 'AUDIO VIDEO') return 'AV';
  if (g.includes('AV') && (g.includes('HA') || g.includes('DA'))) return 'AV+DA';
  if (g.includes('AV') || g.includes('VD')) return 'AV';
  if (g.includes('HA') || g.includes('DA')) return 'DA';
  return g;
}

function findHeaderRow(rows, requiredHints = []) {
  const maxScan = Math.min(rows.length, 30);
  let best = -1;
  let bestScore = 0;
  for (let i = 0; i < maxScan; i += 1) {
    const row = rows[i] || [];
    const norms = row.map((c) => normalizeHeader(c));
    const nonEmpty = norms.filter(Boolean).length;
    if (nonEmpty < 3) continue;
    let score = nonEmpty;
    requiredHints.forEach((hint) => {
      if (norms.some((n) => n.includes(hint))) score += 8;
    });
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

function mapColumns(headerRow) {
  const map = {};
  (headerRow || []).forEach((h, idx) => {
    const n = normalizeHeader(h);
    if (!n) return;
    if (!(n in map)) map[n] = idx;
  });
  return map;
}

function col(map, ...aliases) {
  for (const a of aliases) {
    const n = normalizeHeader(a);
    if (n in map) return map[n];
  }
  // Accept "Points" / "Score" suffixes used in Master Results.
  for (const a of aliases) {
    const n = normalizeHeader(a);
    for (const suffix of ['points', 'score', 'point']) {
      if (`${n}${suffix}` in map) return map[`${n}${suffix}`];
    }
  }
  return -1;
}

export function workbookHasDaAvQuarterlyResults(workbook) {
  if (!workbook?.SheetNames?.length) return false;
  if (
    workbook.SheetNames.some((name) => {
      const n = normalizeHeader(name);
      return (
        n === normalizeHeader(TCS_DA_AV_QUARTERLY_SHEET) ||
        n === normalizeHeader(TCS_DA_AV_TEMPLATE_SHEET) ||
        n === normalizeHeader(TCS_DA_AV_LEGACY_TEMPLATE_SHEET) ||
        n === normalizeHeader('DA AV') ||
        n.includes('daav') ||
        n.includes('masterresults')
      );
    })
  ) {
    return true;
  }
  for (const name of workbook.SheetNames) {
    const rows = sheetToRows(workbook, name);
    const headerRow = findHeaderRow(rows, ['engineercode', 'q1final', 'q2final']);
    if (headerRow < 0) continue;
    const cmap = mapColumns(rows[headerRow]);
    const hasCode = col(cmap, 'Engineer Code', 'Engineer') >= 0;
    const hasQ1 = col(cmap, 'Q1 Final', 'Q1 Final Score') >= 0;
    const hasQ2 = col(cmap, 'Q2 Final', 'Q2 Final Score') >= 0;
    const hasQ3 = col(cmap, 'Q3 Final', 'Q3 Final Score') >= 0;
    if (hasCode && (hasQ1 || hasQ2 || hasQ3)) return true;
  }
  return false;
}

function sheetToRows(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: true });
}

function pickDaAvDataSheetName(workbook) {
  const preferred = [
    TCS_DA_AV_TEMPLATE_SHEET,
    TCS_DA_AV_QUARTERLY_SHEET,
    TCS_DA_AV_LEGACY_TEMPLATE_SHEET,
    'DA AV',
    'Sheet1',
    'Sheet',
  ];
  for (const want of preferred) {
    const hit = workbook.SheetNames.find((n) => normalizeHeader(n) === normalizeHeader(want));
    if (hit) return hit;
  }
  for (const name of workbook.SheetNames) {
    const rows = sheetToRows(workbook, name);
    const headerRow = findHeaderRow(rows, ['engineercode', 'q1final', 'q2final']);
    if (headerRow < 0) continue;
    const cmap = mapColumns(rows[headerRow]);
    if (
      col(cmap, 'Engineer Code', 'Engineer') >= 0 &&
      col(cmap, 'Q1 Final', 'Q1 Final Score', 'Q2 Final', 'Q2 Final Score', 'Q3 Final', 'Q3 Final Score') >= 0
    ) {
      return name;
    }
  }
  return workbook.SheetNames[0];
}

function buildQ2Q3MetricBlock(qRows, i, cmap, quarterKey) {
  const q = String(quarterKey || '').toUpperCase();
  const finalIdx = col(cmap, `${q} Final`, `${q} Final Score`);
  const cols = {
    final: finalIdx,
    redo: col(cmap, `${q} REDO`, `${q} Redo`, `${q} Redo Points`, `${q} REDO Points`),
    training: col(
      cmap,
      `${q} Training`,
      `${q} Training Attendance`,
      `${q} Training Attendance Points`,
    ),
    rnps: col(cmap, `${q} RNPS`, `${q} RNPS Points`),
    st: col(cmap, `${q} ST`, `${q} ST Con`, `${q} ST Con Points`),
    mj: col(cmap, `${q} MJ`, `${q} MJ %`, `${q} MJ % Points`, `${q} MJ Points`),
    cr: col(
      cmap,
      `${q} CR`,
      `${q} Complete Repair`,
      `${q} Complete Repair Points`,
    ),
    kahoot: col(cmap, `${q} Kahoot`, `${q} Kahoot Points`),
    totalPoints: col(cmap, `${q} Total Points`, `${q} Total`),
    hass: col(cmap, `${q} HASS`, `${q} HASS Points`),
    repairVol: col(
      cmap,
      `${q} RepairVol`,
      `${q} Repair Volume`,
      `${q} Repair Volume Score`,
      `${q} Repair Volume Points`,
    ),
  };

  const finalResult = parseDaAvMetricNumber(cell(qRows, i, cols.final));
  const present =
    finalResult != null ||
    Object.entries(cols).some(
      ([key, c]) => key !== 'final' && c >= 0 && parseDaAvMetricNumber(cell(qRows, i, c)) != null,
    );
  if (!present) return null;

  return {
    present: true,
    finalResult,
    metrics: {
      rnps: parseDaAvMetricNumber(cell(qRows, i, cols.rnps)),
      redo: parseDaAvMetricNumber(cell(qRows, i, cols.redo)),
      trainingAttendance: parseDaAvMetricNumber(cell(qRows, i, cols.training)),
      stCon: parseDaAvMetricNumber(cell(qRows, i, cols.st)),
      mjPct: parseDaAvMetricNumber(cell(qRows, i, cols.mj)),
      completeRepair: parseDaAvMetricNumber(cell(qRows, i, cols.cr)),
      kahoot: parseDaAvMetricNumber(cell(qRows, i, cols.kahoot)),
      totalPoints: parseDaAvMetricNumber(cell(qRows, i, cols.totalPoints)),
      hass: parseDaAvMetricNumber(cell(qRows, i, cols.hass)),
      repairVolume: parseDaAvMetricNumber(cell(qRows, i, cols.repairVol)),
    },
  };
}

/**
 * Parse Master Results / Quarterly Results / legacy KPI sheet into one record per engineer.
 * @param {import('xlsx').WorkBook} workbook
 * @param {{ expectedProduct?: string, year?: string }} [options]
 */
export function parseDaAvUnifiedWorkbook(workbook, options = {}) {
  const year = String(options.year || new Date().getFullYear());
  const expectedProduct = String(options.expectedProduct || '').toUpperCase();

  const qSheetName = pickDaAvDataSheetName(workbook);
  const engSheetName = workbook.SheetNames.find(
    (n) => normalizeHeader(n) === normalizeHeader(TCS_DA_AV_ENGINEERS_SHEET),
  );

  const qRows = sheetToRows(workbook, qSheetName);
  const headerRow = findHeaderRow(qRows, ['engineercode', 'q1final', 'q2final']);
  if (headerRow < 0) {
    return { records: [], headerRow: -1, sheetName: qSheetName, quartersFound: [] };
  }

  const cmap = mapColumns(qRows[headerRow]);
  const codeIdx = col(cmap, 'Engineer Code', 'EngineerCode', 'SBA ID', 'Engineer');
  if (codeIdx < 0) {
    return { records: [], headerRow, sheetName: qSheetName, quartersFound: [] };
  }

  const staticByCode = new Map();
  if (engSheetName) {
    const eRows = sheetToRows(workbook, engSheetName);
    const eHeader = findHeaderRow(eRows, ['engineercode']);
    if (eHeader >= 0) {
      const emap = mapColumns(eRows[eHeader]);
      const eCode = col(emap, 'Engineer Code');
      for (let i = eHeader + 1; i < eRows.length; i += 1) {
        const code = normalizeEngineerCode(cell(eRows, i, eCode));
        if (!code) continue;
        staticByCode.set(code, {
          name: String(cell(eRows, i, col(emap, 'Engineer Name')) || '').trim(),
          asc: String(cell(eRows, i, col(emap, 'ASC Name', 'ASC')) || '').trim(),
          partnerName: String(cell(eRows, i, col(emap, 'Partner')) || '').trim(),
          serviceType: String(cell(eRows, i, col(emap, 'Service Type')) || '').trim(),
          status: String(cell(eRows, i, col(emap, 'Status')) || '').trim(),
          productGroup: String(cell(eRows, i, col(emap, 'Product Group')) || '').trim(),
          dedicated: String(cell(eRows, i, col(emap, 'Dedicated / Non Dedicated')) || '').trim(),
          majorMinor: String(cell(eRows, i, col(emap, 'Major / Minor')) || '').trim(),
          evaluationTarget: String(cell(eRows, i, col(emap, 'Evaluation Target (Yes/No)')) || '').trim(),
          sbaId: String(cell(eRows, i, col(emap, 'SBA ID')) || '').trim(),
          product: mapDaAvProductGroup(cell(eRows, i, col(emap, 'Product', 'Product Group'))),
        });
      }
    }
  }

  const q1Cols = {
    final: col(cmap, 'Q1 Final', 'Q1 Final Score'),
    ssr: col(cmap, 'Q1 SSR'),
    redo: col(cmap, 'Q1 REDO'),
    chatbot: col(cmap, 'Q1 Chatbot'),
    hass: col(cmap, 'Q1 HASS'),
    acp: col(cmap, 'Q1 ACP', 'Q1 Acc Core Parts'),
    training: col(cmap, 'Q1 Training', 'Q1 Training Attendance'),
    linkage: col(cmap, 'Q1 Linkage', 'Q1 Linkage Ratio'),
  };
  const avgIdx = col(
    cmap,
    `${year} Average Score`,
    '2026 Average Score',
    'Annual Average',
    'Average Score',
  );
  const q3StatusIdx = col(cmap, 'Q3 Status', 'Status');
  const q3TargetIdx = col(cmap, 'Q3 Evaluation Target', 'Evaluation Target');

  const quartersFound = new Set();
  const records = [];

  for (let i = headerRow + 1; i < qRows.length; i += 1) {
    const code = normalizeEngineerCode(cell(qRows, i, codeIdx));
    if (!code || code === 'ENGINEERCODE') continue;

    const staticRow = staticByCode.get(code) || {};
    const rawNameCell = String(cell(qRows, i, col(cmap, 'Engineer Name')) || '').trim();
    const directory = lookupDaAvDirectoryIdentity(code);
    const rawSbaCell =
      String(cell(qRows, i, col(cmap, 'SBA ID')) || '').trim() ||
      staticRow.sbaId ||
      directory?.sbaId ||
      '';
    let sbaId = rawSbaCell;
    let name = rawNameCell || staticRow.name || directory?.name || '';
    if (/^gspn\./i.test(name)) {
      if (!sbaId) sbaId = name;
      name = cleanDaAvSbaDisplayName(name);
    }
    // Never persist the numeric code as Engineer Name — ladder/search should show a person name.
    if (!isDaAvHumanName(name, code)) {
      name =
        preferDaAvPersonName(
          directory?.name,
          staticRow.name,
          { code, sbaId, name: rawNameCell },
        ) || '';
    }
    if (!name && sbaId) {
      name = cleanDaAvSbaDisplayName(sbaId);
    }
    const partner =
      String(cell(qRows, i, col(cmap, 'Partner')) || '').trim() || staticRow.partnerName || '';
    const asc =
      String(cell(qRows, i, col(cmap, 'ASC Name', 'ASC')) || '').trim() || staticRow.asc || '';
    const serviceType =
      String(cell(qRows, i, col(cmap, 'Service Type')) || '').trim() || staticRow.serviceType || '';
    const rowProductRaw = String(cell(qRows, i, col(cmap, 'Product', 'Product Group')) || '').trim();
    const rowProduct = mapDaAvProductGroup(rowProductRaw);
    const hasSheetProduct = Boolean(
      staticRow.product ||
      staticRow.productGroup ||
      rowProductRaw,
    );
    const product =
      staticRow.product ||
      mapDaAvProductGroup(staticRow.productGroup) ||
      rowProduct ||
      expectedProduct ||
      '';

    if (expectedProduct && hasSheetProduct && product) {
      if (expectedProduct === 'DA') {
        if (!(product === 'DA' || product === 'AV+DA')) continue;
      } else if (expectedProduct === 'AV' || expectedProduct === 'VD') {
        if (!(product === 'AV' || product === 'AV+DA' || product === 'VD')) continue;
      }
    }

    const quarters = {};
    const q1Final = parseDaAvMetricNumber(cell(qRows, i, q1Cols.final));
    const q1Present =
      q1Final != null ||
      Object.values(q1Cols).some(
        (c, idx) => idx > 0 && c >= 0 && parseDaAvMetricNumber(cell(qRows, i, c), { asRatio: true }) != null,
      );
    if (q1Present) {
      quartersFound.add('Q1');
      quarters.Q1 = {
        present: true,
        year,
        finalResult: q1Final,
        metrics: {
          ssr: parseDaAvMetricNumber(cell(qRows, i, q1Cols.ssr), { asRatio: true }),
          redo: parseDaAvMetricNumber(cell(qRows, i, q1Cols.redo), { asRatio: true }),
          chatbot: parseDaAvMetricNumber(cell(qRows, i, q1Cols.chatbot), { asRatio: true }),
          hass: parseDaAvMetricNumber(cell(qRows, i, q1Cols.hass), { asRatio: true }),
          accCoreParts: parseDaAvMetricNumber(cell(qRows, i, q1Cols.acp), { asRatio: true }),
          trainingAttendance: parseDaAvMetricNumber(cell(qRows, i, q1Cols.training), { asRatio: true }),
          linkageRatio: parseDaAvMetricNumber(cell(qRows, i, q1Cols.linkage), { asRatio: true }),
        },
      };
    }

    for (const qKey of ['Q2', 'Q3', 'Q4']) {
      const block = buildQ2Q3MetricBlock(qRows, i, cmap, qKey);
      if (!block) continue;
      quartersFound.add(qKey);
      quarters[qKey] = { ...block, year };
    }

    const finals = Object.values(quarters)
      .map((q) => q.finalResult)
      .filter((v) => v != null && Number.isFinite(v));
    const sheetAvg = parseDaAvMetricNumber(cell(qRows, i, avgIdx));
    const avg =
      sheetAvg != null
        ? sheetAvg
        : finals.length
          ? finals.reduce((a, b) => a + b, 0) / finals.length
          : null;

    const presentKeys = ['Q1', 'Q2', 'Q3', 'Q4'].filter((q) => quarters[q]?.present);
    const latestQ = presentKeys[presentKeys.length - 1] || 'Q2';
    const latestMetrics = quarters[latestQ]?.metrics || {};

    records.push({
      id: '',
      format: TCS_DA_AV_UNIFIED_FORMAT,
      name,
      code,
      engineerCode: code,
      sbaId: sbaId || staticRow.sbaId || '',
      photoUrl: DEFAULT_ENGINEER_PHOTO_URL,
      asc: asc || 'N/A',
      partnerName: partner || 'N/A',
      product: product || expectedProduct || 'DA',
      serviceType,
      status: String(cell(qRows, i, q3StatusIdx) || '').trim() || staticRow.status || '',
      productGroup: rowProductRaw || staticRow.productGroup || '',
      dedicated: staticRow.dedicated || '',
      majorMinor: staticRow.majorMinor || '',
      evaluationTarget:
        String(cell(qRows, i, q3TargetIdx) || '').trim() || staticRow.evaluationTarget || '',
      year,
      month: MONTH_BY_QUARTER[latestQ] || MONTH_BY_QUARTER.Q2,
      quarter: latestQ,
      quarters,
      engineerEvaluation: avg != null ? Number(Number(avg).toFixed(2)) : null,
      tcsScore: avg != null ? Number(Number(avg).toFixed(2)) : null,
      finalResultAvg: avg != null ? Number(Number(avg).toFixed(2)) : null,
      // Seed legacy flat fields so older DA/AV profile bars still light up after code search.
      ssrScore: quarters.Q1?.metrics?.ssr ?? null,
      redoRatio: latestMetrics.redo ?? quarters.Q1?.metrics?.redo ?? null,
      maintenanceModeRatio: latestMetrics.rnps ?? quarters.Q1?.metrics?.chatbot ?? null,
      oqcPassRate: latestMetrics.hass ?? quarters.Q1?.metrics?.hass ?? null,
      corePartsScore: quarters.Q1?.metrics?.accCoreParts ?? null,
      q1TrainingScore: latestMetrics.trainingAttendance ?? quarters.Q1?.metrics?.trainingAttendance ?? null,
      iqcSkipRatio: quarters.Q1?.metrics?.linkageRatio ?? null,
    });
  }

  return {
    records,
    headerRow,
    sheetName: qSheetName,
    quartersFound: [...quartersFound].sort(),
  };
}

/** Empty Master Results template workbook for Admin download (Q1–Q4). */
export function buildDaAvUnifiedTemplateWorkbook() {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([TCS_DA_AV_MASTER_HEADERS]),
    TCS_DA_AV_TEMPLATE_SHEET,
  );
  return wb;
}

export function downloadDaAvUnifiedTemplate() {
  const wb = buildDaAvUnifiedTemplateWorkbook();
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
}

/** Prefer checked-in Master Results workbook from /public/templates. */
export async function fetchDaAvUnifiedTemplateBuffer() {
  if (typeof fetch === 'function') {
    try {
      const res = await fetch(
        `${TCS_DA_AV_UNIFIED_TEMPLATE_PUBLIC_PATH}?v=${encodeURIComponent(TCS_DA_AV_UNIFIED_TEMPLATE_VERSION)}`,
        { cache: 'no-store' },
      );
      if (res.ok) return new Uint8Array(await res.arrayBuffer());
    } catch {
      /* fall through */
    }
  }
  return new Uint8Array(downloadDaAvUnifiedTemplate());
}

export function isDaAvUnifiedRecord(eng) {
  if (!eng) return false;
  if (eng.format === TCS_DA_AV_UNIFIED_FORMAT) return true;
  if (eng.format === 'unified_wide') return false;
  const q1 = eng?.quarters?.Q1?.metrics;
  if (q1 && ('chatbot' in q1 || 'linkageRatio' in q1 || 'accCoreParts' in q1)) return true;
  const q2 = eng?.quarters?.Q2?.metrics;
  if (q2 && ('rnps' in q2 || 'stCon' in q2 || 'repairVolume' in q2 || 'totalPoints' in q2)) return true;
  const q3 = eng?.quarters?.Q3?.metrics;
  if (q3 && ('rnps' in q3 || 'stCon' in q3 || 'repairVolume' in q3 || 'totalPoints' in q3)) return true;
  return false;
}

/** Prefer a human name over numeric codes / GSPN usernames. */
export function resolveDaAvDisplayName(eng) {
  const code = String(eng?.code || eng?.engineerCode || '').trim();
  const rawName = String(eng?.name || '').trim();
  if (isDaAvHumanName(rawName, code) && normalizeHeader(rawName) !== 'engineername') {
    return rawName;
  }
  if (/^gspn\./i.test(rawName)) {
    const fromNameSba = cleanDaAvSbaDisplayName(rawName);
    if (fromNameSba) return fromNameSba;
  }
  const sba = String(eng?.sbaId || '').trim();
  const fromSba = cleanDaAvSbaDisplayName(sba);
  if (fromSba) return fromSba;
  const directory = lookupDaAvDirectoryIdentity(code);
  if (directory?.name && isDaAvHumanName(directory.name, code)) return directory.name;
  if (directory?.sbaId) {
    const fromDirSba = cleanDaAvSbaDisplayName(directory.sbaId);
    if (fromDirSba) return fromDirSba;
  }
  if (rawName && !/^\d+$/.test(rawName) && normalizeHeader(rawName) !== 'engineername') return rawName;
  return code || '—';
}

function metricCard(label, value, kind = 'number') {
  return { label, value: value == null || !Number.isFinite(Number(value)) ? null : Number(value), kind };
}

function q2Q3KpiCards(metrics = {}) {
  const m = metrics || {};
  return [
    metricCard('RNPS', m.rnps, 'number'),
    metricCard('REDO', m.redo, 'number'),
    metricCard('Training Attendance', m.trainingAttendance, 'number'),
    metricCard('ST Con', m.stCon, 'number'),
    metricCard('MJ %', m.mjPct, 'number'),
    metricCard('Complete Repair', m.completeRepair, 'number'),
    metricCard('Kahoot', m.kahoot, 'number'),
    metricCard('Total Points', m.totalPoints, 'number'),
    metricCard('HASS', m.hass, 'number'),
    metricCard('Repair Volume', m.repairVolume, 'number'),
  ];
}

/** True when at least one quarter metric cell has a finite value. */
export function daAvQuarterHasKpiDetail(metrics = {}) {
  return Object.values(metrics || {}).some((v) => v != null && Number.isFinite(Number(v)));
}

/**
 * Live Firestore often has Q2/Q3 Final with empty metrics{} from an older upload.
 * Fall back to Master Results KPI directory so search/dossier cards stay populated.
 */
export function resolveDaAvQuarterMetrics(eng, quarterKey) {
  const q = String(quarterKey || '').toUpperCase();
  const fromDoc = eng?.quarters?.[q]?.metrics || {};
  if (daAvQuarterHasKpiDetail(fromDoc)) return { ...fromDoc };
  const code = String(eng?.code || eng?.engineerCode || '').trim();
  const fromDir = TCS_DA_AV_KPI_DIRECTORY?.[code]?.quarters?.[q]?.metrics;
  if (fromDir && daAvQuarterHasKpiDetail(fromDir)) return { ...fromDir };
  return { ...fromDoc };
}

/** Deep-merge DA/AV quarters so a later upload with KPI points replaces empty metrics{}. */
export function mergeDaAvQuarters(existing = {}, incoming = {}) {
  const out = { ...(existing || {}) };
  Object.entries(incoming || {}).forEach(([qk, block]) => {
    if (!block || typeof block !== 'object') return;
    const prev = out[qk] && typeof out[qk] === 'object' ? out[qk] : {};
    const prevMetrics = prev.metrics || {};
    const nextMetrics = block.metrics || {};
    const preferIncomingMetrics = daAvQuarterHasKpiDetail(nextMetrics);
    const preferPrevMetrics = !preferIncomingMetrics && daAvQuarterHasKpiDetail(prevMetrics);
    out[qk] = {
      ...prev,
      ...block,
      metrics: preferIncomingMetrics
        ? { ...nextMetrics }
        : preferPrevMetrics
          ? { ...prevMetrics }
          : { ...prevMetrics, ...nextMetrics },
      finalResult:
        block.finalResult != null && Number.isFinite(Number(block.finalResult))
          ? Number(block.finalResult)
          : prev.finalResult ?? null,
      present: block.present === true || prev.present === true || false,
    };
  });
  return out;
}

/**
 * KPI cards for DA/AV search/dossier — quarter-specific criteria from quarters{}.
 * Always returns the fixed card shell for Q1–Q4 so the grid never collapses when
 * Firestore still has legacy `{ present, finalResult, metrics: {} }` rows.
 * Pass the engineer as 3rd arg to auto-fill empty metrics from the Master Results directory.
 */
export function getDaAvQuarterKpiCards(quarterKey, metrics = {}, eng = null) {
  const q = String(quarterKey || '').toUpperCase();
  const m = eng ? resolveDaAvQuarterMetrics(eng, q) : (metrics || {});
  if (q === 'Q1') {
    return [
      metricCard('SSR', m.ssr, 'pct'),
      metricCard('REDO', m.redo, 'pct'),
      metricCard('Chatbot', m.chatbot, 'pct'),
      metricCard('HASS', m.hass, 'pct'),
      metricCard('Acc Core Parts', m.accCoreParts, 'pct'),
      metricCard('Training Attendance', m.trainingAttendance, 'pct'),
      metricCard('Linkage Ratio', m.linkageRatio, 'pct'),
    ];
  }
  // Q2 / Q3 / Q4 / unknown → same points layout (never return [] from empty metrics).
  return q2Q3KpiCards(m);
}

export function formatDaAvKpiValue(card) {
  if (!card || card.value == null || !Number.isFinite(Number(card.value))) return 'N/A';
  const n = Number(card.value);
  if (card.kind === 'pct') return `${n.toFixed(1)}%`;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function getDaAvQuarterFinal(eng, quarterKey) {
  const q = String(quarterKey || '').toUpperCase();
  const block = eng?.quarters?.[q];
  if (!block?.present) return null;
  const v = block.finalResult;
  return v == null || !Number.isFinite(Number(v)) ? null : Number(v);
}

export function getDaAvAverageFinal(eng) {
  if (eng?.finalResultAvg != null && Number.isFinite(Number(eng.finalResultAvg))) {
    return Number(eng.finalResultAvg);
  }
  const quarters = eng?.quarters || {};
  const vals = Object.values(quarters)
    .filter((q) => q?.present)
    .map((q) => q.finalResult)
    .filter((v) => v != null && Number.isFinite(Number(v)));
  if (!vals.length) {
    const t = parseFloat(eng?.engineerEvaluation ?? eng?.tcsScore);
    return Number.isFinite(t) ? t : null;
  }
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function listDaAvPresentQuarters(eng) {
  const quarters = eng?.quarters || {};
  return ['Q1', 'Q2', 'Q3', 'Q4'].filter((q) => quarters[q]?.present);
}

export function pickLatestDaAvQuarter(eng) {
  const keys = listDaAvPresentQuarters(eng);
  for (let i = keys.length - 1; i >= 0; i -= 1) {
    if (getDaAvQuarterFinal(eng, keys[i]) != null) return keys[i];
  }
  return keys[keys.length - 1] || null;
}
