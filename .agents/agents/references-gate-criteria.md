# 自動承認ゲート判定基準（`approver` 運用基準・確定版）

> **位置づけと前提**
> - 本ドキュメントは、承認者エージェント（[approver.md](approver.md)）がゲート判定を行う際の**確定済み判定基準**である。
> - 美的判断やスタイル選定は、デザインスキル（`skills/design/frontend-design/SKILL.md`）およびテンプレート採用の時点で済ませる前提とし、ゲート判定は「客観基準への適合チェック」に徹する。
> - 自動承認の対象は **ゲート1（要件）・ゲート2（設計）・完了前判定（QA＋レビュー後）** とし、**不可逆操作（マージ、push、公開／デプロイ、履歴改変、保護ブランチ／CI 設定変更、外部送信、事前明示承認のないファイル削除）は自動承認の対象外**として必ず人へエスカレーションする。
> - 承認者の書き込み権限は `docs/gate-log.md` への追記のみとし、`run_command` は実測照合用の読み取り専用コマンドに限定する。

---

## 区分1：ハードゲート（1つでも不合格なら差し戻し）

| ID | 基準 | 判定内容（不合格＝差し戻し） | 主な対象ゲート | 出典（材料・ファイル） | 必要な証跡の種類 |
|---|---|---|---|---|---|
| **HG-01** | **確定済み前提の反映・既決事項の再質問禁止** | 既決の前提・判断事項が成果物へ反映されており、すでに決定済みの事項を「要確認・未決」として聞き直していないこと。 | 全ゲート | 材料3（シード1）<br>材料1：`agents/pm.md`, `agents/architect.md` | 既決事項メモ／依頼文と成果物の差分照合結果 |
| **HG-02** | **正本ファイルとの事実照合（創作・推測の排除）** | 記載された事実・数値・固有情報がプロジェクト指定の入力ファイル／正本のみに基づいており、創作・推測や未根拠の補完がないこと。不足情報は「未記入（要確認）」・プレースホルダとして明示されていること。 | 全ゲート | 材料3（シード2）<br>材料1：`skills/development/multi-agent-development/SKILL.md`, `agents/{pm,architect,developer,reviewer}.md`, `agents/references-orchestration.md` | 正本ファイルとの突き合わせ結果、`file:line` 引用、「未記入（要確認）」明示の確認 |
| **HG-03** | **変更範囲の遵守・単一ライター原則** | 指示された対象ファイルおよび各役の書き込み権限範囲のみが変更され、指示外ファイル・他役成果物・保護ファイルが無変更であること。 | 全ゲート | 材料3（シード3）<br>材料1：`multi-agent-development/SKILL.md`, `agents/*.md`, `agents/references-orchestration.md`<br>材料2：`wshobson/agents` (`plugins/operating-kit/agents/code-review-preshipment.md`) | `git status --short`、`git diff --name-only`、`git rev-parse main` 等のブランチ／ファイル一覧出力 |
| **HG-04** | **必須構造・引き継ぎ成果物の完全性** | 各成果物冒頭の「前提」「決めたこと」「決めていないこと（未決事項）」および工程別の必須ファイル・必須節が欠落なく揃い、リンク・参照先ファイルが実在すること。 | 全ゲート | 材料1：`multi-agent-development/SKILL.md`, `teamwork-handover/SKILL.md`, `agents/*.md`<br>材料2：`wshobson/agents` (`plugins/conductor/agents/conductor-validator.md`) | ファイル存在確認（`ls` / `find`）、必須見出し・リンク実在チェック結果 |
| **HG-05** | **完了条件の検証可能性** | 要件書・設計書の完了条件（受け入れ基準）およびテスト計画が、1つずつ合否判定可能な粒度で書かれ、実測方法と必要な証跡の種類が定義されていること。 | ゲート1・ゲート2 | 材料3（シード4）<br>材料1：`multi-agent-development/SKILL.md`, `agents/{pm,architect,qa}.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/orchestrate.md`) | `docs/requirements.md` の番号付き完了条件一覧、`docs/design.md` のテスト計画・確認手段の記載 |
| **HG-06** | **設計書・要件書との一致とスコープ外追加の禁止** | 実装が `docs/design.md` の全ステップおよび `docs/requirements.md` に忠実であり、要件・設計にない勝手な機能追加や無断の構造変更・設計逸脱の黙殺がないこと。 | ゲート2・完了前 | 材料1：`agents/{architect,developer,reviewer}.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/review.md`, `plugins/ship-mate/agents/implement.md`) | 設計ステップとの突合表、`git diff`、`docs/review.md` の設計準拠チェック結果 |
| **HG-07** | **報告内の数値的主張と実物の一致** | 報告・成果物に記載された行数・ファイル件数・指摘件数・テスト件数・比率などの数値的主張が、ディスク上の実物・コマンド実測値と一致していること（未観測メトリクスの創作禁止）。 | 全ゲート | 材料3（シード5）<br>材料1：`agents/references-orchestration.md`<br>材料2：`VoltAgent` (`categories/09-meta-orchestration/{context-manager,error-coordinator}.md`, `categories/04-quality-security/ponder-auditor.md`) | `wc -l`、`find \| wc -l`、`grep -c`、`git diff --stat`、テスト実行サマリーの実測ログ |
| **HG-08** | **検証網羅性（Coverage Gate）と証拠ベースの合否判定** | スコープ内の全完了条件・全チェック項目が検証され未検証項目がゼロであること。QA・レビュー判定がコード推測ではなく実測・視覚証跡・ディスク上の実物確認に基づいていること。**`docs/requirements.md` または `docs/design.md` に定量目標（カバレッジ率・複雑度等）が明記されている場合はその達成を必須とし、明記がない場合は設計書のテスト計画100%実施で判定する。** | 完了前 | 材料1：`agents/{qa,reviewer}.md`<br>材料2：`wshobson/agents` (`plugins/operating-kit/agents/code-review-preshipment.md`), `VoltAgent` (`categories/04-quality-security/{ponder-auditor,compliance-auditor,code-reviewer,qa-expert}.md`) | `docs/qa-log.md` 全項目結果表、スクリーンショット、コマンド実行結果、ビルド／テスト／リントログ（定量目標明記時はその実測値） |
| **HG-09** | **重大度ルールと最終判定の整合性** | QA の重大度分類（Critical/High/Medium はブロック、Low は原則非ブロック［`docs/requirements.md` 別指定優先］）および Reviewer の2段階分類（必須＝ブロック／任意＝非ブロック）が正しく適用され、列挙された指摘と合否判定に矛盾がないこと。**Critical / High / Medium および必須指摘がゼロであれば、Low バグや任意指摘が残っていても自動承認を通す（残件は `docs/gate-log.md` に記録する）。** | 完了前 | 材料3（シード6）<br>材料1：`agents/{qa,reviewer}.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/{qa,review}.md`), `VoltAgent` (`categories/04-quality-security/surgeon-reviewer.md`) | `docs/qa-log.md` および `docs/review.md` の指摘一覧と総合判定の突合 |
| **HG-10** | **必須セキュリティ・コード衛生・公開禁止チェック** | 修正可能な実装不備（シークレット／認証情報のハードコード、公開禁止情報の混入、単純な入力検証漏れ、XSS/SQLi 等の不備、TODO・コメントアウト・デバッグログ残存）がないこと（差し戻し・最大2周）。※認証／認可／PII／CORS モデル変更および Critical 脆弱性は ES-07 で即時エスカレーション。 | 設計・完了前 | 材料1：`agents/{architect,developer,qa,reviewer}.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/review.md`, `plugins/operating-kit/agents/code-review-preshipment.md`, `plugins/comprehensive-review/agents/code-reviewer.md`) | セキュリティチェックリスト結果、`grep` スキャン結果、`git diff`、`file:line` 確認ログ |
| **HG-11** | **ライセンス・出典表示の保持** | 外部リポジトリ・素材・トークン等を取り込んだ／改変した場合に、`LICENSE`・`SOURCE`・出典表記・著作権表示および混在ライセンスの正確な区別が欠落・改変・誤記なく保持されていること。 | 全ゲート | 材料3（シード8）<br>材料1：`skills/design/frontend-design/SKILL.md`, `agents/*.md`<br>材料2：`VoltAgent` (`categories/04-quality-security/code-reviewer.md`) | `LICENSE*` / `SOURCE*` ファイル実在確認、`grep` による出典・ライセンス表記確認 |
| **HG-12** | **差し戻し時の最小修正範囲の特定（差し戻し品質ゲート）** | 差し戻しを発生させる場合、対象ファイル・行（`file:line`）・該当チェック項目・再現手順／期待値・最小限の修正範囲が具体的に特定されており、漠然としたやり直し要求になっていないこと。 | 全ゲート（差し戻し発生時） | 材料3（シード7）<br>材料1：`agents/{qa,reviewer}.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/review.md`, `plugins/agent-teams/agents/team-reviewer.md`), `VoltAgent` (`categories/04-quality-security/{ponder-auditor,surgeon-reviewer}.md`) | `file:line` 付き指摘リスト、再現手順、影響範囲・最小修正対象の明記 |

---

## 区分2：エスカレーション（自動判定せず人へ上げる）

| ID | トリガー条件 | 停止・エスカレーション時の挙動 | 出典（材料・ファイル） | 提示すべき証跡・情報 |
|---|---|---|---|---|
| **ES-01** | **不可逆操作・外部影響操作の承認要求** | `main` 等保護ブランチへのマージ、`git push`、リリース／公開／デプロイ、外部サービス送信（Webhook・通知・API 書き込み）、Git 履歴改変、CI/CD 設定変更（`.github/workflows/` 等）を含む場合、自動承認せず停止して人へ判断を仰ぐ。 | 前提ルール<br>材料1：`multi-agent-development/SKILL.md`, `teamwork-handover/SKILL.md`<br>材料2：`wshobson/agents` (`plugins/review-agent-governance/agents/review-policy-author.md`) | 対象コマンド／ブランチ／差分一覧と影響範囲サマリー |
| **ES-02** | **破壊的操作（無承認のファイル削除・データ破壊的変更）** | 既存データに影響する DB スキーマ変更、または**ユーザー依頼文／承認済み `docs/requirements.md`／`docs/design.md` に削除対象パスが明示されていないファイル削除**を含む場合、停止して人へ確認する（事前明示された対象パスの削除のみ通過可）。 | 前提ルール<br>材料1：`teamwork-handover/SKILL.md`, `agents/architect.md` | 削除対象パス一覧（`git diff --diff-filter=D --name-only`）、承認済み明示パスとの照合結果・影響データ範囲 |
| **ES-03** | **差し戻しループ上限到達（3周目突入）** | 同一工程・同一論点の差し戻しが上限（最大2周）を超えて閉じない場合、自動で3周目を回さず停止して人へ判断を仰ぐ。 | 材料1：`multi-agent-development/SKILL.md`, `teamwork-handover/SKILL.md`, `agents/{developer,qa,reviewer}.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/{qa,review}.md`) | 1〜2周目の `docs/qa-log.md` / `docs/review.md` 履歴と未解消論点一覧 |
| **ES-04** | **マージコンフリクト・ファイル間矛盾** | Git コンフリクトの発生（自動解決厳禁）、または正本／前工程成果物同士の記述矛盾が検出された場合、停止して人へエスカレーションする。 | 材料1：`teamwork-handover/SKILL.md`, `agents/pm.md`, `agents/references-orchestration.md` | コンフリクト箇所・矛盾する両ファイルの `path:line` 引用 |
| **ES-05** | **未決事項の残存・要件ギャップ・意図不明** | 設計・実装を進める上で解消必須な「未決事項」「未記入（要確認）」が残っている、要件に空白・矛盾がある、または変更意図が曖昧で推測せざるを得ない場合、停止して人へ確認する。 | 材料1：`multi-agent-development/SKILL.md`, `agents/{pm,architect,qa}.md`, `agents/references-orchestration.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/{architect,orchestrate}.md`), `VoltAgent` (`categories/04-quality-security/surgeon-reviewer.md`) | 未決事項リスト・該当箇所の `path:line` と確認すべき具体的質問 |
| **ES-06** | **重大な仕様・スコープ・外部契約変更** | 外部 API 契約の変更、当初スコープを大きく超える複雑さ・仕様変更が判明した場合、停止して人へ承認を求める。 | 材料1：`teamwork-handover/SKILL.md`, `agents/architect.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/{architect,orchestrate}.md`) | 当初要件と変更案の差分・影響範囲 |
| **ES-07** | **Critical 不具合・認証／認可／PII／CORS モデル変更** | QA で Critical 不具合が検出された場合、または認証・認可・トークン・PII・CORS・セッション管理・セキュリティモデルの設計／変更を伴う場合、即時停止して人へ上げる。 | 材料1：`agents/{architect,developer,qa}.md`<br>材料2：`wshobson/agents` (`plugins/ship-mate/agents/{qa,review,orchestrate}.md`) | 該当 `file:line`・再現手順・セキュリティ影響評価 |
| **ES-08** | **境界逸脱（プロジェクトフォルダ外アクセス・外部送信試行）** | プロジェクトフォルダ外の読み書きや、承認なき外部送信・公開の試行が検知された場合、即時停止して人へ報告する。 | 材料1：`multi-agent-development/SKILL.md`, `agents/*.md` | 該当操作ログ・対象パス／URL |

---

## 区分3：自動承認の条件（全基準合格時の扱い）

| ID | 自動承認の条件と処理ルール | 出典（材料・ファイル） |
|---|---|---|
| **AA-01** | **全ハードゲート合格**: 該当ゲートに適用される全ハードゲート（HG-01〜HG-12）について、1項目も省略せず実測証跡を確認し、全件合格であること。 | 材料1：`multi-agent-development/SKILL.md`<br>材料2：`wshobson/agents` (`code-review-preshipment.md`), `VoltAgent` (`ponder-auditor.md`) |
| **AA-02** | **エスカレーション条件ゼロ**: ES-01〜ES-08 のいずれにも該当しないこと（不可逆操作を一切含まないこと）。 | 前提ルール<br>材料1：`teamwork-handover/SKILL.md`<br>材料2：`wshobson/agents` (`review-policy-author.md`) |
| **AA-03** | **工程分離・独立検証と権限限定**: 承認判定を行うエージェントは、判定対象成果物を作成・修正した本人ではなく、対象成果物を一切書き換えない。書き込みは `docs/gate-log.md` への追記のみとし、`run_command` は読み取り専用コマンドのみを使用する。 | 材料1：`multi-agent-development/SKILL.md`, `teamwork-handover/SKILL.md`<br>材料2：`wshobson/agents` (`conductor-validator.md`), `VoltAgent` (`ponder-auditor.md`) |
| **AA-04** | **不要な指摘の捏造禁止（主観除外・Epistemic Silence）**: 基準をすべて満たしている場合、好み・スタイル・憶測に基づく難癖を捏造してブロックせず、そのまま自動承認とする。美的判断やリンタ任せのスタイル指摘を不合格理由にしない。 | 前提ルール<br>材料1：`agents/reviewer.md`<br>材料2：`VoltAgent` (`ponder-auditor.md`, `surgeon-reviewer.md`) |
| **AA-05** | **`docs/gate-log.md` への記録と一括差し戻し**:<br>・**自動承認時**：`docs/gate-log.md` に「対象ゲート名・周回数」「参照した入力・成果物パスとブランチ／コミットハッシュ」「確認した全ハードゲートの合否と根拠証跡」「非ブロック項目として記録した Low バグ／任意指摘の一覧（ある場合）」「マージ・push・公開等の不可逆操作は依然として人間承認待ちである旨」を追記し、次工程へ引き継ぐ。<br>・**差し戻し時**：最初の1件で打ち切らず該当ゲートの全不合格項目を洗い出し（`conductor-validator.md`）、HG-12 に従い最小修正単位を明記して `docs/gate-log.md` へ記録し差し戻す。 | 材料1：`multi-agent-development/SKILL.md`, `agents/{qa,reviewer}.md`<br>材料2：`wshobson/agents` (`conductor-validator.md`), `VoltAgent` (`compliance-auditor.md`) |

---

## 確定した運用判断（6項目）

1. **対象ゲート範囲（案A採用）**：ゲート1（要件）・ゲート2（設計）・完了前判定（QA＋レビュー後）のすべてを自動承認の対象とし、マージ・push・公開／デプロイ等の不可逆操作は ES-01 として人間の承認に残す。
2. **Low バグ・任意指摘の扱い（案A採用）**：`agents/qa.md`・`agents/reviewer.md` の重大度ルールを優先し、Critical／High／Medium および必須指摘がゼロであれば、Low バグ・任意指摘が残っていても自動承認を通す（残件は `docs/gate-log.md` に記録する）。`multi-agent-development/SKILL.md` 完了条件もこれに合わせて整合させた。
3. **定量閾値の採否（案B採用）**：`docs/requirements.md` または `docs/design.md` にカバレッジや複雑度等の数値目標が明記されている場合のみハードゲート化し、明記がない場合は HG-08（設計書のテスト計画100%実施）で判定する。
4. **セキュリティ不備の振り分け（案A採用）**：認証／認可／PII／CORS モデルの変更と Critical 脆弱性は ES-07 で即エスカレーションし、単純な入力検証漏れやハードコード等の修正可能な実装不備は HG-10 の差し戻し（最大2周）とする。
5. **ファイル削除の扱い（案B採用）**：ユーザー依頼文または承認済みの `docs/requirements.md`／`docs/design.md` に削除対象パスが明示されている場合のみ通過可とし、それ以外の削除は ES-02 でエスカレーションする。
6. **承認者の権限と記録先（案B採用）**：`docs/gate-log.md` への追記のみ書き込み可とし、`run_command` は読み取り専用コマンド（`git status`, `git diff`, `git log`, `git rev-parse`, `wc`, `grep`, `find`, `ls`, `shasum` 等）のみに限定する。

---

## 出典一覧

### 材料1（リポジトリ内正本）
- `skills/development/multi-agent-development/SKILL.md`
- `skills/development/teamwork-handover/SKILL.md`
- `agents/pm.md`, `agents/architect.md`, `agents/developer.md`, `agents/qa.md`, `agents/reviewer.md`, `agents/references-orchestration.md`
- `skills/design/frontend-design/SKILL.md`

### 材料2（外部コレクション）
- `wshobson/agents`（MIT License, Copyright (c) 2024 Seth Hobson）
  - `plugins/operating-kit/agents/code-review-preshipment.md`
  - `plugins/review-agent-governance/agents/review-policy-author.md`
  - `plugins/conductor/agents/conductor-validator.md`
  - `plugins/ship-mate/agents/review.md`, `qa.md`, `architect.md`, `implement.md`, `orchestrate.md`
  - `plugins/comprehensive-review/agents/code-reviewer.md`
  - `plugins/agent-teams/agents/team-reviewer.md`
- `VoltAgent/awesome-claude-code-subagents`（MIT License, Copyright (c) 2025 VoltAgent）
  - `categories/04-quality-security/ponder-auditor.md`
  - `categories/04-quality-security/surgeon-reviewer.md`
  - `categories/04-quality-security/compliance-auditor.md`
  - `categories/04-quality-security/code-reviewer.md`
  - `categories/04-quality-security/qa-expert.md`
  - `categories/09-meta-orchestration/context-manager.md`
  - `categories/09-meta-orchestration/error-coordinator.md`

### 材料3（運用者提示シード基準8点）
- 確定済み前提の反映・既決事項の再質問禁止／正本との事実照合／変更範囲遵守／完了条件の検証可能性／数値主張と実物の一致／重大度ルール適用／差し戻し最小単位特定／ライセンス・出典保持