/**
 * Ladder quarter-key filter — unfinished / empty Q4 must stay hidden for MX Engineers.
 * Run: node scripts/test-dashboard-quarter-keys.mjs
 */
import {
  quarterBlockHasResults,
  legacyRowHasResults,
  legacyMonthToQuarter,
  hasDashboardEngineerCode,
  collectDashboardQuarterKeys,
} from '../src/lib/tcsDashboardQuarters.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(!quarterBlockHasResults(null), 'null block');
assert(!quarterBlockHasResults({ present: false }), 'present false');
assert(!quarterBlockHasResults({}), 'empty placeholder');
assert(!quarterBlockHasResults({ present: true, metrics: {} }), 'present true empty metrics');
assert(quarterBlockHasResults({ present: true, finalResult: 96.5 }), 'final result');
assert(quarterBlockHasResults({ present: true, metrics: { ssr: 20 } }), 'metric value');
assert(quarterBlockHasResults({ finalResult: 88 }), 'final without present flag');

assert(hasDashboardEngineerCode({ code: '7886002522' }), 'numeric code ok');
assert(!hasDashboardEngineerCode({ code: 'MAHMOUD' }), 'name is not engineer code');
assert(!hasDashboardEngineerCode({ code: '' }), 'blank code');

const mxDocs = [
  {
    year: 2026,
    month: 'December',
    quarter: 'Q4',
    code: '7886000001',
    product: 'MX',
    quarters: {
      Q1: { present: true, finalResult: 90, metrics: { ssr: 1 } },
      Q2: { present: true, finalResult: 95, metrics: {} },
      Q3: { present: true, finalResult: 88, metrics: {} },
      Q4: { present: false, finalResult: null, metrics: {} },
    },
  },
  {
    year: 2026,
    code: '7886000002',
    quarters: {
      Q3: { present: true, finalResult: 91 },
      Q4: {}, // empty cells
    },
  },
];

const winnersQ4 = [
  { product: 'MX', mxRole: 'engineers', quarterKey: 'Q4-2026', winners: ['7886000001', '7886000002', '7886000003'] },
];

const engineerKeys = collectDashboardQuarterKeys(mxDocs, {
  isTcsMode: true,
  appMode: 'TCS_MX',
  product: 'MX',
  mxRole: 'engineers',
  winnersConfigs: winnersQ4,
});
assert(!engineerKeys.includes('Q4-2026'), `MX engineers must hide empty Q4, got ${engineerKeys.join(',')}`);
assert(engineerKeys[0] === 'Q3-2026', `latest completed should be Q3, got ${engineerKeys[0]}`);
assert(engineerKeys.includes('Q1-2026') && engineerKeys.includes('Q2-2026'), 'Q1/Q2 retained');

const receptionistKeys = collectDashboardQuarterKeys([], {
  isTcsMode: true,
  appMode: 'TCS_MX',
  product: 'MX',
  mxRole: 'receptionists',
  winnersConfigs: [
    { product: 'MX', mxRole: 'receptionists', quarterKey: 'Q4-2026', winners: ['r1'] },
  ],
});
assert(receptionistKeys.includes('Q4-2026'), 'receptionists may navigate winners-only Q4');

const withRealQ4 = collectDashboardQuarterKeys(
  [
    {
      year: 2026,
      code: '7886000099',
      quarters: {
        Q3: { present: true, finalResult: 80 },
        Q4: { present: true, finalResult: 77.5, metrics: { ssr: 10 } },
      },
    },
  ],
  { isTcsMode: true, appMode: 'TCS_MX', product: 'MX', mxRole: 'engineers', winnersConfigs: [] },
);
assert(withRealQ4.includes('Q4-2026'), 'real Q4 results must still appear');

assert(!legacyRowHasResults({ month: 'November', year: '2026', tcsScore: 0, code: 'MAHMOUD' }), 'zero-score legacy');
assert(legacyMonthToQuarter('November') === 'Q4', 'November → Q4');
assert(legacyMonthToQuarter('RAYA - Helwan') == null, 'ASC name is not a month');
assert(legacyRowHasResults({ month: 'March', year: '2026', tcsScore: 95.3 }), 'real legacy score');

const junkLegacyKeys = collectDashboardQuarterKeys(
  [
    ...mxDocs,
    { code: 'MAHMOUD', month: 'November', year: '2026', tcsScore: 0, product: 'MX', examScore: '80' },
    { code: 'SAM-001', month: 'March', year: '2025', tcsScore: 0, product: 'MX' },
  ],
  { isTcsMode: true, appMode: 'TCS_MX', product: 'MX', mxRole: 'engineers', winnersConfigs: winnersQ4 },
);
assert(!junkLegacyKeys.includes('Q4-2026'), `junk November must not create Q4, got ${junkLegacyKeys.join(',')}`);
assert(junkLegacyKeys[0] === 'Q3-2026', `default pill must be Q3, got ${junkLegacyKeys[0]}`);

// Empty Q4 cells on every coded engineer → no Q4 key
const emptyQ4Only = collectDashboardQuarterKeys(
  [
    {
      code: '7886001111',
      year: 2026,
      quarters: {
        Q3: { present: true, finalResult: 90 },
        Q4: { present: false, finalResult: null, metrics: {} },
      },
    },
  ],
  { isTcsMode: true, appMode: 'TCS_MX', product: 'MX', mxRole: 'engineers', winnersConfigs: winnersQ4 },
);
assert.deepEqual = undefined;
assert(!emptyQ4Only.includes('Q4-2026'), 'empty Q4 cells hidden');
assert(emptyQ4Only[0] === 'Q3-2026', 'defaults to Q3');

console.log(JSON.stringify({ ok: true, engineerKeys, receptionistKeys, withRealQ4, junkLegacyKeys, emptyQ4Only }, null, 2));
