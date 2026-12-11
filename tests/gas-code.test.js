'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createGasHarness(initialRows) {
  const rows = initialRows ? initialRows.map((r) => r.slice()) : [];
  const cacheStore = new Map();
  let lockAcquiredCount = 0;
  let lockReleasedCount = 0;
  let shouldTimeoutLock = false;

  const mockSheet = {
    getLastRow() {
      return rows.length;
    },
    appendRow(row) {
      rows.push(row.slice());
    },
    getRange(startRow, startCol, numRows, numCols) {
      return {
        getValues() {
          const out = [];
          for (let r = 0; r < numRows; r++) {
            const sourceRow = rows[startRow - 1 + r] || [];
            const slice = [];
            for (let c = 0; c < numCols; c++) {
              slice.push(sourceRow[startCol - 1 + c]);
            }
            out.push(slice);
          }
          return out;
        }
      };
    }
  };

  const sandbox = {
    console,
    Date,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    RegExp,
    Error,
    SpreadsheetApp: {
      getActiveSpreadsheet() {
        return {
          getSheetByName(name) {
            return name === 'Ranking' ? mockSheet : null;
          },
          getSheets() {
            return [mockSheet];
          },
          insertSheet() {
            return mockSheet;
          }
        };
      }
    },
    CacheService: {
      getScriptCache() {
        return {
          get(key) {
            return cacheStore.has(key) ? cacheStore.get(key) : null;
          },
          put(key, value) {
            cacheStore.set(key, String(value));
          }
        };
      }
    },
    LockService: {
      getScriptLock() {
        return {
          waitLock() {
            if (shouldTimeoutLock) {
              throw new Error('Lock timeout');
            }
            lockAcquiredCount += 1;
          },
          releaseLock() {
            lockReleasedCount += 1;
          }
        };
      }
    },
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput(text) {
        return {
          _text: text,
          _mimeType: null,
          setMimeType(type) {
            this._mimeType = type;
            return this;
          },
          getContent() {
            return this._text;
          }
        };
      }
    }
  };

  const gasPath = path.join(__dirname, '..', 'gas', 'Code.gs');
  const gasSource = fs.readFileSync(gasPath, 'utf8');
  vm.createContext(sandbox);
  vm.runInContext(gasSource, sandbox, { filename: 'gas/Code.gs' });

  return {
    sandbox,
    rows,
    cacheStore,
    setLockTimeout(flag) {
      shouldTimeoutLock = flag;
    },
    getLockStats() {
      return { lockAcquiredCount, lockReleasedCount };
    },
    post(bodyObj) {
      const raw = typeof bodyObj === 'string' ? bodyObj : JSON.stringify(bodyObj);
      const output = sandbox.doPost({ postData: { contents: raw } });
      return JSON.parse(output.getContent());
    },
    get() {
      const output = sandbox.doGet({});
      return JSON.parse(output.getContent());
    }
  };
}

test('IT-GAS-01: doPost parses text/plain JSON, locks script, and appends 6-column row', () => {
  const gas = createGasHarness();
  const res = gas.post({
    name: '  テスト太郎  ',
    score: 2450,
    game: 'kakutile',
    version: '1.0.0',
    submissionId: 'sub_1733927000_abcd1234',
    clientId: 'cli_1234567890abcdef'
  });

  assert.equal(res.ok, true);
  assert.equal(res.duplicate, false);
  assert.equal(res.entry.name, 'テスト太郎');
  assert.equal(res.entry.score, 2450);

  assert.equal(gas.rows.length, 2);
  assert.deepEqual(Array.from(gas.rows[0]), [
    'timestamp',
    'name',
    'score',
    'game',
    'version',
    'submissionId'
  ]);
  assert.equal(gas.rows[1][1], 'テスト太郎');
  assert.equal(gas.rows[1][2], 2450);
  assert.equal(gas.rows[1][3], 'kakutile');
  assert.equal(gas.rows[1][4], '1.0.0');
  assert.equal(gas.rows[1][5], 'sub_1733927000_abcd1234');

  const locks = gas.getLockStats();
  assert.equal(locks.lockAcquiredCount, 1);
  assert.equal(locks.lockReleasedCount, 1);
});

test('IT-GAS-02: doPost deduplicates repeated submissionId without appending duplicate row', () => {
  const gas = createGasHarness();
  const first = gas.post({
    name: 'PlayerOne',
    score: 1500,
    submissionId: 'sub_unique_0001',
    clientId: 'cli_first_000001'
  });
  assert.equal(first.ok, true);
  assert.equal(first.duplicate, false);

  const dup = gas.post({
    name: 'PlayerOne',
    score: 1500,
    submissionId: 'sub_unique_0001',
    clientId: 'cli_second_00002'
  });
  assert.equal(dup.ok, true);
  assert.equal(dup.duplicate, true);
  assert.equal(gas.rows.length, 2);
});

test('IT-GAS-03: doPost enforces rate limit, input validation, and lock timeout', () => {
  const gas = createGasHarness();
  const initial = gas.post({
    name: 'RateTester',
    score: 800,
    submissionId: 'sub_rate_0001',
    clientId: 'cli_rate_0001'
  });
  assert.equal(initial.ok, true);

  const rateLimited = gas.post({
    name: 'RateTester',
    score: 900,
    submissionId: 'sub_rate_0002',
    clientId: 'cli_rate_0001'
  });
  assert.equal(rateLimited.ok, false);
  assert.equal(rateLimited.error, 'RATE_LIMITED');
  assert.equal(gas.rows.length, 2);

  const invalidJson = gas.post('{broken json');
  assert.equal(invalidJson.ok, false);
  assert.equal(invalidJson.error, 'INVALID_JSON');

  const emptyName = gas.post({
    name: '   ',
    score: 100,
    submissionId: 'sub_badname_01',
    clientId: 'cli_other_0001'
  });
  assert.equal(emptyName.ok, false);
  assert.equal(emptyName.error, 'INVALID_NAME');

  const longName = gas.post({
    name: 'あ'.repeat(21),
    score: 100,
    submissionId: 'sub_badname_02',
    clientId: 'cli_other_0002'
  });
  assert.equal(longName.ok, false);
  assert.equal(longName.error, 'INVALID_NAME');

  const negativeScore = gas.post({
    name: 'Tester',
    score: -1,
    submissionId: 'sub_badscore_01',
    clientId: 'cli_other_0003'
  });
  assert.equal(negativeScore.ok, false);
  assert.equal(negativeScore.error, 'INVALID_SCORE');

  const overMaxScore = gas.post({
    name: 'Tester',
    score: 1000000,
    submissionId: 'sub_badscore_02',
    clientId: 'cli_other_0004'
  });
  assert.equal(overMaxScore.ok, false);
  assert.equal(overMaxScore.error, 'INVALID_SCORE');

  gas.setLockTimeout(true);
  const timeoutRes = gas.post({
    name: 'Tester',
    score: 1200,
    submissionId: 'sub_timeout_01',
    clientId: 'cli_other_0005'
  });
  assert.equal(timeoutRes.ok, false);
  assert.equal(timeoutRes.error, 'LOCK_TIMEOUT');
  assert.equal(gas.rows.length, 2);
});

test('IT-GAS-04: doGet returns top 10 sorted by score desc then timestamp asc without submissionId', () => {
  const emptyGas = createGasHarness();
  assert.deepEqual(emptyGas.get(), { ok: true, ranking: [] });

  const initialRows = [
    ['timestamp', 'name', 'score', 'game', 'version', 'submissionId'],
    ['2026-12-01T10:00:00.000Z', 'P01', 100, 'kakutile', '1.0.0', 'sub_00000001'],
    ['2026-12-01T10:05:00.000Z', 'P02_LaterTie', 500, 'kakutile', '1.0.0', 'sub_00000002'],
    ['2026-12-01T10:01:00.000Z', 'P03_EarlierTie', 500, 'kakutile', '1.0.0', 'sub_00000003'],
    ['2026-12-01T10:02:00.000Z', 'P04', 1200, 'kakutile', '1.0.0', 'sub_00000004'],
    ['2026-12-01T10:03:00.000Z', 'P05', 650, 'kakutile', '1.0.0', 'sub_00000005'],
    ['2026-12-01T10:04:00.000Z', 'P06', 800, 'kakutile', '1.0.0', 'sub_00000006'],
    ['2026-12-01T10:06:00.000Z', 'P07', 2000, 'kakutile', '1.0.0', 'sub_00000007'],
    ['2026-12-01T10:07:00.000Z', 'P08', 1500, 'kakutile', '1.0.0', 'sub_00000008'],
    ['2026-12-01T10:08:00.000Z', 'P09', 900, 'kakutile', '1.0.0', 'sub_00000009'],
    ['2026-12-01T10:09:00.000Z', 'P10', 700, 'kakutile', '1.0.0', 'sub_00000010'],
    ['2026-12-01T10:10:00.000Z', 'P11', 600, 'kakutile', '1.0.0', 'sub_00000011'],
    ['2026-12-01T10:11:00.000Z', 'P12', 1100, 'kakutile', '1.0.0', 'sub_00000012']
  ];

  const gas = createGasHarness(initialRows);
  const res = gas.get();

  assert.equal(res.ok, true);
  assert.equal(res.ranking.length, 10);
  assert.equal(res.ranking[0].rank, 1);
  assert.equal(res.ranking[0].name, 'P07');
  assert.equal(res.ranking[0].score, 2000);
  assert.equal(res.ranking[9].name, 'P03_EarlierTie');
  assert.equal(res.ranking[9].rank, 10);
  assert.equal(res.ranking.some((item) => item.name === 'P02_LaterTie'), false);

  for (const item of res.ranking) {
    assert.equal('submissionId' in item, false);
    assert.equal('clientId' in item, false);
  }

  const edgeRows = [
    ['timestamp', 'name', 'score', 'game', 'version', 'submissionId'],
    ['2026-12-01T10:00:00.000Z', 0, 300, 'kakutile', '1.0.0', 'sub_edge_0001'],
    ['2026-12-01T10:01:00.000Z', false, 200, 'kakutile', '1.0.0', 'sub_edge_0002'],
    ['2026-12-01T10:02:00.000Z', 'BlankScore', '', 'kakutile', '1.0.0', 'sub_edge_0003'],
    ['2026-12-01T10:03:00.000Z', 'NullScore', null, 'kakutile', '1.0.0', 'sub_edge_0004'],
    ['2026-12-01T10:04:00.000Z', 'BoolScore', true, 'kakutile', '1.0.0', 'sub_edge_0005']
  ];
  const edgeGas = createGasHarness(edgeRows);
  const edgeRes = edgeGas.get();
  assert.equal(edgeRes.ok, true);
  assert.deepEqual(edgeRes.ranking, [
    { rank: 1, name: '0', score: 300, timestamp: '2026-12-01T10:00:00.000Z' },
    { rank: 2, name: 'false', score: 200, timestamp: '2026-12-01T10:01:00.000Z' }
  ]);
});
