var SCORE_MAX = 999999;
var MAX_NAME_LENGTH = 20;
var TOP_LIMIT = 10;
var RATE_LIMIT_SECONDS = 10;
var LOCK_TIMEOUT_MS = 5000;
var SHEET_NAME = 'Ranking';
var SHEET_HEADERS = ['timestamp', 'name', 'score', 'game', 'version', 'submissionId'];

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrInitSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    var sheets = ss.getSheets();
    sheet = sheets && sheets.length > 0 ? sheets[0] : ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SHEET_HEADERS);
  }
  return sheet;
}

function doGet(e) {
  try {
    var sheet = getOrInitSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse_({ ok: true, ranking: [] });
    }

    var values = sheet.getRange(2, 1, lastRow - 1, SHEET_HEADERS.length).getValues();
    var records = [];

    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      var rawTimestamp = row[0];
      var rawName = row[1];
      var rawScore = row[2];

      var name = rawName === null || rawName === undefined ? '' : String(rawName).trim();
      var score = NaN;
      if (typeof rawScore === 'number') {
        score = rawScore;
      } else if (
        rawScore !== null &&
        rawScore !== undefined &&
        typeof rawScore !== 'boolean' &&
        String(rawScore).trim() !== ''
      ) {
        score = Number(rawScore);
      }

      if (
        name.length > 0 &&
        name.length <= MAX_NAME_LENGTH &&
        Number.isInteger(score) &&
        score >= 0 &&
        score <= SCORE_MAX
      ) {
        var timestamp = rawTimestamp instanceof Date
          ? rawTimestamp.toISOString()
          : String(rawTimestamp || '');
        records.push({
          name: name,
          score: score,
          timestamp: timestamp
        });
      }
    }

    records.sort(function (a, b) {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return a.timestamp.localeCompare(b.timestamp);
    });

    var ranking = records.slice(0, TOP_LIMIT).map(function (entry, index) {
      return {
        rank: index + 1,
        name: entry.name,
        score: entry.score,
        timestamp: entry.timestamp
      };
    });

    return jsonResponse_({ ok: true, ranking: ranking });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'INTERNAL_ERROR',
      message: 'ランキングの取得に失敗しました。'
    });
  }
}

function doPost(e) {
  try {
    var payload;
    try {
      var rawBody = e && e.postData && e.postData.contents;
      payload = JSON.parse(rawBody);
    } catch (parseErr) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_JSON',
        message: 'リクエスト形式が不正です。'
      });
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_JSON',
        message: 'リクエスト形式が不正です。'
      });
    }

    if (typeof payload.name !== 'string') {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_NAME',
        message: '名前は1〜20文字（制御文字不可）で入力してください。'
      });
    }

    var normalizedName = payload.name.trim();
    if (
      normalizedName.length < 1 ||
      normalizedName.length > MAX_NAME_LENGTH ||
      /[\u0000-\u001F\u007F]/.test(normalizedName)
    ) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_NAME',
        message: '名前は1〜20文字（制御文字不可）で入力してください。'
      });
    }

    if (
      typeof payload.score !== 'number' ||
      !Number.isInteger(payload.score) ||
      payload.score < 0 ||
      payload.score > SCORE_MAX
    ) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_SCORE',
        message: 'スコアは0以上' + SCORE_MAX + '以下の整数である必要があります。'
      });
    }

    if (
      typeof payload.submissionId !== 'string' ||
      !/^[A-Za-z0-9_-]{8,64}$/.test(payload.submissionId)
    ) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_SUBMISSION_ID',
        message: '送信識別子が不正です。'
      });
    }

    if (
      typeof payload.clientId !== 'string' ||
      !/^[A-Za-z0-9_-]{8,64}$/.test(payload.clientId)
    ) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_CLIENT_ID',
        message: 'クライアント識別子が不正です。'
      });
    }

    var game = payload.game === undefined ? 'kakutile' : payload.game;
    if (typeof game !== 'string' || game.trim().length < 1 || game.trim().length > 32) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_JSON',
        message: 'ゲーム識別子が不正です。'
      });
    }
    game = game.trim();

    var version = payload.version === undefined ? '1.0.0' : payload.version;
    if (typeof version !== 'string' || version.trim().length < 1 || version.trim().length > 16) {
      return jsonResponse_({
        ok: false,
        error: 'INVALID_JSON',
        message: 'バージョン情報が不正です。'
      });
    }
    version = version.trim();

    var cache = CacheService.getScriptCache();
    var rateKey = 'rl_' + payload.clientId;
    if (cache.get(rateKey)) {
      return jsonResponse_({
        ok: false,
        error: 'RATE_LIMITED',
        message: '連続送信はできません。少し時間をおいてお試しください。'
      });
    }

    var lock = LockService.getScriptLock();
    try {
      lock.waitLock(LOCK_TIMEOUT_MS);
    } catch (lockErr) {
      return jsonResponse_({
        ok: false,
        error: 'LOCK_TIMEOUT',
        message: 'サーバーが混み合っています。少し時間をおいてお試しください。'
      });
    }

    try {
      var sheet = getOrInitSheet_();
      var lastRow = sheet.getLastRow();
      if (lastRow >= 2) {
        var existingIds = sheet.getRange(2, 6, lastRow - 1, 1).getValues();
        for (var i = 0; i < existingIds.length; i++) {
          if (String(existingIds[i][0]) === payload.submissionId) {
            return jsonResponse_({
              ok: true,
              duplicate: true,
              message: 'このスコアはすでに登録済みです。'
            });
          }
        }
      }

      var timestamp = new Date().toISOString();
      sheet.appendRow([
        timestamp,
        normalizedName,
        payload.score,
        game,
        version,
        payload.submissionId
      ]);

      cache.put(rateKey, '1', RATE_LIMIT_SECONDS);

      return jsonResponse_({
        ok: true,
        duplicate: false,
        entry: {
          timestamp: timestamp,
          name: normalizedName,
          score: payload.score,
          game: game,
          version: version
        }
      });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: 'INTERNAL_ERROR',
      message: 'サーバー内部エラーが発生しました。'
    });
  }
}
