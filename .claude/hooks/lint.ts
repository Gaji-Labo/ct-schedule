// lint の hook（Edit・Write 用と Bash 用）が共有する、eslint の実行と「前に lint したときの中身」の記録
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, relative } from "node:path";

export const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

/** プロジェクトからの相対パスにそろえる（Edit・Write は絶対パス、git status は相対パスで渡すため） */
export function toProjectPath(file: string): string {
  return isAbsolute(file) ? relative(projectDir, file) : file;
}

export function hashFile(file: string): string {
  return Bun.hash(readFileSync(file)).toString();
}

// 記録は worktree ごとの git のフォルダに、セッションごとに置く（作業ツリーを汚さないため）
function statePath(sessionId: string): string {
  const result = Bun.spawnSync(["git", "rev-parse", "--path-format=absolute", "--git-path", `claude-lint/${sessionId}.json`], {
    cwd: projectDir,
  });
  return result.stdout.toString().trim();
}

export function readLintedHashes(sessionId: string): Record<string, string> {
  const path = statePath(sessionId);
  return path && existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
}

export function recordLintedHashes(sessionId: string, hashes: Record<string, string>): void {
  const path = statePath(sessionId);
  if (!path) return;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify({ ...readLintedHashes(sessionId), ...hashes }));
}

/** eslint の error だけを見る（warn は既知の違反なので返さない）。error があれば、その出力を返す */
export function eslintErrors(files: string[]): string | null {
  const result = Bun.spawnSync(["bunx", "eslint", "--quiet", "--no-warn-ignored", ...files], { cwd: projectDir });
  if (result.exitCode === 0) return null;
  return result.stdout.toString() + result.stderr.toString();
}
