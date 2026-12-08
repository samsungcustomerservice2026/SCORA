/**
 * Dashboard ladder quarter keys — only periods with real uploaded engineer results.
 * Empty Q4 (no Final / no engineer codes) must never appear on MX Engineers.
 */

function normalizeYearKey(y) {
  if (y === undefined || y === null || y === '') return null;
  const s = String(y).trim().replace(/,/g, '');
  if (/^\d{4}$/.test(s)) return s;
  const n = parseInt(s, 10);
  if (Number.isFinite(n) && n >= 1950 && n <= 2100) return String(n);
  if (/^\d{2}$/.test(s)) {
    const v = parseInt(s, 10);
    return v >= 0 && v <= 99 ? (v < 50 ? `20${s.padStart(2, '0')}` : `19${s}`) : null;
  }
  return null;
}

const CALENDAR_MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

/** True when a quarters{} block has a usable Final / Actual / GT or present metrics. */
export function quarterBlockHasResults(block) {
  if (!block || typeof block !== 'object') return false;
  if (block.present === false) return false;
  const scoreFields = [block.finalResult, block.actualResult, block.generalTotal];
  if (scoreFields.some((v) => v != null && Number.isFinite(Number(v)))) return true;
  if (block.present === true) {
    const metrics = block.metrics || {};
    return Object.values(metrics).some((v) => v != null && Number.isFinite(Number(v)));
  }
  return false;
}

/**
 * Legacy month/quarter rows need a real TCS / evaluation score.
 * Template KPI strings with tcsScore 0 must NOT invent unfinished Q4.
 */
export function legacyRowHasResults(row) {
  if (!row || typeof row !== 'object') return false;
  const score = Number(row.engineerEvaluation ?? row.tcsScore ?? row.finalResultAvg);
  return Number.isFinite(score) && score > 0;
}

/** Map only real calendar month names → Qn (ignore ASC names wrongly stored in month). */
export function legacyMonthToQuarter(monthName) {
  if (monthName === undefined || monthName === null || monthName === '') return null;
  if (typeof monthName === 'number' && monthName >= 1 && monthName <= 12) {
    return `Q${Math.floor((monthName - 1) / 3) + 1}`;
  }
  const m = String(monthName).trim().toLowerCase();
  if (!m || /^Q[1-4]$/i.test(m)) return null;
  const hit = CALENDAR_MONTHS.find((name) => name === m || name.startsWith(m.slice(0, 3)));
  if (!hit) return null;
  return `Q${Math.floor(CALENDAR_MONTHS.indexOf(hit) / 3) + 1}`;
}

/**
 * Real TCS engineer codes are numeric (e.g. 7886002522).
 * Names / placeholders like "MAHMOUD" must not open a ladder quarter.
 */
export function hasDashboardEngineerCode(row) {
  const code = String(row?.code || row?.engineerCode || '').trim();
  return /^\d{6,}$/.test(code);
}

function sortQuarterKeysLatestFirst(keys) {
  return [...keys]
    .filter((k) => /^Q[1-4]-\d{4}$/.test(k))
    .sort((a, b) => {
      const [qa, ya] = a.split('-');
      const [qb, yb] = b.split('-');
      if (parseInt(yb, 10) !== parseInt(ya, 10)) return parseInt(yb, 10) - parseInt(ya, 10);
      return parseInt(qb.replace('Q', ''), 10) - parseInt(qa.replace('Q', ''), 10);
    });
}

/**
 * Collect ladder quarter keys (latest-first).
 * A quarter is included only when at least one row with a real engineer code
 * has uploaded results for that quarter — empty Q4 cells stay hidden.
 */
export function collectDashboardQuarterKeys(engineers = [], opts = {}) {
  const {
    isTcsMode = false,
    appMode = '',
    product = '',
    mxRole = 'engineers',
    winnersConfigs = [],
  } = opts;

  /** @type {Map<string, number>} */
  const codedCounts = new Map();
  const bump = (key) => codedCounts.set(key, (codedCounts.get(key) || 0) + 1);

  (engineers || []).forEach((e) => {
    if (!hasDashboardEngineerCode(e)) return;
    const yk = normalizeYearKey(e?.year);
    if (!yk) return;

    const quarterMap = e?.quarters && typeof e.quarters === 'object' ? e.quarters : null;
    if (quarterMap) {
      Object.keys(quarterMap).forEach((qk) => {
        const q = String(qk || '').toUpperCase();
        if (!/^Q[1-4]$/.test(q)) return;
        if (quarterBlockHasResults(quarterMap[qk] || quarterMap[q])) {
          bump(`${q}-${yk}`);
        }
      });
      return;
    }

    if (!legacyRowHasResults(e)) return;

    if (e?.month) {
      const q = legacyMonthToQuarter(e.month);
      if (q && /^Q[1-4]$/.test(q)) bump(`${q}-${yk}`);
    }
    let qf = String(e?.quarter || '').toUpperCase().replace(/\s/g, '');
    if (/^[1-4]$/.test(qf)) qf = `Q${qf}`;
    if (/^Q[1-4]$/.test(qf)) bump(`${qf}-${yk}`);
  });

  const seen = new Set([...codedCounts.keys()].filter((k) => (codedCounts.get(k) || 0) > 0));

  // Receptionists / Galaxy may navigate via winners saved before roster upload.
  // Engineers / DA / AV: never open empty Q4 from winners alone.
  if (isTcsMode) {
    const role = appMode === 'TCS_MX' ? mxRole || 'engineers' : 'engineers';
    const allowWinnersOnlyQuarter = appMode === 'TCS_MX' && role !== 'engineers';
    if (allowWinnersOnlyQuarter) {
      const productKey = String(product || '').toUpperCase();
      (winnersConfigs || []).forEach((cfg) => {
        if (!productKey || String(cfg?.product || '').toUpperCase() !== productKey) return;
        const cfgRole = String(cfg?.mxRole || 'engineers');
        if (cfgRole !== role) return;
        const qk = String(cfg?.quarterKey || '').toUpperCase();
        if (/^Q[1-4]-\d{4}$/.test(qk) && Array.isArray(cfg?.winners) && cfg.winners.length > 0) {
          seen.add(qk);
        }
      });
    }
  }

  let keys = sortQuarterKeysLatestFirst([...seen]);

  // MX Engineers only (not GC / receptionist / DA / AV): unfinished Q4 has empty cells —
  // never list Q4-* until a coded engineer has a real Q4 Final/Actual/GT.
  if (isTcsMode && appMode === 'TCS_MX' && (mxRole || 'engineers') === 'engineers') {
    keys = keys.filter((k) => {
      if (!String(k).toUpperCase().startsWith('Q4-')) return true;
      const year = String(k).split('-')[1];
      return (engineers || []).some(
        (e) =>
          hasDashboardEngineerCode(e) &&
          normalizeYearKey(e?.year) === year &&
          quarterBlockHasResults(e?.quarters?.Q4 || e?.quarters?.q4),
      );
    });
  }

  return keys;
}
