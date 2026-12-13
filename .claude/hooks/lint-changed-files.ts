// PostToolUse hook（Bash）。Bash の中でファイルを書き換えたとき（python・cat >・sed -i など）にも lint を当てる。
// auto モードでは Bash でファイルを書き換えることが多く、Edit / Write の hook だけでは動かないため
// git status で変わっている src/ の ts・tsx のうち、前に lint したときから中身が変わったものだけに eslint を当てる
import { existsSync } from "node:fs";
import { changedSourceFiles, filesChangedSinceLastLint } from "./lib";
import { eslintErrors, hashFile, projectDir, readLintedHashes, recordLintedHashes } from "./lint";

const input = await Bun.stdin.json();
const sessionId: unknown = input?.session_id;
if (typeof sessionId !== "string") process.exit(0);

const status = Bun.spawnSync(["git", "status", "--porcelain", "-z", "-uall"], { cwd: projectDir });
if (status.exitCode !== 0) process.exit(0);

const currentHashes: Record<string, string> = {};
for (const file of changedSourceFiles(status.stdout.toString())) {
  if (existsSync(`${projectDir}/${file}`)) currentHashes[file] = hashFile(`${projectDir}/${file}`);
}

const files = filesChangedSinceLastLint(currentHashes, readLintedHashes(sessionId));
if (files.length === 0) process.exit(0);

const errors = eslintErrors(files);
recordLintedHashes(sessionId, Object.fromEntries(files.map((file) => [file, currentHashes[file]])));

if (errors !== null) {
  process.stderr.write(`Bash で変わったファイルに、デザインシステムのルールの違反がある。直すこと:\n${errors}`);
  process.exit(2);
}
