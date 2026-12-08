/**
 * Dashboard ladder quarter keys — only periods with real uploaded results.
 * Prevents unfinished Q4 (empty placeholders / winners-only configs) from
 * appearing on MX Engineers / DA / AV quarterly navigators.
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

function getQuarterFromMonth(monthName) {
  if (monthName === undefined || monthName === null || monthName === '') return null;
  if (typeof monthName === 'number' && monthName >= 1 && monthName <= 12) {
    return `Q${Math.floor((monthName - 1) / 3) + 1}`;
  }
  const raw = String(monthName).trim();
  if (/^Q[1-4]$/i.test(raw)) return raw.toUpperCase();
  const m = raw.toLowerCase();
  if (['january', 'february', 'march', 'jan', 'feb', 'mar'].includes(m)) return 'Q1';
  if (['april', 'may', 'june', 'apr', 'jun'].includes(m)) return 'Q2';
  if (['july', 'august', 'september', 'jul', 'aug', 'sep', 'sept'].includes(m)) return 'Q3';
  if (['october', 'november', 'december', 'oct', 'nov', 'dec'].includes(m)) return 'Q4';
  const idx = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december',
  ].indexOf(m);
  if (idx >= 0) return `Q${Math.floor(idx / 3) + 1}`;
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
  // present missing/undefined + no scores → unfinished placeholder (common for empty Q4)
  return false;
}

/**
 * Legacy month/quarter rows need a real TCS / evaluation score.
 * Template KPI strings (examScore:"80") with tcsScore 0 must NOT invent unfinished Q4.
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
 * Collect ladder quarter keys (latest-first).
 * @param {object[]} engineers
 * @param {{
 *   isTcsMode?: boolean,
 *   appMode?: string,
 *   product?: string,
 *   mxRole?: string,
 *   winnersConfigs?: object[],
 * }} [opts]
 */
export function collectDashboardQuarterKeys(engineers = [], opts = {}) {
  const {
    isTcsMode = false,
    appMode = '',
    product = '',
    mxRole = 'engineers',
    winnersConfigs = [],
  } = opts;

  const seen = new Set();
  (engineers || []).forEach((e) => {
    const yk = normalizeYearKey(e?.year);
    if (!yk) return;

    const quarterMap = e?.quarters && typeof e.quarters === 'object' ? e.quarters : null;
    if (quarterMap) {
      Object.keys(quarterMap).forEach((qk) => {
        const q = String(qk || '').toUpperCase();
        if (!/^Q[1-4]$/.test(q)) return;
        if (quarterBlockHasResults(quarterMap[qk] || quarterMap[q])) {
          seen.add(`${q}-${yk}`);
        }
      });
      // Do not invent quarters from stale top-level month/quarter on unified docs.
      return;
    }

    // Junk / incomplete legacy rows (month=November, tcsScore=0) must not open unfinished Q4.
    if (!legacyRowHasResults(e)) return;

    if (e?.month) {
      const q = legacyMonthToQuarter(e.month);
      if (q && /^Q[1-4]$/.test(q)) seen.add(`${q}-${yk}`);
    }
    let qf = String(e?.quarter || '').toUpperCase().replace(/\s/g, '');
    if (/^[1-4]$/.test(qf)) qf = `Q${qf}`;
    if (/^Q[1-4]$/.test(qf)) seen.add(`${qf}-${yk}`);
  });

  // Receptionists / Galaxy may navigate via winners saved before roster upload.
  // MX Engineers / DA / AV require uploaded results — never open unfinished Q4 from winners alone.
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

  return [...seen]
    .filter((k) => /^Q[1-4]-\d{4}$/.test(k))
    .sort((a, b) => {
      const [qa, ya] = a.split('-');
      const [qb, yb] = b.split('-');
      if (parseInt(yb, 10) !== parseInt(ya, 10)) return parseInt(yb, 10) - parseInt(ya, 10);
      return parseInt(qb.replace('Q', ''), 10) - parseInt(qa.replace('Q', ''), 10);
    });
}
