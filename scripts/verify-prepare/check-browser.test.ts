import { describe, expect, test } from "vitest";
import { checkBrowser } from "./check-browser";

describe("checkBrowser", () => {
  test("起動できれば ok", async () => {
    expect(await checkBrowser(async () => {})).toEqual({ ok: true });
  });

  test("ブラウザが入っていなければ missing で、入れ方を示す", async () => {
    const result = await checkBrowser(async () => {
      throw new Error(
        "browserType.launch: Executable doesn't exist at /Users/x/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-mac/headless_shell",
      );
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("missing");
    expect(result.message).toContain("bunx playwright install chromium");
    expect(result.message).toContain("一時的な設定を作って回さない");
  });

  test("入っていても起動できなければ launch-failed で、元のエラーを添える", async () => {
    const result = await checkBrowser(async () => {
      throw new Error("browserType.launch: Target page, context or browser has been closed");
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("launch-failed");
    expect(result.message).toContain("Target page, context or browser has been closed");
  });

  test("Error 以外が投げられても落ちない", async () => {
    const result = await checkBrowser(async () => {
      throw "boom";
    });
    expect(result).toMatchObject({ ok: false, reason: "launch-failed" });
  });
});
