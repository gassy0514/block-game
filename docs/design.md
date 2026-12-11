# 設計書 — KakuTile（8×8 ブロックパズルゲーム＆ランキング連携）

## 前提

### 読込・確認した入力ファイル
1. `/Volumes/RHSSD/02_開発/block-game/docs/requirements.md`（承認済み要件定義書・正本）
2. `/Volumes/RHSSD/02_開発/block-game/.agents/agents/architect.md`（設計者ロールの責務・禁止事項・成果物フォーマット）
3. `/Volumes/RHSSD/02_開発/block-game/.agents/skills/frontend-design/SKILL.md`（UI デザイン指針・2パス設計方式・品質の床）
4. `/Volumes/RHSSD/02_開発/block-game/.agents/skills/frontend-design/LICENSE.txt`（`frontend-design` スキルの Apache-2.0 ライセンス）
5. `/Volumes/RHSSD/02_開発/block-game/.agents/agents/references-gate-criteria.md`（ゲート2・完了前判定の客観判定基準）

### 確定済みの前提条件（`docs/requirements.md` より）
- **技術制約**：ビルド工程（Vite/webpack 等）、外部フレームワーク、外部 CDN（JS/CSS/画像/フォント等）、外部画像・音声アセットを一切使用せず、**vanilla HTML / CSS / JS のみ** で実装する。
- **オリジナル性**：タイトル・ブランド・ビジュアルはオリジナルとし、既存作品（Block Blast 等）の名称や画像はコピーしない。
- **ランキング連携アーキテクチャ**：`GitHub Pages → Google Apps Script Webアプリ → Google Sheets（非公開）` の構成で、フロントからの POST は `Content-Type: text/plain` の JSON 文字列送信、`doPost` は `LockService.getScriptLock()`・`CacheService` + `clientId` 連投抑止・`submissionId` 重複排除、`doGet` は上位10件 JSON 返却を行う（既決前提であり ES-07 の変更対象外）。
- **不可逆操作の分離**：GitHub リポジトリ作成、`git push`、GitHub Pages 公開、Google Sheets 実作成、Apps Script 実デプロイは ES-01（人間承認待ち）とし、ローカル検証では `config.js` の `API_URL` 未設定時のモックランキングで完結させる。

---

## 決めたこと

1. **オリジナルタイトル**：**「KakuTile（カクタイル）」**（コピー素材なしの幾何学エナメルタイル風 8×8 パズル）。
2. **デザイン方針（`frontend-design` 2パス方式）**：
   - AI 定番（クリーム＋テラコッタ、`#0B0B0B`＋蛍光色1点、均等 SaaS カード、ALL CAPS eyebrow）を避け、設計製図盤と釉薬タイルをモチーフにした **Cool Porcelain Slate（クール・ポーセリン・スレート）** 配色を採用する。
   - 核となる 6 色のベース HEX トークン、6 色のタイルカラー、システムフォント階梯（`tabular-nums` 徹底）、8pt グリッド、Lucide インライン SVG アイコン（`24px`、ISC ライセンス明記）を確定する。
3. **ファイル構成とスクリプト読込順**：
   - `index.html`, `style.css`, `config.js`, `game-logic.js`, `app.js`, `gas/Code.gs`, `tests/game-logic.test.js`, `tests/gas-code.test.js`, `README.md`, `docs/screenshots/`。
   - ブラウザの読込順は `config.js` → `game-logic.js` → `app.js` とし、ES Modules を使わず `file://` / 静的 HTTP サーバ双方で動作するグローバル＋CommonJS 互換（UMD-lite）形式で記述する。
4. **ゲームロジック・定数確定**：
   - 全ピースカタログは回転不可の **37 種**（1×1〜1×5 縦横、2×2/2×3/3×2/3×3、3マス小L字4向き、4マスL字4向き、4マス逆L字4向き、5マス大L字4向き、T字4向き、S字2向き、Z字2向き）を座標配列で確定する。
   - スコア上限値 **`SCORE_MAX = 999999`**（0 以上 999,999 以下の整数）をフロントエンド・`gas/Code.gs` 双方で一致させる。
   - 名前の入力規則は **トリム後 1〜20 文字**（制御文字・改行不可、HTML 文字列は `textContent` のみでエスケープ描画）。
5. **Pointer Events ドラッグ状態マシン**：
   - `idle` → `dragging` →（`valid_drop` / `invalid_drop_returning` / `cancelled`）の状態遷移、タッチ時上方向オフセット（`64px` / マウス `36px`）、セル中心スナップ、配置可/不可＋消去予定ラインプレビュー、`touch-action: none` を確定する。
6. **API 契約と 6 列 Google Sheets スキーマ**：
   - `timestamp`, `name`, `score`, `game`, `version`, `submissionId` の 6 列構成と `doPost` / `doGet` の JSON 契約を確定する。

---

## 決めていないこと（未決事項）

- **ローカル実装・自動テスト・QA 視覚検証をブロックする未決事項はありません（0件）。**
- 以下はローカル完了前判定の通過後、ES-01（人間承認）を得て実環境へ公開する段階でユーザー環境から発行・投入される外部固有値であり、ローカル開発の未決事項には該当しません：
  1. ユーザーが新規作成する Google Sheets の Spreadsheet ID
  2. ユーザーが Google Apps Script をデプロイした後に発行される本番 `API_URL`
  3. ユーザーが作成・公開する GitHub リポジトリ名および GitHub Pages 公開 URL

---

## 概要

本設計では、UI と無関係な純粋ロジック（盤面・37種ピース・スコア/コンボ・補充・ゲームオーバー判定・入力検証）を `game-logic.js` に分離し、Node.js 組み込み `node --test` で単体・結合テストを網羅できる構成とする。フロントエンドは Pointer Events による滑らかな片手縦画面ドラッグ操作と `localStorage` 永続化・モック切替可能なランキング UI を備え、バックエンドは `gas/Code.gs` で排他制御・重複排除・連投抑止を実現する。

---

## 画面構成・デザイントークン（`frontend-design` 2パス設計計画）

### 0. 題材・読者・画面の主な役割
- **対象（題材）**：幾何学エナメルタイルを 8×8 の製図盤へはめ込んで列を揃えるオリジナルブロックパズルゲーム「**KakuTile（カクタイル）**」。
- **読者（プレイヤー）**：スマートフォンの縦画面でスキマ時間に片手操作で遊びたいプレイヤー、および PC ブラウザで短時間プレイ＆スコア記録を競うプレイヤー。
- **画面の主な役割**：
  1. トレイから盤面へのドラッグ操作と、配置可否・消去ライン予報の即時視覚フィードバック。
  2. 現在スコア・コンボ数・自己ベストの迷いのない視認と、1タップでのリスタート。
  3. ゲームオーバー時の 1 ゲーム 1 回スコア送信と、上位 10 件ランキングの確認。

### 1. パス1：設計計画（Color / Type / Layout / Principles）

#### Color（カラー設計：核となる 6 色のベース HEX トークン＋ブロック色）
AI 定番配色（クリーム `#F4F1EA`＋テラコッタ `#D97757`、黒 `#0B0B0B`＋蛍光1点）を排除し、視認性の高い明色系「Cool Porcelain Slate」を採用する。

**核となるベースパレット（6色）**

| トークン名 | HEX 値 | 役割 |
|---|---|---|
| `--color-canvas` | `#EEF2F6` | 画面全体の背景（クール・ポーセリン地） |
| `--color-surface` | `#FFFFFF` | 盤面フレーム、スコアカード、ゲームオーバーモーダル背景 |
| `--color-well` | `#DCE3EC` | 8×8 盤面の空セル背景、3ピーストレイの凹み背景 |
| `--color-ink` | `#162133` | ゲームタイトル、スコア数値、本文、ランキング名 |
| `--color-muted` | `#526277` | 補助ラベル、順位番号、入力欄・セカンダリボタンの境界線・アイコン色 |
| `--color-accent` | `#1D4ED8` | 主 CTA ボタン（スコア送信・もう一度遊ぶ）、フォーカスリング、コンボ強調 |

**セマンティック・プレビュー色（状態表現）**

| トークン名 | HEX / 値 | 役割 |
|---|---|---|
| `--color-valid` | `#15803D` | 配置可能プレビューの枠・塗りベース（透過は `rgba(21, 128, 61, 0.28)`＋実線枠 `#15803D`） |
| `--color-invalid` | `#B91C1C` | 配置不可プレビューの枠・塗りベース（透過は `rgba(185, 28, 28, 0.24)`＋実線枠 `#B91C1C`）、エラー文言 |
| `--color-clear-preview` | `#B45309` | 配置時に消去予定となる行・列セルの強調枠・塗り（`rgba(180, 83, 9, 0.24)`＋実線枠 `#B45309`） |

**ブロックピース用カラー（色ID `1..6`）**

| 色ID | トークン名 | HEX 値 | 主な割り当て系統 |
|---|---|---|---|
| `1` | `--tile-cobalt` | `#2563EB` | 直線系（1×2, 1×4 等） |
| `2` | `--tile-teal` | `#0F766E` | 3マスL字コーナー・1×3 系 |
| `3` | `--tile-ochre` | `#B45309` | 4マス L/J 字系 |
| `4` | `--tile-vermilion` | `#DC2626` | S字・Z字系 |
| `5` | `--tile-plum` | `#7C3AED` | T字・1×5 系 |
| `6` | `--tile-jade` | `#15803D` | 矩形系（2×2, 2×3, 3×2, 3×3）および 1×1 |

※ 各ブロックセルは単色ベタ＋内側上辺 `rgba(255,255,255,0.28)` の 1px ハイライトと下辺 `rgba(15,23,42,0.22)` の 2px エッジを持ち、立体的なエナメルタイルの質感を表現する（装飾的なぼかし光彩・過度なグラデーションは使わない）。

**WCAG 2.1 コントラスト比見込み表（相対輝度式に基づく算出値）**

相対輝度算出：
`#FFFFFF` ($L=1.0000$), `#EEF2F6` ($L=0.8834$), `#DCE3EC` ($L=0.7621$), `#162133` ($L=0.0150$), `#526277` ($L=0.1186$), `#1D4ED8` ($L=0.1067$), `#15803D` ($L=0.1593$), `#B91C1C` ($L=0.1123$), `#B45309` ($L=0.1591$), `#2563EB` ($L=0.1532$), `#0F766E` ($L=0.1421$), `#DC2626` ($L=0.1674$), `#7C3AED` ($L=0.1343$)。

| 組み合わせ（前景色 / 背景色） | 用途 | 算出コントラスト比 | WCAG 2.1 基準 | 判定 |
|---|---|---|---|---|
| `#162133` / `#FFFFFF` | カード・モーダル内の見出し・本文・スコア・ランキング名 | **16.16 : 1** | 通常文字 $\ge 4.5:1$ | 合格 |
| `#162133` / `#EEF2F6` | キャンバス直上の見出し・本文 | **14.37 : 1** | 通常文字 $\ge 4.5:1$ | 合格 |
| `#162133` / `#DCE3EC` | 凹み要素上のテキスト | **12.50 : 1** | 通常文字 $\ge 4.5:1$ | 合格 |
| `#526277` / `#FFFFFF` | 補助ラベル・順位・入力枠線・セカンダリ枠線 | **6.23 : 1** | 文字 $\ge 4.5:1$ / UI $\ge 3.0:1$ | 合格 |
| `#526277` / `#EEF2F6` | キャンバス直上の補助文言・アイコン | **5.54 : 1** | 文字 $\ge 4.5:1$ / UI $\ge 3.0:1$ | 合格 |
| `#526277` / `#DCE3EC` | 空セル区切り線・トレイ枠線 | **4.82 : 1** | 文字 $\ge 4.5:1$ / UI $\ge 3.0:1$ | 合格 |
| `#FFFFFF` / `#1D4ED8` | 主ボタン文字（スコア送信・もう一度遊ぶ） | **6.70 : 1** | 通常文字 $\ge 4.5:1$ | 合格 |
| `#1D4ED8` / `#FFFFFF` | フォーカスリング・強調コンボ数値・リンク文字 | **6.70 : 1** | 文字 $\ge 4.5:1$ / UI $\ge 3.0:1$ | 合格 |
| `#1D4ED8` / `#EEF2F6` | キャンバス上のフォーカスリング・アクセント表示 | **5.96 : 1** | UI 境界 $\ge 3.0:1$ | 合格 |
| `#B91C1C` / `#FFFFFF` | 名前入力バリデーションエラー・送信失敗文言 | **6.47 : 1** | 通常文字 $\ge 4.5:1$ | 合格 |
| `#B91C1C` / `#DCE3EC` | 盤面上の配置不可プレビュー境界線 | **5.00 : 1** | UI 境界 $\ge 3.0:1$ | 合格 |
| `#15803D` / `#FFFFFF` | 送信完了メッセージ文字 | **5.02 : 1** | 通常文字 $\ge 4.5:1$ | 合格 |
| `#15803D` / `#DCE3EC` | 盤面上の配置可プレビュー境界線 | **3.88 : 1** | UI 境界 $\ge 3.0:1$ | 合格 |
| `#B45309` / `#DCE3EC` | 消去予定ライン強調枠 | **3.88 : 1** | UI 境界 $\ge 3.0:1$ | 合格 |
| `#2563EB`〜`#7C3AED` / `#DCE3EC` | 配置済みタイル（ID `1..6`）対 盤面空セル | **3.74 : 1 〜 4.41 : 1** | グラフィック $\ge 3.0:1$ | 合格 |

#### Type（タイポグラフィ設計）
外部 CDN フォントを使用せず、OS 組み込みのモダン・サンセリフ系システムフォントを採用する。
- **フォントスタック**：`system-ui, -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif`
- **サイズ階梯（Type Scale）**：
  - ゲームタイトル（`.app-title`）：`1.25rem` (20px) / `font-weight: 800` / `letter-spacing: -0.02em` / `line-height: 1.2`
  - 主要数値（`.stat-value`：現在スコア・自己ベスト・コンボ）：`1.375rem` (22px) / `font-weight: 800` / `font-variant-numeric: tabular-nums` / `line-height: 1.1`
  - モーダル見出し（`.modal-title`）：`1.375rem` (22px) / `font-weight: 800` / `line-height: 1.25`
  - 本文・ボタンラベル・入力文字：`1rem` (16px) / `font-weight: 500`（ボタンは `700`） / `line-height: 1.5`（※iOS Safari 自動ズーム防止のため `<input>` は `16px` 以上固定）
  - 補助ラベル（`.stat-label`、ランキング日時・注記）：`0.75rem` (12px) / `font-weight: 600` / `line-height: 1.4`
- **禁止事項の遵守**：
  - ラベルの ALL CAPS（全大文字）化と不自然な字間拡大を行わない（「SCORE」ではなく「スコア」等、日本語 UI 語彙で統一）。
  - 見出し中の 1 語だけを斜体・別色強調しない。
  - 本文・ヘルプテキストの 1 行長は 80 文字未満に収める。

#### Layout（レイアウト設計）
- **1文コンセプト**：片手持ちの親指域（下部トレイ）から視線の主役（中央 8×8 盤面）へ、1画面内で完結してリズムよくピースを送り込む縦軸ワークベンチレイアウト。
- **モバイル縦画面（`390×844` / `375×667`）ASCII ワイヤーフレーム**：
```text
+--------------------------------------+  390px
|  [KakuTile]              [↺ リスタート] |  ← ヘッダー (左:タイトル, 右:操作)
+--------------------------------------+
|  +----------+ +----------+ +------+  |
|  | スコア    | | ベスト    | | コンボ|  |  ← ステータス行 (左揃え数値+ラベル)
|  |    1,240 | |    3,850 | |   ×2 |  |
|  +----------+ +----------+ +------+  |
|                                      |
|  +--------------------------------+  |
|  | [ ][ ][ ][ ][ ][ ][ ][ ]       |  |
|  | [ ][█][█][ ][ ][ ][ ][ ]       |  |
|  | ...         8 × 8 盤面     ... |  |  ← 主役：正方形 8×8 盤面
|  | [ ][ ][ ][ ][ ][ ][ ][ ]       |  |     (max-width: min(92vw, 420px))
|  +--------------------------------+  |
|                                      |
|  +--------------------------------+  |
|  |  [ピース1]   [ピース2]   [ピース3] |  |  ← 下部トレイ (3等分スロット)
|  +--------------------------------+  |
|  ※ ドラッグ中に盤面外・不可位置で離すと戻ります |  ← 補助テキスト (任意・簡潔1行)
+--------------------------------------+
```
- **PC デスクトップ（`1280×800`）ASCII ワイヤーフレーム**：
```text
+------------------------------------------------------------------------+  1280px
|                         (キャンバス背景 #EEF2F6)                         |
|                    +-------------------------------+                   |
|                    | KakuTile          [↺ リスタート] |                   |
|                    +-------------------------------+                   |
|                    | [スコア]   [ベスト]    [コンボ]  |                   |
|                    +-------------------------------+                   |
|                    |                               |                   |
|                    |        8 × 8 盤面 (420px)      |                   |
|                    |                               |                   |
|                    +-------------------------------+                   |
|                    |  [ピース1]  [ピース2]  [ピース3] |                   |
|                    +-------------------------------+                   |
|                         (最大幅 460px 中央カラム)                        |
+------------------------------------------------------------------------+
```
※ ゲームオーバー時は画面中央にモーダル（`.gameover-backdrop` + `.gameover-dialog`、`role="dialog"`, `aria-modal="true"`）を重ね、最終スコア・名前入力フォーム（送信ボタン）・上位10件ランキングリスト・「もう一度遊ぶ」ボタンを縦方向に 1 カラムで収める。
- **揃え方針**：
  - ページ全体コンテナ（`.game-shell`）は中央配置（`max-width: 460px; margin-inline: auto;`）。
  - ヘッダーは左端タイトル・右端リスタートボタンの両端揃え。
  - ステータスカードのラベルは左揃え、数値は `tabular-nums` 右揃えまたは左揃えで統一（ラベル・値ともに左揃えで視線移動を直線化）。
  - 盤面・トレイ内部のグリッドは均等配置。
- **8pt グリッド**：余白・ギャップは `8px / 16px / 24px / 32px / 48px` の 8 の倍数のみを用いる（盤面セル間ギャップのみタイルの密着感を保つ `4px` を許容するが、コンテナ余白はすべて 8pt 基準：`padding: 16px`, `gap: 16px` / `8px`）。
- **角丸と影の階層**：
  - 盤面外枠・モーダル（Level 2）：`border-radius: 16px`、`box-shadow: 0 10px 25px -5px rgba(22, 33, 51, 0.12)`
  - ステータスカード・トレイ枠（Level 1）：`border-radius: 12px`、`box-shadow: 0 2px 6px rgba(22, 33, 51, 0.06)`
  - ボタン・入力欄：`border-radius: 8px`、影なし（枠線または単色面）
  - 盤面セル・ピースブロック：`border-radius: 4px`
- **Lucide アイコン規律**：
  - 外部 CDN は使わず、インライン `<svg>`（`width="20"`〜`"24"`, `height="20"`〜`"24"`, `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `aria-hidden="true"`）を直接埋め込む。
  - 使用アイコンは意味のある 2 箇所に限定する：
    1. リスタートボタン：`rotate-ccw`
    2. 自己ベスト／ランキング見出し：`trophy`
  - Lucide アイコン（ISC License）の出典表記を `README.md` に残す。

#### Principles（固有指針）＆ ブリーフ照合
- **固有指針**：
  1. **主役の一点集中**：8×8 盤面のみを最大面積・高コントラストのタイル色で際立たせ、周囲のヘッダーやトレイは静かなスレート面に抑える。
  2. **消去の明快な予兆**：配置可能位置へドラッグすると「配置緑枠」と同時に「揃う予定の行・列の琥珀色ハイライト」を即時表示し、プレイヤーの戦略判断を直接助ける。
  3. **簡素な UI ライティング**：能動態で具体的なラベル（「スコアを送信」「もう一度遊ぶ」「1〜20文字の名前を入力」）を使い、煽り文や記号飾り（`→` や `·`）を付けない。

- **ブリーフ照合（無難なデフォルトから何を変え、なぜ変えたか）**：
  - **変更点1（配色テーマ）**：パズルゲームでありがちな「暗背景＋蛍光ネオン色」のデフォルト案を排し、昼間のスマートフォン屋外利用でも反射に負けず可読性が高い **Cool Porcelain Slate（#EEF2F6 × #FFFFFF × #162133）＋釉薬タイル6色** へ変更した。
  - **変更点2（PC レイアウト）**：PC 画面で無理に左右 2 カラム（左盤面・右常時ランキング）へ広げる案を見送り、要件の「スマホ縦画面最優先・ゲームオーバー時ランキング表示」および集中体験に合わせ、PC でも `max-width: 460px` の単一集中カラム＋オーバーレイモーダルへ統一した（画面幅拡大による視線分散とトレイ〜盤面間の長いマウスドラッグ距離を防ぐため）。
  - **変更点3（情報密度の削減）**：初期案にあった「操作説明バナー」「ゲームモード風バッジ（ALL CAPS eyebrow）」を削除し、初回起動直後から即座に盤面と 3 ピースが目に入る最小限の構成へ削ぎ落とした。

#### 品質の床（必須 CSS 要件）
- `@media (prefers-reduced-motion: reduce)` 内に `*, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }` を `!important` 付きで定義し、詳細度負けによるアニメーション残留を防ぐ。
- インタラクティブ要素すべてに `:focus-visible { outline: 3px solid var(--color-accent); outline-offset: 2px; }` を定義する。
- `html, body` に `overflow-x: clip;`（または横はみ出しゼロ設計）と `box-sizing: border-box;` を適用し、`375px`・`390px` 幅で `document.documentElement.scrollWidth <= document.documentElement.clientWidth` を保証する。
- 外部画像なしでも 100% 成立する純 CSS/SVG 構成とする。

---

## 新規作成ファイル一覧

| ファイルパス | 役割 |
|---|---|
| `index.html` | ゲーム本体・ゲームオーバーモーダル・インライン Lucide SVG の HTML マークアップ |
| `style.css` | デザイントークン、8pt レイアウト、盤面/トレイ/ドラッグゴースト/戻りアニメーション、モーダル、`prefers-reduced-motion` |
| `config.js` | `API_URL`（初期値 `""`）、`GAME_ID`（`"kakutile"`）、`APP_VERSION`（`"1.0.0"`）、`SCORE_MAX`（`999999`）、`MOCK_RANKING` 定数定義 |
| `game-logic.js` | 8×8 盤面、37種ピースカタログ、配置可否、ライン消去、スコア/コンボ、補充生成、ゲームオーバー判定、入力検証（DOM 非依存） |
| `app.js` | 状態保持、DOM 描画（`textContent` 徹底）、Pointer Events ドラッグ状態マシン、`localStorage`（自己ベスト・`clientId`）、ランキング通信/モック制御 |
| `gas/Code.gs` | Google Apps Script Web アプリ本体（`doGet` 上位10件取得、`doPost` ロック・検証・重複排除・連投抑止・6列追記） |
| `tests/game-logic.test.js` | `node --test` 用 `game-logic.js` 単体・結合テスト（全要件項目網羅） |
| `tests/gas-code.test.js` | `node --test` 用 `gas/Code.gs` 結合テスト（Node `vm` 上で GAS サービスをモックして `doGet`/`doPost` を実実行検証） |
| `README.md` | 概要、ライセンス表記（Lucide ISC）、ローカル起動、Google Sheets / Apps Script 設定・再デプロイ注意、`config.js`、GitHub Pages、動作確認手順 |
| `docs/screenshots/` | QA 視覚証跡保存先ディレクトリ（`mobile-390.png`, `desktop-1280.png`, `gameover-ranking.png` 等を QA が保存） |

※ ブラウザ側の `<script>` 読込順（`index.html` 末尾）：
1. `<script src="config.js"></script>`
2. `<script src="game-logic.js"></script>`
3. `<script src="app.js"></script>`

---

## 変更ファイル一覧

| ファイルパス | 変更内容 |
|---|---|
| （なし） | 新規プロジェクトのため既存コードの変更はない（工程 3 では `docs/design.md` のみを作成）。 |

---

## 状態モデル・ゲームロジック設計（`game-logic.js`）

### 1. モジュール公開形式と定数
DOM 非依存でブラウザ・Node.js 双方から読み込めるよう UMD-lite（`module.exports` / `globalThis.KakuTileLogic`）で公開する。
- `BOARD_SIZE = 8`
- `SCORE_MAX = 999999`（99万9999点：通常プレイの長時間ハイスコアを十分に許容しつつ、明らかな改ざん極大値や UI 桁溢れを防ぐ整数上限）
- `TRAY_SIZE = 3`

### 2. 盤面データ構造
- `board`: 長さ 8 の配列 × 長さ 8 の配列（`number[][]`）。
- 値 `0` は空マス、値 `1..6` は配置済みタイルの色 ID（`PIECE_CATALOG` の `colorId` に対応）。

### 3. 全ピースカタログ定義（`PIECE_CATALOG`：全 37 種）
すべてのピースは `{ id, name, cells, colorId, weight }` を持ち、`cells` は左上 `(0, 0)` 基準に正規化した `[rowOffset, colOffset]` の配列とする。

| カテゴリ | `id` | `cells`（`[r, c]`） | マス数 | `colorId` | `weight` |
|---|---|---|---|---|---|
| 1×1 | `DOT_1X1` | `[[0,0]]` | 1 | 6 | 3 |
| 1×2 横 | `LINE_1X2_H` | `[[0,0],[0,1]]` | 2 | 1 | 5 |
| 1×2 縦 | `LINE_2X1_V` | `[[0,0],[1,0]]` | 2 | 1 | 5 |
| 1×3 横 | `LINE_1X3_H` | `[[0,0],[0,1],[0,2]]` | 3 | 2 | 5 |
| 1×3 縦 | `LINE_3X1_V` | `[[0,0],[1,0],[2,0]]` | 3 | 2 | 5 |
| 1×4 横 | `LINE_1X4_H` | `[[0,0],[0,1],[0,2],[0,3]]` | 4 | 1 | 4 |
| 1×4 縦 | `LINE_4X1_V` | `[[0,0],[1,0],[2,0],[3,0]]` | 4 | 1 | 4 |
| 1×5 横 | `LINE_1X5_H` | `[[0,0],[0,1],[0,2],[0,3],[0,4]]` | 5 | 5 | 2 |
| 1×5 縦 | `LINE_5X1_V` | `[[0,0],[1,0],[2,0],[3,0],[4,0]]` | 5 | 5 | 2 |
| 2×2 | `RECT_2X2` | `[[0,0],[0,1],[1,0],[1,1]]` | 4 | 6 | 5 |
| 2×3 | `RECT_2X3` | `[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]]` | 6 | 6 | 2 |
| 3×2 | `RECT_3X2` | `[[0,0],[0,1],[1,0],[1,1],[2,0],[2,1]]` | 6 | 6 | 2 |
| 3×3 | `RECT_3X3` | `[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]]` | 9 | 6 | 2 |
| 小L字 (左上角) | `CORNER_3_TL` | `[[0,0],[0,1],[1,0]]` | 3 | 2 | 4 |
| 小L字 (右上角) | `CORNER_3_TR` | `[[0,0],[0,1],[1,1]]` | 3 | 2 | 4 |
| 小L字 (左下角) | `CORNER_3_BL` | `[[0,0],[1,0],[1,1]]` | 3 | 2 | 4 |
| 小L字 (右下角) | `CORNER_3_BR` | `[[0,1],[1,0],[1,1]]` | 3 | 2 | 4 |
| L字 (0°) | `L4_0` | `[[0,0],[1,0],[2,0],[2,1]]` | 4 | 3 | 3 |
| L字 (90°) | `L4_90` | `[[0,0],[0,1],[0,2],[1,0]]` | 4 | 3 | 3 |
| L字 (180°) | `L4_180` | `[[0,0],[0,1],[1,1],[2,1]]` | 4 | 3 | 3 |
| L字 (270°) | `L4_270` | `[[0,2],[1,0],[1,1],[1,2]]` | 4 | 3 | 3 |
| 逆L字 J (0°) | `J4_0` | `[[0,1],[1,1],[2,0],[2,1]]` | 4 | 3 | 3 |
| 逆L字 J (90°) | `J4_90` | `[[0,0],[1,0],[1,1],[1,2]]` | 4 | 3 | 3 |
| 逆L字 J (180°) | `J4_180` | `[[0,0],[0,1],[1,0],[2,0]]` | 4 | 3 | 3 |
| 逆L字 J (270°) | `J4_270` | `[[0,0],[0,1],[0,2],[1,2]]` | 4 | 3 | 3 |
| 大L字 (左上角) | `CORNER_5_TL` | `[[0,0],[0,1],[0,2],[1,0],[2,0]]` | 5 | 3 | 2 |
| 大L字 (右上角) | `CORNER_5_TR` | `[[0,0],[0,1],[0,2],[1,2],[2,2]]` | 5 | 3 | 2 |
| 大L字 (左下角) | `CORNER_5_BL` | `[[0,0],[1,0],[2,0],[2,1],[2,2]]` | 5 | 3 | 2 |
| 大L字 (右下角) | `CORNER_5_BR` | `[[0,2],[1,2],[2,0],[2,1],[2,2]]` | 5 | 3 | 2 |
| T字 (上凸) | `T_UP` | `[[0,1],[1,0],[1,1],[1,2]]` | 4 | 5 | 3 |
| T字 (右凸) | `T_RIGHT` | `[[0,0],[1,0],[1,1],[2,0]]` | 4 | 5 | 3 |
| T字 (下凸) | `T_DOWN` | `[[0,0],[0,1],[0,2],[1,1]]` | 4 | 5 | 3 |
| T字 (左凸) | `T_LEFT` | `[[0,1],[1,0],[1,1],[2,1]]` | 4 | 5 | 3 |
| S字 (横) | `S_H` | `[[0,1],[0,2],[1,0],[1,1]]` | 4 | 4 | 3 |
| S字 (縦) | `S_V` | `[[0,0],[1,0],[1,1],[2,1]]` | 4 | 4 | 3 |
| Z字 (横) | `Z_H` | `[[0,0],[0,1],[1,1],[1,2]]` | 4 | 4 | 3 |
| Z字 (縦) | `Z_V` | `[[0,1],[1,0],[1,1],[2,0]]` | 4 | 4 | 3 |

### 4. 主要関数仕様（`game-logic.js`）

| 関数名 | 引数 | 戻り値・仕様 |
|---|---|---|
| `createEmptyBoard` | なし | `0` で埋まった `8×8` の2次元配列を返す。 |
| `cloneBoard` | `board: number[][]` | `board` のディープコピーを返す。 |
| `getPieceBounds` | `piece: Piece` | `{ rows: number, cols: number }`（ピースのバウンディングボックス高さ・幅）を返す。 |
| `canPlacePiece` | `board, piece, row, col` | `piece.cells` の全 `[dr, dc]` について `0 <= row+dr < 8`、`0 <= col+dc < 8` かつ `board[row+dr][col+dc] === 0` であれば `true`、それ以外は `false`（`row`/`col` が整数でない場合も `false`）。 |
| `placePiece` | `board, piece, row, col` | `canPlacePiece` が `false` なら `Error` を送出。配置可能なら `board` を複製し各対象セルへ `piece.colorId` を書き込んだ新盤面を返す。 |
| `findCompletedLines` | `board` | `{ rows: number[], cols: number[] }`。`rows` は行内8マスすべてが `!== 0` の行インデックス昇順配列、`cols` は列内8マスすべてが `!== 0` の列インデックス昇順配列。 |
| `clearLines` | `board, completedLines` | `board` を複製し、`completedLines.rows` の全行および `completedLines.cols` の全列を `0` にリセットした新盤面と消去数を `{ board, clearedLines }` で返す（縦横交差セルも正しく `0` になり、`clearedLines = rows.length + cols.length`）。 |
| `calculateMoveScore` | `pieceCellCount, clearedLines, currentCombo` | 下記スコア・コンボ仕様に従い `{ placementScore, clearScore, comboBonus, turnScore, nextCombo }` を返す。 |
| `hasAnyValidPlacement` | `board, piece` | `r=0..7, c=0..7` のいずれかで `canPlacePiece(board, piece, r, c) === true` なら `true`、全マス不可なら `false`。 |
| `isGameOver` | `board, tray` | `tray` 配列内の `piece !== null` である各ピースについて、`hasAnyValidPlacement(board, piece)` が1つでも `true` なら `false`、すべて `false`（または全 `null` 以外で置けるもの0個）なら `true`。 |
| `generateTray` | `board, rng = Math.random` | 3ピース配列を返す。① `PIECE_CATALOG` から `hasAnyValidPlacement(board, p)` が `true` の集合 `placeable` を抽出。② `placeable.length > 0` の場合、ランダムに選んだ1枠（`0..2`）へ `placeable` から重み付き抽選で1ピースを入れ、残り2枠は `PIECE_CATALOG` 全体から重み付き抽選で選ぶ。③ `placeable.length === 0` の場合、全カタログから重み付き抽選で3ピースを返す（直後の `isGameOver` で `true` になる）。 |
| `createInitialState` | `rng = Math.random` | `{ board: createEmptyBoard(), tray: generateTray(emptyBoard, rng), score: 0, combo: 0, gameOver: false, submissionStatus: 'idle' }` を返す。 |
| `applyMove` | `state, trayIndex, row, col, rng = Math.random` | 指定 `trayIndex`（`0..2`）のピースが `null` でなく配置可能な場合に1手進めた新状態 `{ board, tray, score, combo, gameOver, lastTurn }` を返す。トレイ全要素が `null` になったら `generateTray(clearedBoard, rng)` で補充し、`isGameOver` を更新する。 |
| `validateSubmissionInput` | `input, scoreMax = SCORE_MAX` | `{ name, score }` を検証。`name`: 文字列を `.trim()` し、長さ `1..20` 文字かつ制御文字（`[\u0000-\u001F\u007F]`）を含まないこと。`score`: `Number.isInteger(score)` かつ `0 <= score && score <= scoreMax`。戻り値は `{ valid, normalizedName, score, errors }`。 |

### 5. スコア計算式・コンボ状態遷移の厳密仕様
1手番（ピース配置1回）ごとに以下を厳密な順で評価する：
1. `placementScore = pieceCellCount * 1`
2. 消去ライン数 `clearedLines = completedLines.rows.length + completedLines.cols.length`
3. `clearedLines >= 1` の場合：
   - `clearScore = clearedLines * 100 + (clearedLines - 1) * 50`（例：1列=`100`, 2列=`250`, 3列=`400`, 4列=`550`）
   - `nextCombo = currentCombo + 1`
   - `comboBonus = nextCombo >= 2 ? 50 * (nextCombo - 1) : 0`（例：コンボ1回目=`0`, 2回目=`50`, 3回目=`100`）
4. `clearedLines === 0` の場合：
   - `clearScore = 0`
   - `nextCombo = 0`（連続消去が途切れたためリセット）
   - `comboBonus = 0`
5. `turnScore = placementScore + clearScore + comboBonus`
6. `nextScore = Math.min(SCORE_MAX, currentScore + turnScore)`（※通常プレイ上限保護・表示用。なお理論上の検証時は計算結果をそのまま保持・比較できるよう `nextScore = currentScore + turnScore` とし、ランキング送信時に `SCORE_MAX` でバリデーションする）。

---

## Pointer Events ドラッグ状態マシン（`app.js` / `style.css`）

### 1. 状態遷移図
```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> dragging: pointerdown (有効なトレイピース)
    dragging --> dragging: pointermove (ゴースト移動 / スナップ計算 / プレビュー更新)
    dragging --> valid_drop: pointerup (canPlacePiece === true)
    dragging --> invalid_drop_returning: pointerup (盤面外 または canPlacePiece === false)
    dragging --> invalid_drop_returning: pointercancel / window.blur
    valid_drop --> idle: applyMove後 gameOver === false
    valid_drop --> gameover: applyMove後 gameOver === true
    invalid_drop_returning --> idle: 戻りトランジション完了 (200ms)
    gameover --> idle: リスタートボタン / もう一度遊ぶ
```

### 2. 操作・座標・フィードバック仕様
- **開始条件 (`pointerdown`)**：
  - 状態が `idle` かつ対象スロットの `piece !== null` かつ（`e.pointerType !== 'mouse'` または `e.button === 0`）のとき開始する。
  - `e.preventDefault()` を呼び、`try { slotEl.setPointerCapture(e.pointerId); } catch (_) {}` でポインタを捕捉し、同時に `window` へ一時リスナー（`pointermove`, `pointerup`, `pointercancel`, `blur`）を登録してドラッグ中の離脱漏れを防ぐ。
- **スクロール抑止**：
  - `style.css` で `.game-stage`, `.board-grid`, `.tray-list`, `.tray-slot`, `.tray-piece` に `touch-action: none; user-select: none; -webkit-user-select: none;` を設定する。
- **上方オフセット表示**：
  - ドラッグ中は固定配置のフローティングレイヤー（`#drag-layer`、`position: fixed; pointer-events: none; z-index: 40;`）に実寸（盤面セルと同ピッチ `cellPitch`）のピースを描画する。
  - オフセット量：`offsetY = e.pointerType === 'touch' ? 64 : 36`（指やポインタに隠れないよう上方向へ浮かせる）。
  - 初期ポインタ位置に対するピース内相対位置を基準に、ピース左上画面座標 `(pieceLeft, pieceTop)` を算出：
    - `pieceLeft = e.clientX - piecePixelWidth / 2`
    - `pieceTop = e.clientY - offsetY - piecePixelHeight / 2`
    これによりタッチ直後からピース中心がポインタの少し上に自然に浮き上がる。
- **盤面セル中心スナップ**：
  - 盤面グリッド（`#board-grid`）の `getBoundingClientRect()` とセルピッチ `cellPitch = boardRect.width / 8`（またはセル実座標）を用い、最も近い配置アンカー `(row, col)` を算出する：
    `col = Math.round((pieceLeft - boardRect.left) / cellPitch)`
    `row = Math.round((pieceTop - boardRect.top) / cellPitch)`
- **配置可否プレビュー＆消去予定ラインプレビュー**：
  - 各 `piece.cells` の `(row + dr, col + dc)` のうち少なくとも 1 マスが `0..7` 範囲内に重なる場合、盤面オーバーレイにプレビューを表示する：
    - `canPlacePiece(board, piece, row, col) === true`：該当セルに `.cell--preview-valid` を付与。さらに `findCompletedLines(placePiece(board, piece, row, col))` が返す行・列の既存占有セルおよび対象セルへ `.cell--preview-clear` を付与。
    - `canPlacePiece(...) === false`：盤面範囲内に入るセルへ `.cell--preview-invalid` を付与。
  - 盤面外（1マスも盤面範囲に重ならない）の場合はプレビューをすべて消去する。
- **トレイ戻りアニメーション (`invalid_drop_returning`)**：
  - 配置不可セルまたは盤面外で `pointerup` / `pointercancel` が発生した場合、フローティングピースにトランジションクラス `.drag-ghost--returning`（`transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease;`）を付与し、元のトレイスロット中心座標へ戻る移動を視覚化した上で `idle` へ戻す（元のトレイスロットは `dragging` 中のみ `.tray-slot--dragging` で薄く/空表示し、戻り完了または `prefers-reduced-motion` 環境では即座に表示を復帰する）。

---

## API 契約・Google Sheets スキーマ・`gas/Code.gs`・`config.js` 設計

### 1. Google Sheets 6 列スキーマ
スプレッドシートの先頭シート（または `SHEET_NAME = 'Ranking'`、存在しない場合は `getSheets()[0]` にフォールバック）の 1 行目ヘッダーを以下の厳密な 6 列とする。

| 列 | 列名 | 型 | 検証・仕様 |
|---|---|---|---|
| A (1) | `timestamp` | string (ISO 8601) | サーバー側で `new Date().toISOString()` を自動付与 |
| B (2) | `name` | string | 必須。トリム後 1〜20 文字、制御文字不可 |
| C (3) | `score` | number (整数) | 必須。`0 <= score <= 999999` の整数 |
| D (4) | `game` | string | ゲーム識別子（例 `"kakutile"`、1〜32 文字） |
| E (5) | `version` | string | アプリバージョン（例 `"1.0.0"`、1〜16 文字） |
| F (6) | `submissionId` | string | 送信ごとの一意 ID（UUID 等、8〜64 文字の `[A-Za-z0-9_-]`） |

### 2. `gas/Code.gs` API 契約

#### 定数（`gas/Code.gs` 先頭）
- `SCORE_MAX = 999999`
- `MAX_NAME_LENGTH = 20`
- `TOP_LIMIT = 10`
- `RATE_LIMIT_SECONDS = 10`
- `LOCK_TIMEOUT_MS = 5000`
- `SHEET_HEADERS = ['timestamp', 'name', 'score', 'game', 'version', 'submissionId']`

#### `doPost(e)`（スコア登録）
- **リクエスト形式**：Apps Script の CORS プリフライト制約を回避するため、フロントエンドから `Content-Type: text/plain; charset=utf-8`（または `text/plain`）で JSON 文字列を POST する。
```json
{
  "name": "プレイヤーA",
  "score": 1450,
  "game": "kakutile",
  "version": "1.0.0",
  "submissionId": "sub_1733927000_a1b2c3d4",
  "clientId": "cli_9f8e7d6c5b4a3210"
}
```
- **処理手順**：
  1. `e && e.postData && e.postData.contents` を `JSON.parse`。失敗時は `{ ok: false, error: 'INVALID_JSON', message: 'リクエスト形式が不正です。' }` を返却。
  2. 入力検証：
     - `name`: 文字列、`.trim()` 後 `1 <= len <= 20`、制御文字 `[\u0000-\u001F\u007F]` なし。違反時は `INVALID_NAME`。
     - `score`: `typeof score === 'number' && Number.isInteger(score) && score >= 0 && score <= SCORE_MAX`。違反時は `INVALID_SCORE`。
     - `submissionId`: 文字列、`/^[A-Za-z0-9_-]{8,64}$/` に一致。違反時は `INVALID_SUBMISSION_ID`。
     - `clientId`: 文字列、`/^[A-Za-z0-9_-]{8,64}$/` に一致。違反時は `INVALID_CLIENT_ID`。
     - `game`: 未指定時は `'kakutile'`、文字列かつ `1..32` 文字。`version`: 未指定時は `'1.0.0'`、文字列かつ `1..16` 文字。
  3. 連投抑止（`CacheService.getScriptCache()`）：
     - キー `'rl_' + clientId` が存在する場合、`{ ok: false, error: 'RATE_LIMITED', message: '連続送信はできません。少し時間をおいてお試しください。' }` を返す。
  4. 排他制御（`LockService.getScriptLock()`）：
     - `lock.waitLock(LOCK_TIMEOUT_MS)` を取得（取得失敗時は `LOCK_TIMEOUT` エラー）。
     - `try` ブロック内で：
       - `submissionId` 列（F列）の全行と照合し、一致行が存在すれば追記せず `{ ok: true, duplicate: true, message: 'このスコアはすでに登録済みです。' }` を返す。
       - 新規なら `timestamp = new Date().toISOString()` を生成し、`sheet.appendRow([timestamp, normalizedName, score, game, version, submissionId])` を実行。
       - `cache.put('rl_' + clientId, '1', RATE_LIMIT_SECONDS)` を記録。
       - `{ ok: true, duplicate: false, entry: { timestamp, name: normalizedName, score, game, version } }` を返す。
     - `finally` で `lock.releaseLock()`。

- **エラー応答一覧（HTTP 200 JSON 本文で表現）**：
  - `INVALID_JSON` / `INVALID_NAME` / `INVALID_SCORE` / `INVALID_SUBMISSION_ID` / `INVALID_CLIENT_ID` / `RATE_LIMITED` / `LOCK_TIMEOUT` / `INTERNAL_ERROR`

#### `doGet(e)`（上位 10 件取得）
- **レスポンス JSON 形式**：
```json
{
  "ok": true,
  "ranking": [
    {
      "rank": 1,
      "name": "カクタイル職人",
      "score": 4280,
      "timestamp": "2026-12-11T10:15:00.000Z"
    }
  ]
}
```
- **ソート・抽出仕様**：
  - 2 行目以降を読み込み、`name` が空でなく `score` が `0..SCORE_MAX` の有効数値である行のみ抽出（`submissionId` や内部 ID はレスポンスへ含めない）。
  - `score` 降順、同点時は `timestamp` 昇順（先着上位）でソートし、先頭 10 件に `rank: 1..N` を付与して返却する。データ 0 件時は `{ ok: true, ranking: [] }`。

### 3. `config.js` とモックランキング動作
- `config.js` に公開設定値のみ定義する（シークレット・APIキー・パスワードは一切含めない）：
  ```js
  root.KAKUTILE_CONFIG = {
    API_URL: '', // 空文字のときはローカルモックモードで動作
    GAME_ID: 'kakutile',
    APP_VERSION: '1.0.0',
    SCORE_MAX: 999999,
    MOCK_RANKING: [ /* 上位10件のオリジナル初期ダミーデータ */ ]
  };
  ```
- **モックモード動作（`!API_URL || API_URL.trim() === ''` の場合）**：
  - `fetchRanking()` は `MOCK_RANKING` のコピー（または同一セッション内で追加したセッションメモリ／`localStorage` モック配列）を `score` 降順上位 10 件へ整形して返す。
  - `submitScore(payload)` は `game-logic.js` の `validateSubmissionInput` で検証後、疑似的にモック配列へ `{ name, score, timestamp }` を追加（同一 `submissionId` は重複スキップ）し、ゲームオーバー画面のランキングリストへ即時反映する。ネットワーク送信は一切行わない。

### 4. セキュリティ・コード衛生設計
- **XSS 防止**：ランキング行・送信結果・ユーザー入力名を描画する際、`innerHTML` を一切使用せず、`document.createElement` + `el.textContent = entry.name` のみを使用する。
- **1 ゲーム 1 回送信制御**：状態変数 `submissionState`（`'idle' | 'submitting' | 'submitted'`）を保持し、`'submitting'` または `'submitted'` 中は送信ボタンへ `disabled = true` を設定する。また送信リクエスト前に生成した `submissionId` をゲームオーバー到達時に 1 回だけ発行し、リスタート時にのみ `submissionState = 'idle'` と新 `submissionId` へリセットする。
- **クライアント識別子 (`clientId`)**：`localStorage` キー `'kakutile_client_id'` に保存。存在しない場合は `crypto.randomUUID()`（未対応環境では `Math.random` ベース英数字生成）で生成・保存する。自己ベストは `'kakutile_best_score'` に非負整数文字列として保存する（破損値読み込み時は `0` にフォールバック）。

---

## データフロー・構成図

```mermaid
flowchart TD
    UI["index.html / style.css (UI・8×8盤面・トレイ)"]
    APP["app.js (Pointer Events / DOM / localStorage)"]
    LOGIC["game-logic.js (純粋ロジック・検証)"]
    CFG["config.js (API_URL・SCORE_MAX・モックデータ)"]
    MOCK["ローカルモック配列 (API_URL未設定時)"]
    GAS["gas/Code.gs (doGet / doPost)"]
    SHEET["Google Sheets (6列: timestamp..submissionId)"]

    UI <-->|DOM描画・Pointer Events| APP
    APP -->|状態更新・配置/消去/得点・入力検証| LOGIC
    APP -->|設定・モック参照| CFG
    APP -->|API_URL空| MOCK
    APP -->|API_URL設定済: GET / POST text/plain| GAS
    GAS -->|LockService / CacheService / appendRow| SHEET
```

---

## 実装ステップ

1. **`config.js` の作成**：`KAKUTILE_CONFIG`（`API_URL: ""`, `GAME_ID: "kakutile"`, `APP_VERSION: "1.0.0"`, `SCORE_MAX: 999999`, `MOCK_RANKING` 10件）をグローバル＋CommonJS 互換で実装する。
2. **`game-logic.js` の作成**：`BOARD_SIZE`, `SCORE_MAX`, `PIECE_CATALOG`（37種）, `createEmptyBoard`, `cloneBoard`, `getPieceBounds`, `canPlacePiece`, `placePiece`, `findCompletedLines`, `clearLines`, `calculateMoveScore`, `hasAnyValidPlacement`, `isGameOver`, `generateTray`, `createInitialState`, `applyMove`, `validateSubmissionInput` を DOM 非依存で実装する。
3. **`index.html` の作成**：ヘッダー（タイトル・リスタートボタン＋Lucide `rotate-ccw` SVG）、ステータスバー（スコア・ベスト＋`trophy` SVG・コンボ）、8×8 盤面（`#board-grid`）、3スロットトレイ（`#tray-list`）、ドラッグ用オーバーレイ（`#drag-layer`）、ゲームオーバーモーダル（`#gameover-modal`, `role="dialog"`, 名前入力 `<input maxlength="20">`, 送信ボタン, ステータス文言, 上位10件 `<ol id="ranking-list">`, もう一度遊ぶボタン）を配置し、`config.js` → `game-logic.js` → `app.js` 順で読み込む。
4. **`style.css` の作成**：パス1の 6 色ベース HEX トークン＋6 色タイル定義、8pt グリッド、角丸・影階層、`tabular-nums`、盤面・トレイの `touch-action: none`、プレビュー用クラス（`.cell--preview-valid`, `.cell--preview-invalid`, `.cell--preview-clear`）、消去/配置トランジション、`.drag-ghost--returning`、`:focus-visible`、`@media (prefers-reduced-motion: reduce)` の `!important` リセット、375px〜1280px レスポンシブ調整を実装する。
5. **`app.js` の作成**：`localStorage`（自己ベスト・`clientId`）読込、盤面・トレイ生成描画、Pointer Events ドラッグ状態マシン（上方オフセット・セルスナップ・プレビュー・戻りアニメ）、ライン消去とスコア/コンボ更新、ゲームオーバー検知、1ゲーム1回送信制限、`textContent` のみの XSS 安全なランキング描画、モック/実 `API_URL` 切替を実装する。
6. **`gas/Code.gs` の作成**：`doGet` / `doPost`、6 列スキーマ定義、ヘッダー自動初期化ヘルパ `getOrInitSheet_`、JSON パース、入力検証（`SCORE_MAX = 999999`、`name` 1〜20文字）、`CacheService` 連投抑止、`LockService` 排他制御、`submissionId` 重複チェック、`ContentService` JSON 応答を実装する。
7. **`tests/game-logic.test.js` と `tests/gas-code.test.js` の作成**：Node.js 組み込み `node:test` と `node:assert/strict` を用い、`game-logic.js` 全関数および `gas/Code.gs`（`node:vm` によるモック GAS 環境実行）の自動テストを実装し、`node --test` で全件合格を確認する。
8. **`README.md` の作成**：以下 6 項目＋ライセンス表記を漏れなく記載する：
   - Lucide アイコン（ISC License）の出典表記
   - ① Google Sheets 作成手順（シート名および 1 行目 6 列ヘッダー `timestamp`, `name`, `score`, `game`, `version`, `submissionId`）
   - ② Google Apps Script 設定・デプロイ手順（`実行ユーザー：自分` / `アクセス：全員`）
   - ③ **`gas/Code.gs` を修正した際は「デプロイを管理」から新バージョンとして再デプロイしないと変更が反映されない旨の明示的注意事項**
   - ④ `config.js` の `API_URL` 設定手順
   - ⑤ GitHub Pages 有効化手順
   - ⑥ ローカル動作確認手順（`python3 -m http.server` 等・`node --test`）および本番デプロイ後の動作確認手順

---

## テスト計画（QA 100% 実施用）

### 1. 単体・結合テスト（`node --test`）

| テストファイル | テストケースID | 検証対象・内容 | 期待結果 |
|---|---|---|---|
| `tests/game-logic.test.js` | `UT-GL-01` | `createEmptyBoard()` | `8×8` のすべて `0` の配列が返る |
| `tests/game-logic.test.js` | `UT-GL-02` | `PIECE_CATALOG` 全 37 種定義・`canPlacePiece`・`placePiece` | 全37種の形状妥当性、左上・右下境界内配置成功、1マスはみ出し不可、既存占有セル重複不可、非破壊性 |
| `tests/game-logic.test.js` | `UT-GL-03` | `findCompletedLines`・`clearLines` | 横1列、縦1列、複数列同時（2行/2列）、縦横同時（十字交差）の検出と全対象セル `0` リセット、消去列数カウント一致 |
| `tests/game-logic.test.js` | `UT-GL-04` | `calculateMoveScore`・`applyMove` | 配置得点（マス数×1）、消去得点（`n*100 + (n-1)*50`）、コンボ1回目加点0、コンボ2回目(+50)・3回目(+100)、消去0列でのコンボリセット |
| `tests/game-logic.test.js` | `UT-GL-05` | `generateTray` 補充ルール | ①空きあり盤面で100回生成し毎回少なくとも1ピースは `hasAnyValidPlacement === true` になること、②全37種置けないほぼ満杯盤面でも3ピース返し `isGameOver === true` になること |
| `tests/game-logic.test.js` | `UT-GL-06` | `isGameOver` | 残り1ピースでも置けるなら `false`、残り全ピース配置不能なら `true` |
| `tests/game-logic.test.js` | `UT-GL-07` | `validateSubmissionInput` | 空文字/空白のみ/21文字/制御文字は拒否、1文字/20文字/`<img src=x>` は許可、スコア `-1`/`1.5`/`1000000`/`NaN` は拒否、`0`/`999999` は許可 |
| `tests/gas-code.test.js` | `IT-GAS-01` | `doPost` 正常登録 | `Content-Type: text/plain` 相当の `e.postData.contents` JSON を処理し、`LockService` 使用の上で 6 列 `[timestamp, name, score, game, version, submissionId]` が追加される |
| `tests/gas-code.test.js` | `IT-GAS-02` | `doPost` 重複排除 | 同一 `submissionId` を再送した際、`duplicate: true` を返しシート行が増えない |
| `tests/gas-code.test.js` | `IT-GAS-03` | `doPost` 連投抑止・異常値拒否 | 同一 `clientId` で `CacheService` 有効期間内の別 `submissionId` 送信は `RATE_LIMITED` で拒否；不正名/負スコア/上限超スコア(`1000000`)はエラーJSONで追記しない |
| `tests/gas-code.test.js` | `IT-GAS-04` | `doGet` ランキング取得 | スコア降順（同点時 timestamp 昇順）で上位10件のみ `{ ok: true, ranking }` を返し、`submissionId` を含まない |

### 2. E2E / ブラウザ・視覚テスト計画（ローカル HTTP サーバ起動）

| テストID | 要件対応 | 確認方法 | 期待結果・必要証跡 |
|---|---|---|---|
| `E2E-01` | 完了条件 1, 3 | ファイル存在確認＋`grep` スキャン＋ローカルサーバ起動・コンソールログ確認 | 外部CDN/秘密情報なし、コンソールエラー 0 件、8×8 盤面・3ピース・スコア・ベスト・コンボ・リスタート表示、タイマーなし・回転不可（`docs/screenshots/mobile-390.png` / `desktop-1280.png`） |
| `E2E-02` | 完了条件 4 | マウスおよび DevTools モバイルタッチエミュレーションでのドラッグ操作 | 指の少し上へ表示、配置可プレビュー（緑）＋消去予定ライン（琥珀）表示、配置不可プレビュー（赤）表示、盤面外ドロップでのトレイ戻りアニメーション、`scrollY === 0`（ドラッグ中ページスクロール抑止） |
| `E2E-03` | 完了条件 5 | 実プレイでのライン消去・ページリロード・リスタート | 消去・得点・コンボ加算が計算式どおり反映、リロード後も `localStorage` から自己ベスト復元、リスタートで盤面・スコア・コンボ・トレイ初期化 |
| `E2E-04` | 完了条件 6, 7 | ゲームオーバー到達→境界値/XSS 入力→送信→リスタート | 0文字/21文字拒否、`<img src=x>`（20文字以内）がタグ解釈されず文字列のまま表示、モック10件表示、送信中/送信後ボタン無効化、リスタート後再有効化、`grep -n "innerHTML" app.js` で 0 件（`docs/screenshots/gameover-ranking.png`） |
| `E2E-05` | 完了条件 8 | DevTools `375×667`, `390×844`, `1280×800` 表示＋`prefers-reduced-motion`・キーボード確認 | 全解像度で `scrollWidth <= clientWidth`、要素重なり・見切れなし、フォーカス枠視認、コントラスト比・文字サイズ崩れなし |
| `E2E-06` | 完了条件 9, 10 | `gas/Code.gs` 静的構文確認＋`app.js` 契約突合＋`README.md` 6項目照合 | `gas/Code.gs` 行番号付き照合完了、`README.md` 全6手順（再デプロイ注意含む）確認完了 |

---

## 設計判断・トレードオフ（ADR）

1. **ADR-01：ES Modules ではなくグローバル＋CommonJS 互換（UMD-lite）を選択**
   - **理由**：ビルドツールなしの静的構成では、ブラウザで `index.html` をそのまま開く場合やシンプルな静的配信で ES Modules の CORS 制約（`file://` 直開き等）に引っかかるリスクを避けつつ、`node --test` からは `require()` で直接読み込めるため。
   - **トレードオフ**：`index.html` 内の `<script>` 読込順序（`config.js` → `game-logic.js` → `app.js`）を厳守する必要がある。
2. **ADR-02：盤面描画に `<canvas>` ではなく CSS Grid + DOM 要素を選択**
   - **理由**：8×8＝64 マス規模では DOM 操作コストが極めて小さく、CSS カスタムプロパティによるレスポンシブサイズ調整、`prefers-reduced-motion` の確実な制御、スクリーンリーダー／キーボードアクセシビリティ、DevTools での視覚検証が `<canvas>` より明快かつ保守しやすいため。
   - **トレードオフ**：大量のパーティクル演出は持たない（`frontend-design` の抑制原則にも合致）。
3. **ADR-03：`SCORE_MAX = 999999` の採用**
   - **理由**：1プレイ数千〜数万点規模の 8×8 パズルにおいて通常プレイを阻害しない上限（約100万点未満）かつ 6 桁 `tabular-nums` の UI 表示枠に無理なく収まる値として確定した。
   - **トレードオフ**：フロント・GAS 双方に同一定数を維持する必要があり、テストおよびレビュー時に一致を確認する。
4. **ADR-04：`gas/Code.gs` テストに Node.js `vm` モックサンドボックスを採用**
   - **理由**：実 Google 環境へのデプロイが ES-01（人承認待ち）であり、かつ `gas/Code.gs` 本体に Node 用の `module.exports` を混ぜると Apps Script 側の記述が不自然になるため、テスト側（`tests/gas-code.test.js`）で GAS グローバルサービスをモック注入して `doGet` / `doPost` を直接実行検証する方式を採る。

---

## セキュリティチェックリスト・完了定義

- [x] シークレット／APIキー／認証情報のハードコードなし（`config.js` 含め公開設定値のみ）
- [x] システム境界での入力検証定義（フロント `validateSubmissionInput` および `gas/Code.gs` 双方で 1〜20 文字・`0..999999` 整数・識別子正規表現チェック）
- [x] 認証・認可／連投・重複対策の仕様反映（`LockService`, `CacheService` + `clientId`, `submissionId` 重複排除、1ゲーム1回 UI 制御）
- [x] XSS 対策・機微情報非露出（`textContent` のみ使用し `innerHTML` へプレイヤー名を入れない、`doGet` レスポンスに `submissionId`/`clientId` を含めない）
- [x] 全実装ステップがファイルパス・関数名付きで曖昧さなく実行可能
- [x] ゲート 2 確認項目（`frontend-design` 2パス記録、WCAG 2.1 コントラスト比算出表、全ピース定義、`SCORE_MAX` 明示、テスト計画100%網羅、未決事項ゼロ）充足
