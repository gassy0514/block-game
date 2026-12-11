(function (root) {
  'use strict';

  var KAKUTILE_CONFIG = {
    API_URL: 'https://script.google.com/macros/s/AKfycbxwbDtmKO285_EAF6WPdjjv2KoUeUCZOdx0-sCESxXwaihrhNL-drKsh-g64Zz2dAO-/exec',
    GAME_ID: 'kakutile',
    APP_VERSION: '1.0.0',
    SCORE_MAX: 999999,
    MOCK_RANKING: [
      { rank: 1, name: 'カクタイル職人', score: 4280, timestamp: '2026-12-01T09:15:00.000Z' },
      { rank: 2, name: '青磁ビルダー', score: 3640, timestamp: '2026-12-02T14:20:00.000Z' },
      { rank: 3, name: 'Haruka', score: 3120, timestamp: '2026-12-03T18:05:00.000Z' },
      { rank: 4, name: '製図盤マスター', score: 2790, timestamp: '2026-12-04T11:42:00.000Z' },
      { rank: 5, name: 'Minato', score: 2410, timestamp: '2026-12-05T20:10:00.000Z' },
      { rank: 6, name: '釉薬パズラー', score: 1980, timestamp: '2026-12-06T08:30:00.000Z' },
      { rank: 7, name: 'Ren_8x8', score: 1650, timestamp: '2026-12-07T16:55:00.000Z' },
      { rank: 8, name: 'スレート工房', score: 1320, timestamp: '2026-12-08T12:00:00.000Z' },
      { rank: 9, name: 'Kaito', score: 940, timestamp: '2026-12-09T21:45:00.000Z' },
      { rank: 10, name: 'はじめての一手', score: 520, timestamp: '2026-12-10T10:00:00.000Z' }
    ]
  };

  root.KAKUTILE_CONFIG = KAKUTILE_CONFIG;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAKUTILE_CONFIG;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
