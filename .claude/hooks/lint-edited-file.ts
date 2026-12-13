// PostToolUse hook（Edit / Write）。変えたファイルだけに eslint を当て、error があれば exit 2 でエージェントに返す。
// warn は返さない（eslint.config.mjs の既知の違反を、触るたびに返さないため）
// lint したときの中身を記録し、あとの Bash の hook（lint-changed-files.ts）が同じ違反をもう一度返さないようにする
import { existsSync } from "node:fs";
import { eslintErrors, hashFile, recordLintedHashes, toProjectPath } from "./lint";

const LINTABLE = /\.(js|jsx|ts|tsx|mjs|cjs)$/;

const input = await Bun.stdin.json();
const filePath: unknown = input?.tool_input?.file_path;

if (typeof filePath !== "string" || !LINTABLE.test(filePath) || !existsSync(filePath)) {
  process.exit(0);
}

const errors = eslintErrors([filePath]);
if (typeof input.session_id === "string") {
  recordLintedHashes(input.session_id, { [toProjectPath(filePath)]: hashFile(filePath) });
}

if (errors !== null) {
  process.stderr.write(errors);
  process.exit(2);
}
