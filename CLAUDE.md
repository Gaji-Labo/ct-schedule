@AGENTS.md
# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Gaji-Labo の社内アプリ向けデザインシステム。トークン・コンポーネント・ルール・Storybook と、AI が画面を実装するための手順（Skill）と検証の仕組みをまとめている。

このリポジトリには、デザインシステムを使って作った最初のアプリ **CT スケジュール**（チーム内で2人1組のコミュニケーションタイムを組み合わせるアプリ）も同居している。CT スケジュールはデザインシステムの成果物の1つという位置づけで、将来は別のリポジトリに分ける可能性がある。

| 触るもの | 読むもの |
| --- | --- |
| UI（画面・コンポーネント・スタイル・Story・トークン） | 下の「UI Implementation」 |
| CT スケジュールのアプリのコード（データ・認証・ペアリング・cron） | [docs/apps/ct-schedule.md](./docs/apps/ct-schedule.md) |

**注意**: CT スケジュールの `PROJECT_START_DATE`（`src/utils/member.ts`）は変更厳禁（ペアの整合性が崩れる）。

## UI Implementation

**UI（画面・コンポーネント・スタイル）を実装・変更する前に、`docs/design/` の該当ファイルと、そこからリンクされている Storybook のドキュメント（`src/design-system/` の MDX・各部品の Story）を読むこと。** 常に守る土台のルールは AGENTS.md「土台のルール」にある。ルールの本文は Storybook 側にあり、`docs/design/rules.md` はその索引。

画面を作る・直す依頼は、Skill の名前がなくても Skill `implement-ui` の手順から始める。要件の聞き取り（`screen-brief`）と、決めたことの書き戻し（`reflect-decisions`）は `implement-ui` の中から呼ぶ。

| 知りたいこと | ファイル |
| --- | --- |
| 色・余白・文字・使う部品・禁止事項 | [docs/design/rules.md](./docs/design/rules.md)（索引。本文は Storybook の MDX・Story） |
| 画面の目的・見せ方の判断材料（社内アプリ共通の文脈と原則） | [docs/design/principles.md](./docs/design/principles.md) |
| アプリ固有の目的・画面・利用シーン・部品・Story で用意する状態 | [docs/design/apps/](./docs/design/apps/)（CT スケジュールは [ct-schedule.md](./docs/design/apps/ct-schedule.md)） |
| 画面ごとの要件（表示と操作・状態・文言・未決のこと） | `docs/design/apps/<アプリ名>/screens/`（アプリの md の「主な画面」からリンク）。ないときは Skill `screen-brief`（`/screen-brief`）で作る |
| 実装の手順・検証 | Skill `implement-ui`（[.claude/skills/implement-ui/SKILL.md](./.claude/skills/implement-ui/SKILL.md)、`/implement-ui`） |
| 確認で決めたことの戻し方 | Skill `reflect-decisions`（`/reflect-decisions`） |
| 仕組みの全体像・どこに何を書くか・フィードバックの戻し先 | [docs/design/workflow.md](./docs/design/workflow.md) |

### Storybook MCP

Storybook を起動している間（`bun run storybook`、6006 番）は、`.mcp.json` の MCP サーバー `storybook` から部品の仕様を引ける。部品の一覧と Props は、Storybook の部品マニフェスト（`/manifests/components.json`。画面の Story は載せていない）から出ている。

使えるかどうかは、セッションの始めに hook（`.claude/hooks/storybook-mcp-status.ts`）が伝える。`/mcp` が応答するかと、そのポートの Storybook がこのチェックアウトのものかを確かめている（6006 番は別のチェックアウトの Storybook が使っていることがある）。「使える」と伝えられたら、部品を探す・選ぶときはファイルより先に MCP を試す。ツールは遅延読み込みなので、ToolSearch で `select:mcp__storybook__docs-list,mcp__storybook__docs-show` を読み込んでから呼ぶ。別のポートの MCP を `--mcp-config` で渡すときは、環境変数 `STORYBOOK_MCP_URL` にも同じ URL を入れる。

- `docs-list`: 部品と Foundations の MDX の一覧と ID
- `docs-show`: 部品の Story のコード・Props と、ガイドラインの MDX（OK / NG）。Foundations の MDX も ID で引ける

MCP だけには頼らず、次はファイルで確かめる（MCP サーバーは「ソースから答えない」と指示するが、このリポジトリではこちらを優先する）。

- **variant・size の使い分け**: 正本の Story の `parameters.docs.description` と、`argTypes` の説明は MCP に出ない（部品の説明に出るのは `meta` の上の JSDoc コメントだけ）。部品の Story ファイルを読む
- **import 元**: 例の `from 'ct-schedule'` は実在しない。既存のコードに合わせる（例: `@/components/ui/button`）
- **Props**: `Button` の `variant`・`size` のように、cva で作った Props は出ない。部品のファイルを読む
- Storybook が起動していないときは、`docs/design/rules.md` の表からファイルを読む

## Development Commands

```bash
# Storybook（デザインシステムのカタログ）
bun run storybook

# lint → test → Story のテスト → Storybook ビルド（UI を変えたら通す）
bun run verify:ui

# 全 Story を描画し、play 関数と a11y チェック（axe、WCAG 2.2 AA）を当てる（@storybook/addon-vitest、vitest.config.mts）
bun run test:stories

# Lint実行
bun run lint

# テスト実行（bun組み込みテストランナーを使用）
# ※ ユニットテストは bun test。vitest は Story のテスト（bun run test:stories）専用
# ※ bun test は隠しフォルダ (.claude/) を探さないので、Skill のテストも含めて回すときは test:unit
bun run test:unit

# 共有リポジトリを implement-ui-reports/ に取ってきて最新にする。ためたレポートを読む前に実行する
bun run report:pull

# CT スケジュールの開発サーバー起動・ビルド
bun dev
bun run build
```

### 変更後に回すもの

| 変えたもの | 回すもの |
| --- | --- |
| コード・テスト（何を変えても） | `bun run check:feedback`（lint・型検査・関連テスト。AGENTS.md「変更後の確認」） |
| UI（画面・部品・スタイル・Story・トークン・MDX） | 上に加えて `bun run verify:ui`（Story のテストと a11y チェック、Storybook のビルド。型検査は入っていない） |

編集の直後には、`.claude/settings.json` の hook がそのファイルに eslint を当て、error を返す。hook が通っても上の2つは省かない。

- ファイルは Edit・Write で書き換える。python・`cat >`・`sed -i` などで書き換えない
- Bash のあとにも hook（`.claude/hooks/lint-changed-files.ts`）が、`git status` で変わっている `src/` の ts・tsx のうち、前に lint したときから中身が変わったものに eslint を当てる

## Directory Structure

デザインシステムとアプリのファイルは、今は同じ `src/` の中に混ざっている。分けるときの目安として、どちらに属するかで分けて書く。

### デザインシステム

```
src/
├── app/
│   ├── globals.css             # デザイントークン (CSS 変数、ライト/ダーク)
│   └── components/
│       ├── ui/                 # shadcn/ui ベースの汎用部品。*.stories.tsx は Storybook の「UI/」
│       ├── SiteHeader.tsx / Header.tsx / GajiLaboLogo.tsx  # 社内アプリ共通のヘッダー・ロゴ (Storybook の「UI/」)
│       └── UserAvatar.tsx / UserDropdown.tsx               # Slack ユーザーの表示
├── design-system/              # Storybook にだけ載るもの (アプリ本体からは使わない)
│   ├── tokens.ts               # トークンの用途カタログ (Foundations と AI の参照元)
│   ├── foundations/            # Storybook の「Foundations/」: Introduction・Colors・Typography・Layout・Logo
│   ├── guidelines/             # 各部品の「ガイドライン」ページ (組み合わせ方の OK / NG)。UI/<部品> の下に出る
│   ├── pages/                  # Storybook の「Apps/<アプリ名>/Pages/」: 画面全体をモックデータで再現した Story (人が確定させた正式な画面)
│   ├── drafts/                 # Storybook の「Drafts/<アプリ名>/」: 確認待ちの画面。確定したら pages/ へ移す。main には残さない
│   └── mocks/                  # Story 用のモックデータ・代用品
├── lib/
│   └── utils.ts                # shadcn/ui utilities (cn関数など)
tailwind.config.ts              # トークンを Tailwind のクラスに対応づける
docs/design/                    # UI 実装のルール・文脈 (上の「UI Implementation」参照)
eslint/design-system-plugin.mjs # design-system/* lint ルール (+ テスト)
.storybook/                     # Storybook 設定。Story と MDX をまとめて1つの Storybook にする
wrangler.jsonc                  # Storybook の静的ビルドを Cloudflare Workers に配信する
.claude/skills/
├── implement-ui/               # Skill implement-ui (/implement-ui): UI 実装の手順・検証・報告
│   ├── report.ts               # bun run report:ui。作業レポートを .implement-ui/report.html に出す (git 管理外)
│   └── share.ts / share-lib.ts # bun run report:share。レポートと確認の結果 (review.json) を implement-ui-reports/ に書いて main に push する
├── screen-brief/               # Skill screen-brief (/screen-brief): 画面を作る前に要件を聞き取り、docs/design/apps/<アプリ名>/screens/ に書く (試作)
├── reflect-decisions/          # Skill reflect-decisions (/reflect-decisions): 確認で決めたことを、承認を取ってから要件ファイル・アプリの md・ルール資料に書き足す (試作)
└── worktree/                   # git worktree の操作
implement-ui-reports/           # 共有リポジトリ Gaji-Labo/implement-ui-reports の clone (git 管理外)。report:share / report:pull が作る
```

### CT スケジュール（アプリ）

ディレクトリ構成・アーキテクチャ・DB・環境変数は [docs/apps/ct-schedule.md](./docs/apps/ct-schedule.md) にある。デザインシステム側にある CT 固有のものは次のとおり。

- `src/app/components/` のアプリ固有部品（`CTScheduleCard` / `CTScheduleCarousel` / `MemberListItem` など）。Storybook の「Apps/CTスケジュール/Components/」
- `src/design-system/pages/` の2画面（Storybook の「Apps/CTスケジュール/Pages/」）と `src/design-system/mocks/ct.ts`
- トークン `status-holiday` / `status-rest` / `highlight-current`（`globals.css` などに共通トークンと並べて定義している）
- [docs/design/apps/ct-schedule.md](./docs/design/apps/ct-schedule.md)

## Testing

- **Test Runner**: `bun test`（bun組み込みテストランナー）
  - `bun run test`（vitest）はユニットテストには使わない。vitest は Story のテスト（`bun run test:stories`）だけを回す設定になっている
- **Test Files**: `*.test.ts`形式
- デザインシステム側は lint ルールのテスト（`eslint/design-system-plugin.test.ts`）と、レポートの送り方のテスト（`.claude/skills/implement-ui/share-lib.test.ts`。`bun test` だけでは拾われないので `bun run test:unit` で回す）、hook の判定のテスト（`.claude/hooks/lib.test.ts`。同じく `test:unit`）。CT スケジュール側は `src/utils/` のビジネスロジック
