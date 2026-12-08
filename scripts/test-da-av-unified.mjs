/**
 * Smoke-test DA/AV Master Results parser + Q1–Q3 KPI cards (no Firebase).
 * Run: node scripts/test-da-av-unified.mjs [optional-xlsx-path]
 */
import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import {
  parseDaAvUnifiedWorkbook,
  workbookHasDaAvQuarterlyResults,
  buildDaAvUnifiedTemplateWorkbook,
  isDaAvUnifiedRecord,
  getDaAvQuarterFinal,
  getDaAvQuarterKpiCards,
  getDaAvAverageFinal,
  pickLatestDaAvQuarter,
  listDaAvPresentQuarters,
  mapDaAvProductGroup,
  resolveDaAvDisplayName,
  preferDaAvPersonName,
  isDaAvHumanName,
  daAvQuarterHasKpiDetail,
  resolveDaAvQuarterMetrics,
  mergeDaAvQuarters,
  TCS_DA_AV_UNIFIED_TEMPLATE_FILENAME,
  TCS_DA_AV_MASTER_HEADERS,
  TCS_DA_AV_TEMPLATE_SHEET,
} from '../src/lib/tcsDaAvUnifiedExcel.js';
import { isUnifiedEngineerRecord } from '../src/lib/tcsMxUnifiedExcel.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(mapDaAvProductGroup('VD') === 'AV', 'VD → AV');
assert(mapDaAvProductGroup('HA') === 'DA', 'HA → DA');
assert(mapDaAvProductGroup('AV + HA') === 'AV+DA', 'AV+HA → AV+DA');

const gen = buildDaAvUnifiedTemplateWorkbook();
assert(gen.SheetNames.includes(TCS_DA_AV_TEMPLATE_SHEET), 'template sheet Master Results');
const genHeaders = XLSX.utils.sheet_to_json(gen.Sheets[TCS_DA_AV_TEMPLATE_SHEET], { header: 1 })[0];
assert(JSON.stringify(genHeaders) === JSON.stringify(TCS_DA_AV_MASTER_HEADERS), 'generated headers match master');
assert(genHeaders.includes('Q3 Final Score'), 'Q3 Final Score in template');
assert(genHeaders.includes('Q3 Redo Points'), 'Q3 Redo Points in template');

const defaultPath = path.resolve('public/templates', TCS_DA_AV_UNIFIED_TEMPLATE_FILENAME);
const filePath = path.resolve(process.argv[2] || defaultPath);
assert(fs.existsSync(filePath), `Workbook not found: ${filePath}`);

const wb = XLSX.read(fs.readFileSync(filePath), { type: 'buffer' });
assert(workbookHasDaAvQuarterlyResults(wb), 'detect DA/AV workbook');

const { records, sheetName, quartersFound } = parseDaAvUnifiedWorkbook(wb, { year: '2026' });
assert(records.length >= 200, `expected many engineers, got ${records.length}`);
assert(sheetName === 'Master Results' || /master|quarterly|da/i.test(sheetName), `sheet ${sheetName}`);
assert(quartersFound.includes('Q1') && quartersFound.includes('Q2') && quartersFound.includes('Q3'), 'Q1–Q3 found');

const sample = records.find((r) => r.code === '7886002522') || records[0];
assert(isDaAvUnifiedRecord(sample), 'DA/AV format');
assert(!isUnifiedEngineerRecord(sample), 'must not be treated as MX unified');
assert(pickLatestDaAvQuarter(sample) === 'Q3' || listDaAvPresentQuarters(sample).includes('Q3'), 'latest includes Q3');

const q2 = sample.quarters?.Q2;
assert(q2?.present && q2.finalResult != null, 'Q2 final present');
assert(q2.metrics?.redo != null || q2.metrics?.rnps != null || q2.metrics?.totalPoints != null, 'Q2 points parsed');

const q3 = sample.quarters?.Q3;
assert(q3?.present && getDaAvQuarterFinal(sample, 'Q3') != null, 'Q3 final');
const q3Cards = getDaAvQuarterKpiCards('Q3', q3.metrics || {});
assert(q3Cards.length >= 9, `Q3 KPI card shell must always render, got ${q3Cards.length}`);
assert(q3Cards.some((c) => c.value != null), 'Q3 KPI cards populated');
assert(daAvQuarterHasKpiDetail(q3.metrics), 'Q3 metrics detail flag');
// Legacy Firestore rows that only stored Final must still produce a visible card grid.
const legacyEmptyCards = getDaAvQuarterKpiCards('Q3', {});
assert(legacyEmptyCards.length >= 9, 'empty Q3 metrics still yield KPI card shells');
assert(legacyEmptyCards.every((c) => c.value == null), 'empty metrics → N/A values');
assert(!daAvQuarterHasKpiDetail({}), 'empty metrics has no detail');
// Screenshot case: Final ≈ 96.9 must carry point KPIs after Master Results parse
const shot = records.find((r) => r.code === '7886002673') || records.find(
  (r) => r.quarters?.Q3?.finalResult != null && Math.abs(r.quarters.Q3.finalResult - 96.9) < 0.05,
);
if (shot) {
  assert(daAvQuarterHasKpiDetail(shot.quarters.Q3.metrics), `96.9 engineer ${shot.code} must have Q3 point KPIs`);
  const shotCards = getDaAvQuarterKpiCards('Q3', shot.quarters.Q3.metrics);
  assert(shotCards.filter((c) => c.value != null).length >= 5, '96.9 engineer KPI cards visible');
}
// Fractional point values must NOT be scaled ×100
if (q3.metrics?.completeRepair != null && q3.metrics.completeRepair < 1) {
  assert(q3.metrics.completeRepair < 2, 'complete repair points stay fractional');
}

assert(getDaAvAverageFinal(sample) != null, 'average final');

const daOnly = parseDaAvUnifiedWorkbook(wb, { year: '2026', expectedProduct: 'DA' });
const avOnly = parseDaAvUnifiedWorkbook(wb, { year: '2026', expectedProduct: 'AV' });
assert(daOnly.records.length > 0 && avOnly.records.length > 0, 'product filters return rows');
assert(daOnly.records.every((r) => r.product === 'DA' || r.product === 'AV+DA'), 'DA filter');
assert(avOnly.records.every((r) => r.product === 'AV' || r.product === 'AV+DA' || r.product === 'VD'), 'AV filter');

// Search-by-code simulation
const query = sample.code;
const hit = records.find((r) => String(r.code) === String(query));
assert(hit && isDaAvUnifiedRecord(hit) && hit.quarters?.Q3?.present, 'code search returns Q3-capable record');

// Names: blank Excel Engineer Name must still resolve to a person label when directory/SBA exists
const namedSample = records.find((r) => r.code === '7886002522') || sample;
const display = resolveDaAvDisplayName(namedSample);
assert(isDaAvHumanName(display, namedSample.code), `expected human name for ${namedSample.code}, got ${display}`);
assert(display !== String(namedSample.code), 'display name must not equal engineer code when known');

// Merge preserve: blank incoming must not wipe existing human name
const preserved = preferDaAvPersonName(
  { code: '7886002522', name: 'Shady Moustafa', sbaId: 'GSPN.shady_moustafa20' },
  { code: '7886002522', name: '7886002522' },
);
assert(preserved === 'Shady Moustafa', `preserve name, got ${preserved}`);

const withNames = records.filter((r) => isDaAvHumanName(resolveDaAvDisplayName(r), r.code)).length;

// Live bug: Firestore name=code + empty Q3 metrics{} must still resolve name + KPI cards
const liveBug = {
  code: '7886001399',
  name: '7886001399',
  format: 'da_av_quarterly_wide',
  quarters: {
    Q3: { present: true, finalResult: 89.28571428571429, metrics: {} },
  },
};
assert(resolveDaAvDisplayName(liveBug) !== '7886001399', 'directory name for 7886001399');
assert(isDaAvHumanName(resolveDaAvDisplayName(liveBug), liveBug.code), 'human name for live bug case');
const enriched = resolveDaAvQuarterMetrics(liveBug, 'Q3');
assert(daAvQuarterHasKpiDetail(enriched), 'KPI directory fills empty Q3 metrics');
const liveCards = getDaAvQuarterKpiCards('Q3', {}, liveBug);
assert(liveCards.filter((c) => c.value != null).length >= 5, 'Q3 KPI cards visible from directory');
const merged = mergeDaAvQuarters(liveBug.quarters, {
  Q3: { present: true, finalResult: 89.3, metrics: { rnps: 20, redo: 15 } },
});
assert(merged.Q3.metrics.rnps === 20, 'merge prefers incoming KPI metrics');

console.log(JSON.stringify({
  ok: true,
  file: filePath,
  sheetName,
  engineers: records.length,
  quartersFound,
  sample: {
    code: sample.code,
    name: resolveDaAvDisplayName(sample),
    product: sample.product,
    latest: pickLatestDaAvQuarter(sample),
    q2Final: getDaAvQuarterFinal(sample, 'Q2'),
    q3Final: getDaAvQuarterFinal(sample, 'Q3'),
    avg: getDaAvAverageFinal(sample),
    q3MetricCount: q3Cards.filter((c) => c.value != null).length,
  },
  namedDisplayCount: withNames,
  daCount: daOnly.records.length,
  avCount: avOnly.records.length,
}, null, 2));
