/**
 * bun run verify:prepare から呼ぶ。依存のインストール（bun install --frozen-lockfile）は package.json 側で先に済ませる。
 */
import { chromium } from "playwright";
import { checkBrowser } from "./check-browser";

const result = await checkBrowser(async () => {
  const browser = await chromium.launch({ headless: true });
  await browser.close();
});

if (!result.ok) {
  console.error(result.message);
  process.exit(1);
}
