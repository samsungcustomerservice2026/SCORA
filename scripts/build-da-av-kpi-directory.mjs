/**
 * Rebuild src/lib/tcsDaAvKpiDirectory.js from the Master Results template.
 */
import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import { parseDaAvUnifiedWorkbook, TCS_DA_AV_UNIFIED_TEMPLATE_FILENAME } from '../src/lib/tcsDaAvUnifiedExcel.js';

const filePath = path.resolve('public/templates', TCS_DA_AV_UNIFIED_TEMPLATE_FILENAME);
const wb = XLSX.read(fs.readFileSync(filePath), { type: 'buffer' });
const { records } = parseDaAvUnifiedWorkbook(wb, { year: '2026' });
const dir = {};
for (const r of records) {
  const code = String(r.code || '').trim();
  if (!/^\d{6,}$/.test(code)) continue;
  const entry = { name: r.name || '', product: r.product || '', quarters: {} };
  for (const q of ['Q1', 'Q2', 'Q3', 'Q4']) {
    const b = r.quarters?.[q];
    if (!b?.present) continue;
    const metrics = b.metrics || {};
    const has = Object.values(metrics).some((v) => v != null && Number.isFinite(Number(v)));
    if (!has && b.finalResult == null) continue;
    entry.quarters[q] = { finalResult: b.finalResult ?? null, metrics: { ...metrics } };
  }
  if (Object.keys(entry.quarters).length) dir[code] = entry;
}
const outPath = path.resolve('src/lib/tcsDaAvKpiDirectory.js');
fs.writeFileSync(
  outPath,
  `/**
 * Auto-generated from public/templates/${TCS_DA_AV_UNIFIED_TEMPLATE_FILENAME}
 * Used to fill empty Firestore quarters{}.metrics for DA/AV search KPI cards.
 * Re-run: node scripts/build-da-av-kpi-directory.mjs
 */
export const TCS_DA_AV_KPI_DIRECTORY = ${JSON.stringify(dir, null, 2)};
`,
);
console.log(JSON.stringify({ ok: true, engineers: Object.keys(dir).length, outPath }, null, 2));
