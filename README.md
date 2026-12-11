# KakuTile（カクタイル）

スマートフォン縦画面操作に最適化した、ビルド不要・純粋 Web 技術（vanilla HTML / CSS / JavaScript）製のオリジナル 8×8 ブロックパズルゲームです。Google Apps Script と Google Sheets を使ったオンラインランキング連携に対応しています。

## 主な構成ファイル

- `index.html` — ゲーム画面およびゲームオーバーモーダルのマークアップ
- `style.css` — Cool Porcelain Slate デザインシステム・レスポンシブレイアウト・アニメーション制御
- `config.js` — 公開設定（`API_URL`, `GAME_ID`, `APP_VERSION`, `SCORE_MAX`, `MOCK_RANKING`）
- `game-logic.js` — 8×8 盤面、37種ピース、消去・スコア・コンボ計算、補充・ゲームオーバー判定、入力検証
- `app.js` — DOM 描画、Pointer Events ドラッグ操作、`localStorage` 保存、ランキング通信／モック制御
- `gas/Code.gs` — Google Apps Script Web アプリ（`doGet` / `doPost`）
- `tests/game-logic.test.js` / `tests/gas-code.test.js` — Node.js 組み込みテストランナー（`node --test`）用テスト群

---

## ローカル動作確認手順

### 1. 自動テストの実行

Node.js（v18 以降推奨）でリポジトリ直下からテストを実行します。

```bash
node --test
```

### 2. ローカル Web サーバでの起動確認

`config.js` の `API_URL` が空文字 `""` のままの場合、ローカルのモックランキングデータで動作します。

```bash
python3 -m http.server 8000
```

ブラウザでローカル URL（例：`http://localhost:8000`）を開き、以下を確認します。

1. 8×8 盤面・下部トレイの 3 ピース・スコア・自己ベスト・コンボ・リスタートボタンが表示されること。
2. マウスまたはモバイルエミュレーションのタッチ操作でピースをドラッグでき、配置可（緑）／配置不可（赤）／消去予定ライン（琥珀）のプレビューが表示されること。
3. 配置不可位置または盤面外で離すとトレイへ戻るアニメーションが動作すること。
4. 3 ピース配置し切ると新しい 3 ピースが補充され、1 行／1 列揃うと消去されてスコア・コンボが加算されること。
5. ページを再読み込みしても自己ベストが復元され、リスタートで盤面・スコア・コンボが初期化されること。
6. ゲームオーバー時に名前（1〜20文字）入力・送信（1ゲーム1回制限）・モックランキング上位10件表示・もう一度遊ぶボタンが動作すること。

---

## 本番ランキング連携・公開手順

### 1. Google Sheets の作成

1. Google ドライブで新しいスプレッドシートを作成します。
2. シート名を `Ranking` に変更します（先頭シートのままでも動作しますが、`Ranking` を推奨します）。
3. 1 行目（A1〜F1）に以下の 6 列ヘッダーを正確に入力します。

| 列 | 1行目ヘッダー | 内容 |
|---|---|---|
| A | `timestamp` | 登録日時（ISO 8601、サーバー側自動付与） |
| B | `name` | プレイヤー名（1〜20文字） |
| C | `score` | スコア（`0`〜`999999` の整数） |
| D | `game` | ゲーム識別子（`kakutile`） |
| E | `version` | アプリバージョン（`1.0.0`） |
| F | `submissionId` | 重複登録防止用の一意 ID |

※ スプレッドシートの共有設定は**非公開（制限付き）のまま**にしてください。

### 2. Google Apps Script の設定・デプロイ

1. 作成したスプレッドシートの上部メニューから **拡張機能 → Apps Script** を開きます。
2. エディタに本リポジトリの `gas/Code.gs` の内容をすべて貼り付けて保存します。
3. 右上の **デプロイ → 新しいデプロイ** をクリックします。
4. 種類の選択（歯車アイコン）から **ウェブアプリ** を選び、以下のように設定します。
   - **説明**：任意（例：`KakuTile Ranking API v1`）
   - **次のユーザーとして実行（実行ユーザー）**：**自分**
   - **アクセスできるユーザー（アクセス）**：**全員**
5. **デプロイ** をクリックし、承認画面が表示された場合は内容を確認してアクセスを許可します。
6. 表示された **ウェブアプリの URL**（例：`https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec`）を控えます。

> **重要（再デプロイ時の注意）**
> `gas/Code.gs` を後から修正・保存しただけでは公開中の Web アプリ URL には反映されません。
> コードを修正した際は、必ず **「デプロイ」→「デプロイを管理」** を開き、編集アイコンから **バージョンを「新バージョン」に変更して再デプロイ** してください（古いバージョンのままでは修正内容が反映されません）。

### 3. `config.js` の `API_URL` 設定

`config.js` を開き、`API_URL` に手順 2 で取得したウェブアプリの URL を設定します。

```js
var KAKUTILE_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/<DEPLOYMENT_ID>/exec',
  GAME_ID: 'kakutile',
  APP_VERSION: '1.0.0',
  SCORE_MAX: 999999,
  MOCK_RANKING: [
    // ...
  ]
};
```

※ `API_URL` は公開エンドポイント URL であり、スプレッドシート ID や API キー等の秘密情報は含めないでください。

### 4. GitHub Pages の有効化

1. GitHub 上にリポジトリを作成し、本プロジェクトのファイル一式をプッシュします。
2. リポジトリの **Settings → Pages** を開きます。
3. **Build and deployment** の **Source** で **Deploy from a branch** を選択し、対象ブランチ（例：`main`）とフォルダ（`/ (root)`）を指定して **Save** します。
4. 数分後に公開 URL（`https://<YOUR_GITHUB_USERNAME>.github.io/<YOUR_REPO_NAME>/`）が発行されます。

### 5. 公開後の動作確認手順

1. GitHub Pages で公開された URL をスマートフォンおよび PC ブラウザで開きます。
2. ゲームをプレイしてゲームオーバー状態まで進めます。
3. プレイヤー名を入力して **スコアを送信** を押下します。
4. 「スコアを登録しました。」と表示され、送信ボタンが無効化されること、およびランキング上位 10 件へ反映されることを確認します。
5. 作成した Google Sheets の `Ranking` シートに `[timestamp, name, score, game, version, submissionId]` の 6 列で 1 行追記されていることを確認します。
6. 再度ゲームをリスタートしてプレイでき、同じゲームオーバー画面から二重送信されないことも確認します。

---

## ライセンス・出典表記

- 本プロジェクト内の UI アイコン（`rotate-ccw`、`trophy`）は **Lucide**（https://lucide.dev/）のインライン SVG パスを使用しています。
  - Lucide Icons — ISC License (`Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.`)
