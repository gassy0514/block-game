# コードレビュー結果 — KakuTile（8×8 ブロックパズルゲーム＆ランキング連携）

## 前提
- **確認した入力ファイル（2周目再レビュー）**:
  - `.agents/agents/reviewer.md`（レビュワーロール責務・判定基準・必須セキュリティチェックリスト）
  - `docs/requirements.md`（要件定義書・正本・完了条件 1〜10）
  - `docs/design.md`（設計書・テスト計画・UI/API/ロジック仕様）
  - `docs/qa-log.md`（QA 検証ログ・2周目）
  - 変更・関連実装ファイル一式: `gas/Code.gs`, `app.js`, `style.css`, `index.html`, `tests/gas-code.test.js`, `config.js`, `game-logic.js`, `tests/game-logic.test.js`, `README.md`
- **確定前提として受け入れる事項**:
  - ユーザー依頼および要件定義書で確定済みの Apps Script 構成（`実行ユーザー：自分` / `アクセス：全員`、`Content-Type: text/plain` JSON POST、`localStorage` の `clientId`＋`CacheService` 連投抑止、Google Sheets 非公開）は既決前提であり変更対象外。
- **実測検証コマンド結果（2周目）**:
  - `node --test tests/*.test.js`: 11 tests / 11 pass / 0 fail（終了コード 0、`IT-GAS-04` の追加エッジケーステスト含む）
  - `node --check config.js && node --check game-logic.js && node --check app.js`: 構文エラー 0 件（終了コード 0）
  - 危険 DOM API（`innerHTML` 等）・外部 CDN 読込・シークレット混入 `grep` スキャン: 0 件

---

## 決めたこと
- **総合判定**: **承認**
- **判定理由**:
  - 1 周目で指摘した必須指摘 3 件（必須-1〜必須-3）および任意-3 がすべて設計・要件に沿って適切に修正され、`node --test` 全 11 件（追加回帰テスト含む）および静的検証・QA 2 周目実機/ブラウザ確認を通過したことを確認した。
  - 新たなセキュリティ不備、リグレッション、設計逸脱、コード衛生問題は確認されなかった（残存する任意指摘 4 件はいずれも非ブロック）。
- **観点別ステータス（2周目）**:
  - **Security**: 指摘なし（必須-1 解消確認済み。シークレット・XSS・境界検証すべて PASS）
  - **Performance**: 指摘なし
  - **Architecture / ロジック整合**: 必須指摘なし（必須-2 解消確認済み）。任意指摘 2 件残存（任意-1, 任意-5）
  - **Testing**: 必須指摘なし（`IT-GAS-04` へ回帰テスト追加確認済み）。任意指摘 1 件残存（任意-4）
  - **Accessibility**: 必須指摘なし（必須-3 および任意-3 解消確認済み）
  - **設計・要件・事実一致**: 必須指摘なし。任意指摘 1 件残存（任意-2）

---

## 決めていないこと（未決事項）
- なし。
- Google Sheets 実作成、Apps Script 実デプロイ、GitHub リポジトリ作成、`git push`、GitHub Pages 公開は `docs/requirements.md` に基づく ES-01（人間承認待ち）の不可逆・外部操作であり、本レビュー完了後の次フェーズ対象とする。

---

## サマリー
- レビュー周回数: 2 周目
- 必須指摘件数: 0 件 / 任意指摘件数: 4 件（残存）
- 概要: 1 周目で指摘した GAS `doGet` の境界パース不備、非同期 `fetch` レースコンディション、および WAI-ARIA/モーダルフォーカス管理の不備はいずれも過不足なく修正され、回帰テストも追加された。全 5 観点およびセキュリティ・設計一致チェックを満たしているため、本実装を承認する。

---

## 1周目・必須指摘の解消確認結果

| 指摘ID | 修正確認箇所 | 検証結果 | 確認内容 |
|---|---|---|---|
| 必須-1 | `gas/Code.gs:45-56`, `tests/gas-code.test.js:306-320` | **解消済み** | `rawName` は `null`/`undefined` のみ空文字扱いとし、`0`/`false` を `'0'`/`'false'` として保持。`rawScore` は `number` 以外の `null`/`undefined`/`boolean`/空白文字列を除外し `NaN` とすることで空欄スコアの `0` 誤混入を防止。`IT-GAS-04` の `edgeRows` で実測パスを確認。 |
| 必須-2 | `app.js:43-44, 600-638, 727-777` | **解消済み** | `gameSessionGeneration` と `rankingRequestSeq` を導入し、`restartGame()` でインクリメント。`fetchAndRenderRanking()` および `handleScoreSubmit()` の `.then`/`.catch` 先頭で世代・シーケンス・`submissionId` 不一致を破棄する制御を確認。 |
| 必須-3 | `app.js:18, 141-162, 261-263, 640-665`, `style.css:209-211` | **解消済み** | ① `#board-grid[role="grid"]` 内に `.board-row[role="row"]`（`display: contents`）を 8 行生成し `grid > row > gridcell` 階層へ修正。② `.tray-slot` から操作不能な `role="button"` と `tabindex="0"` を削除し `role="group"` に変更。③ `openGameOverModal()` / `closeGameOverModal()` で `.game-shell` の `inert` + `aria-hidden="true"` 切替と `#restart-btn` へのフォーカス復帰を確認。 |

---

## 必須指摘（修正必須）
- **必須指摘なし（0 件）**

---

## 任意指摘（改善提案・任意・残存）
※ 1周目任意-3（`style.css:417` `100dvh` 対応）は修正済み。以下 4 件は軽微な改善提案であり、完了をブロックしない。

### 任意-1: 読み取り専用であるべき `doGet` からのシートヘッダー自動書き込み回避
- **場所**: `gas/Code.gs:15-31`
- **観点**: Architecture
- **提案内容**:
  - `getOrInitSheet_()` は `sheet.getLastRow() === 0` のときに `sheet.appendRow(SHEET_HEADERS)` を実行するが、ロックを取らない `doGet` からも呼ばれている。空シートへの初回同時リクエストでヘッダー行が重複追記される可能性があるため、`doGet` では読み取り専用とし、`lastRow === 0` なら書き込まずに `{ ok: true, ranking: [] }` を返してヘッダー初期化は `LockService` 保護下の `doPost` 時にのみ行う構成を推奨する。

### 任意-2: `docs/design.md` の 8pt グリッド定義との軽微な端数差異の整理
- **場所**: `style.css:142, 156, 355, 447, 485, 556, 566`
- **観点**: 設計・事実一致
- **提案内容**:
  - `docs/design.md:189` では「余白・ギャップは 8 の倍数（盤面セル間ギャップ `4px` のみ例外）」としているが、`.form-row input` / `.ranking-item` の `padding: 8px 12px` や `.stat-card` / `.ranking-list` の `gap: 4px` に `12px`・`4px` が使われている。実表示上の破綻はないため任意項目とするが、`8px` / `16px` へ揃えるか設計書の例外注記と一致させると規約整合性がより高まる。

### 任意-4: 自動テストのエッジケース網羅強化
- **場所**: `tests/game-logic.test.js:19-42`, `tests/gas-code.test.js:197-267`
- **観点**: Testing
- **提案内容**:
  - `tests/game-logic.test.js` に、`PIECE_CATALOG` 全 37 種の座標が左上 `(0, 0)` 基準に正規化済みであること（最小 row/col がともに `0`）の表明を追加すると座標定義ミスを防止できる。
  - `tests/gas-code.test.js` に、`INVALID_SUBMISSION_ID`, `INVALID_CLIENT_ID`, 制御文字入り `name`, 不正 `game`/`version` の各拒否テストを追加すると契約網羅がさらに盤石になる。

### 任意-5: `SCORE_MAX` 超過時の画面スコア表示と最終スコア表示の一貫性
- **場所**: `app.js:280, 459, 644`
- **観点**: Architecture / UI 一貫性
- **提案内容**:
  - `renderStats()`（`app.js:280`）では `gameState.score` をそのまま表示している一方、`bestScore`（`app.js:459`）と `finalScoreValueEl`（`app.js:644`）では `Math.min(logic.SCORE_MAX, gameState.score)` で上限丸めを行っている。理論上到達した場合の表示差をなくすため、表示用上限の扱いを統一するとより一貫性がある。

---

## セキュリティ確認結果
- シークレット露出チェック: **PASS**（API キー・トークン・パスワード・Spreadsheet ID のハードコードなし）
- 入力検証: **PASS**（`doPost` 送信境界・`doGet` 読込境界・クライアント `validateSubmissionInput` すべて整合）
- 認証・認可: **PASS**（確定前提の公開エンドポイント＋`LockService`＋`submissionId` 重複排除＋`CacheService`/`clientId` 連投抑止＋非同期レース保護が実装済み）
- 機微情報ログ・XSS/SQLi 対策: **PASS**（`innerHTML` 等 0 件、全て `document.createElement` + `textContent`、`doGet` に `submissionId` / `clientId` 非含有）

---

## 設計・要件・事実一致チェック結果
- [x] `docs/design.md` の全ステップ実装済み
- [x] 設計の意図との一致・無断スコープ追加なし
- [x] プロジェクト側で指定された入力ファイルの事実と一致・公開禁止情報混入なし
