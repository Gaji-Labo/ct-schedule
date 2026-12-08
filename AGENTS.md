# AGENTS.md

このリポジトリで作業するエージェントが、いつも守ることのまとめ。ここには常に効かせることだけを置き、細部はリンク先にある。

## 土台のルール

UI（画面・部品・スタイル・Story）を書くときは、頼まれていなくても次を守る。値や名前は書いていないので、リンク先の正本で確かめる。

- 色は意味のトークンだけを使う。パレット色や色の任意値を書かない（[Colors.mdx「使い方のルール」](src/design-system/foundations/Colors.mdx)）
- 余白は決まったスケールから選ぶ。任意値を書かない（[Layout.mdx「Spacing」](src/design-system/foundations/Layout.mdx)）
- 文字のサイズと行間は決まった組み合わせから選ぶ。字間・行間を詰めない（[Typography.mdx「サイズと行間」](src/design-system/foundations/Typography.mdx)）
- カード・ボタン・入力欄などの面に影を付けない。階層は枠線で表す（[Elevation.mdx](src/design-system/foundations/Elevation.mdx)）
- 共通部品を使う。独自のカード・ラベル・ボタンを作らず、見た目は variant で選ぶ（[Introduction.mdx「基本ルール」](src/design-system/foundations/Introduction.mdx)、部品の一覧は [rules.md「コンポーネント」](docs/design/rules.md)）
- `<main>` の余白・最大幅・間隔を画面に書かない。ページは決まった骨組みで組む（[Layout.mdx「ページの骨組み」](src/design-system/foundations/Layout.mdx)）
- アイコンだけのボタン・リンクには、アクセシブルな名前を付ける（[button.stories.tsx の size の選び方](src/app/components/ui/button.stories.tsx)、[rules.md「アクセシビリティ」](docs/design/rules.md)）

ルールの全体と禁止事項の一覧は [docs/design/rules.md](docs/design/rules.md)（索引）にある。

## 部品の情報を引く場所

部品の細部は、使うときに引く。

- Storybook を起動していれば、Storybook MCP（`docs-list`・`docs-show`）
- ファイル: 部品の Story・ガイドラインの MDX・`src/design-system/tokens.ts`。どれを読むかは [rules.md](docs/design/rules.md) の表

MCP に出ないものと、ファイルで確かめることは [CLAUDE.md「Storybook MCP」](CLAUDE.md)。

## 任せる範囲

どの操作をどこまで任せるか（信頼レベル）と、人が決めること（Human Gate）は [workflow.md「任せる範囲」](docs/design/workflow.md#任せる範囲)。

## 変更後の確認

コードやテストを変更したら、作業を終える前に`bun run check:feedback`を実行する。失敗したら診断を読んで直し、成功するまで再実行する。assuranceのテストや、影響を判断できない変更では`bun run check`も実行する。`check:feedback`の成功を全体checkの成功として報告しない。
