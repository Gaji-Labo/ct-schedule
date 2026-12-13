// hook の判定ロジック（副作用なし）。テストは lib.test.ts

const LINTED_BY_DESIGN_SYSTEM = /^src\/.+\.(ts|tsx)$/;

/**
 * `git status --porcelain -z -uall` の出力から、変更・追加された src/ の ts・tsx を選ぶ。
 * 名前を変えたファイル（R・C）は新しい名前だけを返す。消えたファイルは呼ぶ側で除く
 */
export function changedSourceFiles(porcelainZ: string): string[] {
  const entries = porcelainZ.split("\0").filter(Boolean);
  const files: string[] = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const status = entry.slice(0, 2);
    const path = entry.slice(3);
    // -z では、名前の変更・コピーのあとに元の名前が別の要素として続く
    if (status[0] === "R" || status[0] === "C") i++;
    if (LINTED_BY_DESIGN_SYSTEM.test(path)) files.push(path);
  }
  return files;
}

/** 前に lint したときから中身が変わったファイルだけを返す（同じ違反をくり返し返さないため） */
export function filesChangedSinceLastLint(
  currentHashes: Record<string, string>,
  lintedHashes: Record<string, string>,
): string[] {
  return Object.keys(currentHashes).filter((file) => currentHashes[file] !== lintedHashes[file]);
}

export type StorybookMcpStatus = {
  url: string;
  projectDir: string;
  /** MCP の URL のポートで待ち受けているプロセスの作業ディレクトリ。誰もいないか、調べられなければ null */
  listenerCwd: string | null;
  /** /mcp に initialize を送って 200 が返ったか */
  mcpResponds: boolean;
};

const READ_FILES = "部品の情報は、docs/design/rules.md の表から部品の Story・ガイドラインの MDX を読んで引く。";

/** SessionStart でエージェントに伝える、Storybook MCP を使えるかどうかの説明 */
export function describeStorybookMcp(status: StorybookMcpStatus): string {
  const { url, projectDir, listenerCwd, mcpResponds } = status;
  const head = `Storybook MCP（${url}）:`;

  if (listenerCwd !== null && listenerCwd !== projectDir) {
    return `${head} 使わない。このポートの Storybook は別のチェックアウト（${listenerCwd}）のもので、この作業のファイルと中身が違うおそれがある。${READ_FILES}`;
  }
  if (!mcpResponds) {
    const reason = listenerCwd === null ? "Storybook が起動していない" : "Storybook は起動しているが、/mcp が応答しない";
    return `${head} 使えない（${reason}）。${READ_FILES}`;
  }
  return [
    `${head} 使える（このチェックアウトの Storybook）。`,
    "部品を探す・選ぶ・新しく作る前には、まず MCP を試す。MCP のツールは遅延読み込みなので、先に ToolSearch で `select:mcp__storybook__docs-list,mcp__storybook__docs-show` を読み込み、`docs-list` で部品を探して `docs-show` で引く。",
    "呼べなかったときは、ファイルを読む手順に戻る。MCP に出ないもの（variant・size の使い分け、import 元、cva の Props）は、CLAUDE.md「Storybook MCP」のとおりファイルで確かめる。",
  ].join("\n");
}
