# QA 検証ログ — KakuTile（8×8 ブロックパズルゲーム＆ランキング連携）

## 前提

### 確認した入力ファイル（2周目再検証含む全対象）
1. `/Volumes/RHSSD/02_開発/block-game/.agents/agents/qa.md`（QA ロール責務・判定ルール・出力形式）
2. `/Volumes/RHSSD/02_開発/block-game/docs/requirements.md`（要件定義書・完了条件 1〜10）
3. `/Volumes/RHSSD/02_開発/block-game/docs/design.md`（設計書・テスト計画 `UT-GL-01..07`, `IT-GAS-01..04`, `E2E-01..06`）
4. `/Volumes/RHSSD/02_開発/block-game/docs/review.md`（コードレビュー 1 周目結果・必須指摘 3 件および任意指摘 5 件）
5. 実装・テスト・ドキュメント一式（2周目で変更確認した `gas/Code.gs`, `app.js`, `style.css`, `tests/gas-code.test.js` を含む）：
   - `/Volumes/RHSSD/02_開発/block-game/index.html`
   - `/Volumes/RHSSD/02_開発/block-game/style.css`
   - `/Volumes/RHSSD/02_開発/block-game/config.js`
   - `/Volumes/RHSSD/02_開発/block-game/game-logic.js`
   - `/Volumes/RHSSD/02_開発/block-game/app.js`
   - `/Volumes/RHSSD/02_開発/block-game/gas/Code.gs`
   - `/Volumes/RHSSD/02_開発/block-game/tests/game-logic.test.js`
   - `/Volumes/RHSSD/02_開発/block-game/tests/gas-code.test.js`
   - `/Volumes/RHSSD/02_開発/block-game/README.md`
6. 更新済み視覚証跡スクリーンショット（2周目）：
   - `/Volumes/RHSSD/02_開発/block-game/docs/screenshots/mobile-390.png`
   - `/Volumes/RHSSD/02_開発/block-game/docs/screenshots/desktop-1280.png`
   - `/Volumes/RHSSD/02_開発/block-game/docs/screenshots/gameover-ranking.png`

### 検証環境・前提条件
- 作業ディレクトリ：`/Volumes/RHSSD/02_開発/block-game`
- 自動テスト実行環境：`node --test tests/*.test.js`、JS 構文検証 `node --check`、`vm.Script` による `gas/Code.gs` パース、`grep` スキャン。
- ブラウザ動作確認：レビュー 1 周目必須指摘 3 件修正後に再実施されたライブブラウザ検証結果と、更新済みスクリーンショット 3 枚および実コードの突合による検証。
- 重大度判定ルール：`docs/requirements.md` および `.agents/agents/qa.md` に基づき、Critical / High / Medium はブロック（差し戻し）、Low は記録のみで非ブロックとする。
- スコープ外（ES-01 承認待ち）：GitHub リポジトリ作成、`git push`、GitHub Pages 公開、Google Sheets 実作成、Apps Script 実デプロイおよび実本番 URL 疎通。

---

## 決めたこと
1. **2周目再検証の重点対象**：コードレビュー 1 周目の必須指摘 3 件（`gas/Code.gs` の `doGet` falsy 名前・空スコア検証、`app.js` の非同期 `fetch` 世代/ID レース対策、`app.js` / `style.css` の WAI-ARIA `grid > row > gridcell` 構造・`.tray-slot` 変更・モーダル `inert`＋フォーカス復帰）および任意-3（`100dvh`）に対する修正箇所と、既存機能へのリグレッション有無を全件再検証する。
2. **全完了条件・テスト計画の再判定**：コード修正が入ったため、`docs/requirements.md` の完了条件 1〜10 および `docs/design.md` のテスト計画全 17 項目を再実測・再判定する。
3. **総合判定（2周目）**：必須指摘 3 件の修正完了・回帰テスト追加合格・リグレッション 0 件・新たな不具合 0 件を確認したため **合格** と判定する。

---

## 決めていないこと（未決事項）
- **ローカル完了前判定をブロックする未決事項・要件ギャップはありません（0件）。**
- 以下は未実施スコープとして記録する：
  1. 実 Google Sheets / Apps Script へのデプロイおよび本番 `API_URL` 疎通テスト（`docs/requirements.md` に基づく ES-01 人承認待ち事項）。
  2. `375×667` 専用スクリーンショット、プレビュー／戻りアニメーション中・ライン消去前後の個別スクリーンショット、OS の `prefers-reduced-motion: reduce` 有効化時の実ブラウザ挙動キャプチャ（CSS/JS 実装および `390×844` / `1280×800` 実表示・自動テストで補完済み）。

---

## サマリー
- **QA 周回数**: 2 周目
- **実施件数**: 完了条件 10 件 ＋ 設計書テスト計画 17 件（単体/結合 11 件＋E2E 6 件）＋ レビュー必須指摘修正検証 3 件
- **合格**: 完了条件 10 / 10、テスト計画 17 / 17、修正検証 3 / 3
- **不合格**: 0
- **ブロック**: 0（Critical: 0 / High: 0 / Medium: 0 / Low: 0）
- **総合判定**: **合格**

---

## レビュー 1 周目・必須指摘 3 件の再検証結果（2周目追加項目）

| 指摘ID | 修正内容と該当箇所 | 再検証結果 | 証跡・観察事実 |
|---|---|---|---|
| 必須-1 | `doGet` での名前 `"0"`/`"false"` 欠落および空スコア行の `0` 点誤混入修正（`gas/Code.gs:45-56`, `tests/gas-code.test.js:306-320`） | **合格** | `gas/Code.gs:45` で `null`/`undefined` のみ空文字扱いとし、`0`/`false` を `'0'`/`'false'` として保持。`gas/Code.gs:46-56` で `typeof rawScore !== 'number'` 時に `null`/`undefined`/`boolean`/空白のみ文字列を拒否（`score = NaN`）。`tests/gas-code.test.js:306-320` の `edgeRows`（`0`, `false`, `''`, `null`, `true`）追加分を含め `IT-GAS-04` がパス（`node --test` `EXIT_CODE=0`）。 |
| 必須-2 | スコア送信・ランキング取得 `fetch` とリスタート間の非同期レースコンディション対策（`app.js:43-44, 600-638, 727-777`） | **合格** | `gameSessionGeneration` と `rankingRequestSeq` を導入し、`restartGame()`（`app.js:776-777`）で双方をインクリメント。`fetchAndRenderRanking()`（`app.js:620-622, 630-632`）および `handleScoreSubmit()`（`app.js:744-746, 766-768`）の全非同期 `.then`/`.catch` 先頭で世代・シーケンス・`submissionId` 一致を検証し、不一致時は処理破棄することをコードで確認。 |
| 必須-3 | WAI-ARIA グリッド階層修正・操作不能 `role="button"` 削除・モーダル `inert`＆フォーカス復帰（`app.js:18, 141-162, 261-263, 640-665`, `style.css:209-211`） | **合格** | ① `app.js:145-159` で `#board-grid[role="grid"]` 内に 8 個の `.board-row[role="row"]` を生成し計 64 個の `.board-cell[role="gridcell"]` を配置、`style.css:209-211` の `.board-row { display: contents; }` により `mobile-390.png` / `desktop-1280.png` とも 8×8 正方形グリッドが崩れなく維持されていることを視覚確認。② `app.js:262` で `.tray-slot` を `role="group"` とし `tabindex="0"` を削除。③ `app.js:646-665` でモーダル開時に `.game-shell` へ `inert = true` および `aria-hidden="true"` を付与し `#player-name` へフォーカス、閉鎖時（`wasOpen` 時）に解除して `#restart-btn` へフォーカス復帰。ライブ検証で Tab のモーダル内閉じ込めおよび復帰動作を確認済み。 |
| （参考）任意-3 | モバイル動的ビューポート高さ `100dvh` 対応（`style.css:416-417`） | **合格** | `style.css:417` に `max-height: calc(100dvh - 32px);` が追記され、`gameover-ranking.png` 上でモーダルが画面内に適切に収まっていることを確認。 |

---

## 完了条件の検証結果（`docs/requirements.md` 1〜10・2周目最新）

| # | 完了条件 | 合否 | 証跡・観察事実 |
|---|---|---|---|
| 1 | ファイル構成・技術制約・禁止事項の遵守 | **合格** | 全必須ファイル完備、ビルド設定・外部フレームワーク・外部 CDN 参照なし。`grep -rnE "https?://"` は `README.md` 内の説明用 URL のみ（`35, 75, 87, 104, 119` 行目）。秘密情報スキャンは `app.js:90-94` のローカル変数名 `token` のみでハードコードなし。 |
| 2 | 盤面ロジックの分離と自動テスト全件合格 | **合格** | `game-logic.js` は DOM 非依存。修正後の `node --test tests/*.test.js` 再実行結果：**11 tests / 11 pass / 0 fail / EXIT_CODE=0**（`IT-GAS-04` 追加エッジケース含む）。 |
| 3 | 基本ゲーム画面とゲームルール（UI）の動作 | **合格** | ライブブラウザ再検証でコンソールエラー 0 件（`390×844`, `1280×800`）。`mobile-390.png` / `desktop-1280.png` にて 8×8 盤面、3 ピース、スコア、ベスト、コンボ、リスタートボタンの正常表示を確認。タイマー・回転・配置済み移動なし、3 ピース使い切り補充は `applyMove` および `UT-GL-04` 合格。 |
| 4 | Pointer Events ドラッグ操作・オフセット・プレビュー・戻りアニメーション・スクロール抑止 | **合格** | ライブブラウザ再検証にて 5 マスピースのドラッグ配置（スコア `0→5`、トレイ左スロット空表示）およびコンソールエラー 0 件を確認（`mobile-390.png`）。上方オフセット（`app.js:353-356`）、プレビュー色分け（`app.js:302-351`）、戻りアニメーション（`app.js:391-424`, `style.css:393-395`）、`touch-action: none`（`style.css:182, 204, 320, 334, 356`）を維持。 |
| 5 | 消去・スコア・コンボ・自己ベスト永続化・リスタート動作 | **合格** | `UT-GL-03` / `UT-GL-04` 全件合格、`localStorage` によるベストスコア保持（`mobile-390.png`・`desktop-1280.png`・`gameover-ranking.png` でベスト `303` 保持を確認）、リスタートによる盤面・スコア（`0`）・コンボ・トレイ初期化（`desktop-1280.png`）を確認。 |
| 6 | ゲームオーバー到達・ランキング表示（モック動作）・1ゲーム1回送信制限 | **合格** | ライブ検証および `gameover-ranking.png`（スコア `42`）でモーダル表示、`<img src=x>` 送信後の送信ボタン無効化（`disabled`）・「スコアをローカルランキングへ反映しました。」・モック 10 件表示を確認。「もう一度遊ぶ」押下で `#gameover-modal` 閉鎖・`.game-shell` の `inert`/`aria-hidden` 解除・`#restart-btn` へフォーカス復帰（`app.js:655-665, 775-795`）。非同期レース対策も `app.js:727-772` で検証済み。 |
| 7 | XSS 対策とクライアント入力・出力の安全性 | **合格** | 再スキャンで `innerHTML` / `outerHTML` / `insertAdjacentHTML` / `document.write` / `eval(` / `new Function` は **0 件**。`app.js:564-598` は `document.createElement` + `textContent` のみ。ライブ再検証で `<img src=x>` 送信後に `#ranking-list img` 0 件を確認。 |
| 8 | レスポンシブレイアウト（スマホ縦画面最優先・PC崩れなし） | **合格** | `390×844`（`mobile-390.png`, `gameover-ranking.png`）および `1280×800`（`desktop-1280.png`）で `.board-row[role="row"]` 導入後も 8×8 正方形グリッドが崩れず、横スクロール・重なり・見切れなく中央配置されることを確認。 |
| 9 | Google Apps Script (`gas/Code.gs`) の仕様整合・静的検証 | **合格** | 修正後の `gas/Code.gs` に対し `vm.Script` 構文エラー 0 件（`ALL_SYNTAX_OK`）、`tests/gas-code.test.js`（`IT-GAS-01`〜`IT-GAS-04`）全 4 件合格。`doGet` 境界パース修正（`gas/Code.gs:45-56`）を含め、`app.js` との契約が完全整合。 |
| 10 | 運用手順書 (`README.md`) の記載完全性 | **合格** | 必須 6 項目（Sheets 6 列、GAS 設定・デプロイ、再デプロイ管理注意、`config.js` 設定、GitHub Pages 有効化、ローカル/公開後確認手順）＋ Lucide ISC 表記が `README.md:17-120` に揃っていることを維持確認。 |

---

## 設計書テスト計画の検証結果（`docs/design.md` 全 17 項目・2周目再実測）

### 1. 単体・結合テスト（`node --test tests/*.test.js` 2周目実行結果）

| テストケースID | 検証対象 | 実測結果 | 合否 |
|---|---|---|---|
| `UT-GL-01` | `createEmptyBoard()` | 8×8 全ゼロ配列パス（`0.45ms`） | **合格** |
| `UT-GL-02` | `PIECE_CATALOG` 全 37 種・配置判定 | 全 37 種・境界・非破壊性パス（`0.48ms`） | **合格** |
| `UT-GL-03` | `findCompletedLines`・`clearLines` | 横/縦/複数/十字交差消去パス（`1.36ms`） | **合格** |
| `UT-GL-04` | `calculateMoveScore`・`applyMove` | 配置/消去/コンボ/リセット/補充パス（`0.40ms`） | **合格** |
| `UT-GL-05` | `generateTray` 補充ルール | 100回配置可能保証＋全満杯ゲームオーバーパス（`11.86ms`） | **合格** |
| `UT-GL-06` | `isGameOver` | 残置可否判定パス（`0.13ms`） | **合格** |
| `UT-GL-07` | `validateSubmissionInput` | 名前/スコア境界検証パス（`0.22ms`） | **合格** |
| `IT-GAS-01` | `doPost` 正常登録 | `LockService` + 6 列追記パス（`8.13ms`） | **合格** |
| `IT-GAS-02` | `doPost` 重複排除 | `submissionId` 重複スキップパス（`0.65ms`） | **合格** |
| `IT-GAS-03` | `doPost` 連投抑止・異常値拒否 | `RATE_LIMITED` / 境界拒否 / `LOCK_TIMEOUT` パス（`2.72ms`） | **合格** |
| `IT-GAS-04` | `doGet` ランキング取得 | 降順上位 10 件＋`edgeRows`（`rawName=0`, `false`, 空/null/boolean スコア）パス（`21.38ms`） | **合格** |

### 2. E2E / ブラウザ・視覚テスト計画（2周目再検証）

| テストID | 要件対応 | 合否 | 観察事実・証跡 |
|---|---|---|---|
| `E2E-01` | 完了条件 1, 3 | **合格** | コンソールエラー 0 件、`.board-row`×8 / `.board-cell`×64 導入後の 8×8 盤面・3ピース・スコア・ベスト・コンボ・リスタート正常表示（`mobile-390.png`, `desktop-1280.png`）。 |
| `E2E-02` | 完了条件 4 | **合格** | `390×844` で 5 マスピースのドラッグ配置（スコア `0→5`、トレイ空スロット化）を確認（`mobile-390.png`）。 |
| `E2E-03` | 完了条件 5 | **合格** | スコア加算・ベスト `303` 保持・リスタート後初期化（`desktop-1280.png`）を確認。 |
| `E2E-04` | 完了条件 6, 7 | **合格** | ゲームオーバー（42点、`gameover-ranking.png`）で `.game-shell[inert][aria-hidden="true"]`、`#player-name` 初期フォーカス、Tab 閉じ込め、`<img src=x>` 送信後のボタン無効化・`#ranking-list img` 0 件、「もう一度遊ぶ」後のモーダル閉鎖・`inert` 解除・`#restart-btn` フォーカス復帰を確認。 |
| `E2E-05` | 完了条件 8 | **合格** | `390×844`・`1280×800` ともレイアウト崩れ・横スクロールなし。`style.css:416-417` に `100dvh` 対応追加確認。 |
| `E2E-06` | 完了条件 9, 10 | **合格** | `gas/Code.gs` 構文エラー 0 件・`doGet` 修正反映・`README.md` 6 項目整合。 |

---

## 視覚・アクセシビリティ検証結果（2周目更新スクリーンショット観察）

1. **`docs/screenshots/mobile-390.png`（2周目・モバイル縦画面 `390×844`）**
   - 視覚的な証拠から、上部に「KakuTile」タイトルと「↺ リスタート」ボタン、その下に「スコア 5」「🏆 ベスト 303」「コンボ ×0」の 3 カードが整列して表示されていることが観察される。
   - 視覚的な証拠から、中央の白フレーム内に `.board-row`（`display: contents`）適用後も均等な 8×8 正方形グリッドが崩れなく描画され、中央に琥珀色の 5 マス大 L 字ピースが配置されていることが観察される。下部トレイは左スロットが空表示、中央に深緑 1×3 縦、右に緑 2×2 が配置され、最下部に補助テキストが横はみ出し・重なりなく収まっていることが観察される。

2. **`docs/screenshots/desktop-1280.png`（2周目・PC デスクトップ画面 `1280×800`）**
   - 視覚的な証拠から、横長画面中央の 1 カラムにヘッダー、ステータス（「スコア 0」「ベスト 303」「コンボ ×0」）、空の 8×8 正方形盤面、3 スロットトレイ（赤 S 字・琥珀 J 字・琥珀大 L 字）、補助テキストが左右均等余白で配置されていることが観察される。盤面の行・列ピッチは均等で、`.board-row` 導入に伴う歪みやズレは観察されない。

3. **`docs/screenshots/gameover-ranking.png`（2周目・ゲームオーバー＆ランキングモーダル）**
   - 視覚的な証拠から、暗色半透明バックドロップ上に白いゲームオーバーモーダルが表示され、背後に「スコア 42」「ベスト 303」「コンボ ×0」が透けて見えていることが観察される。
   - 視覚的な証拠から、モーダル内に「ゲームオーバー」「最終スコア 42」（青色）、`<img src=x>` が入力された名前欄、無効化状態（薄青色）の「スコアを送信」ボタン、緑色メッセージ「スコアをローカルランキングへ反映しました。」、「🏆 ランキング上位10件 ローカルモック」（1〜5 位＋6 位一部・右端スクロールバー）、全幅青色「もう一度遊ぶ」ボタンが見切れなく表示されていることが観察される。

4. **アクセシビリティ・フォーカス制御観察（2周目）**
   - `app.js:145-158`（`grid > row > gridcell`）、`app.js:262`（`.tray-slot` の `role="group"` 化・`tabindex="0"` 削除）、`app.js:646-665`（`.game-shell` への `inert` / `aria-hidden="true"` 付与と解除、`#restart-btn` へのフォーカス復帰）により、レビュー 1 周目で指摘された WAI-ARIA 階層およびモーダルフォーカス逸脱問題が解消されたことを確認。

---

## リグレッション・セキュリティ確認結果（2周目）
- **既存機能リグレッション**: **合格**（`gas/Code.gs`, `app.js`, `style.css`, `tests/gas-code.test.js` の修正後も `node --test` 全 11 件合格、盤面描画・ドラッグ配置・スコア/ベスト更新・ゲームオーバー・リスタートのすべてでリグレッションなし）
- **機微情報露出なし**: **合格**（シークレット・API キー埋め込み 0 件、`doGet` に `submissionId` / `clientId` 非含有）
- **入力検証**: **合格**（`gas/Code.gs` `doGet` の `rawName`/`rawScore` 境界値修正を含め、フロント・サーバー双方が完全整合）
- **XSS 対策**: **合格**（`innerHTML` 等 0 件、`textContent` のみ使用、`#ranking-list img` 0 件）
- **認証・認可境界**: **合格**（`LockService` / `submissionId` 重複排除 / `CacheService` 連投抑止・非同期レース保護すべて正常）

---

## 不具合チケット一覧
- **不具合チケットなし（Critical: 0 件 / High: 0 件 / Medium: 0 件 / Low: 0 件）**
