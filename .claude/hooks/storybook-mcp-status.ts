// SessionStart hook。Storybook MCP を使えるかを調べて、使い方と一緒にエージェントに伝える。
// MCP のツールは遅延読み込みで、つながっていても手順に書くだけでは呼ばれなかったため（#159 の測定）
// 6006 番は別のチェックアウトの Storybook が使っていることがあるので、待ち受けているプロセスの作業ディレクトリも確かめる
import { readFileSync, realpathSync } from "node:fs";
import { describeStorybookMcp } from "./lib";

const projectDir = realpathSync(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());

// 測定のように --mcp-config で別のポートを渡すときは、STORYBOOK_MCP_URL で同じ URL を渡す
function mcpUrl(): string {
  if (process.env.STORYBOOK_MCP_URL) return process.env.STORYBOOK_MCP_URL;
  const config = JSON.parse(readFileSync(`${projectDir}/.mcp.json`, "utf8"));
  return config.mcpServers.storybook.url;
}

function listenerCwd(port: string): string | null {
  const pid = Bun.spawnSync(["lsof", "-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"]).stdout.toString().trim().split("\n")[0];
  if (!pid) return null;
  const cwd = Bun.spawnSync(["lsof", "-a", "-p", pid, "-d", "cwd", "-Fn"]).stdout.toString().match(/^n(.+)$/m)?.[1];
  return cwd ? realpathSync(cwd) : null;
}

async function mcpResponds(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "session-start", version: "0" } },
      }),
      signal: AbortSignal.timeout(3000),
    });
    await response.body?.cancel();
    return response.status === 200;
  } catch {
    return false;
  }
}

const url = mcpUrl();
const port = new URL(url).port || "80";
const additionalContext = describeStorybookMcp({
  url,
  projectDir,
  listenerCwd: listenerCwd(port),
  mcpResponds: await mcpResponds(url),
});

console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext } }));
