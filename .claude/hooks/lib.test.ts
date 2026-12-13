import { describe, expect, test } from "bun:test";
import { changedSourceFiles, describeStorybookMcp, filesChangedSinceLastLint } from "./lib";

describe("changedSourceFiles", () => {
  test("変更・追加・未追跡の src/ の ts・tsx を選ぶ", () => {
    const porcelain = [
      " M src/app/page.tsx",
      "A  src/utils/date.ts",
      "?? src/app/components/Probe.tsx",
      " M README.md",
      " M scripts/run.ts",
      " M src/app/globals.css",
      "",
    ].join("\0");
    expect(changedSourceFiles(porcelain)).toEqual([
      "src/app/page.tsx",
      "src/utils/date.ts",
      "src/app/components/Probe.tsx",
    ]);
  });

  test("名前を変えたファイルは新しい名前だけを返す", () => {
    const porcelain = ["R  src/app/New.tsx", "src/app/Old.tsx", " M src/app/page.tsx", ""].join("\0");
    expect(changedSourceFiles(porcelain)).toEqual(["src/app/New.tsx", "src/app/page.tsx"]);
  });

  test("変更がなければ空", () => {
    expect(changedSourceFiles("")).toEqual([]);
  });
});

describe("filesChangedSinceLastLint", () => {
  test("まだ lint していないファイルと、中身が変わったファイルを返す", () => {
    const current = { "src/a.tsx": "1", "src/b.tsx": "2", "src/c.tsx": "3" };
    const linted = { "src/a.tsx": "1", "src/b.tsx": "old" };
    expect(filesChangedSinceLastLint(current, linted)).toEqual(["src/b.tsx", "src/c.tsx"]);
  });

  test("前に lint したときから変わっていなければ返さない", () => {
    expect(filesChangedSinceLastLint({ "src/a.tsx": "1" }, { "src/a.tsx": "1" })).toEqual([]);
  });
});

describe("describeStorybookMcp", () => {
  const base = { url: "http://localhost:6006/mcp", projectDir: "/repo/wt" };

  test("このチェックアウトの Storybook で MCP が応答すれば、ToolSearch で読み込んでまず試すよう伝える", () => {
    const text = describeStorybookMcp({ ...base, listenerCwd: "/repo/wt", mcpResponds: true });
    expect(text).toContain("使える");
    expect(text).toContain("まず MCP を試す");
    expect(text).toContain("select:mcp__storybook__docs-list,mcp__storybook__docs-show");
  });

  test("別のチェックアウトの Storybook なら、応答しても使わない", () => {
    const text = describeStorybookMcp({ ...base, listenerCwd: "/repo/main", mcpResponds: true });
    expect(text).toContain("使わない");
    expect(text).toContain("/repo/main");
    expect(text).not.toContain("ToolSearch");
  });

  test("Storybook が起動していなければ、ファイルを読むよう伝える", () => {
    const text = describeStorybookMcp({ ...base, listenerCwd: null, mcpResponds: false });
    expect(text).toContain("Storybook が起動していない");
    expect(text).toContain("rules.md");
  });

  test("このチェックアウトの Storybook でも /mcp が応答しなければ使えない", () => {
    const text = describeStorybookMcp({ ...base, listenerCwd: "/repo/wt", mcpResponds: false });
    expect(text).toContain("/mcp が応答しない");
    expect(text).not.toContain("ToolSearch");
  });
});
