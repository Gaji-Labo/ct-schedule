/**
 * Story のテスト（bun run test:stories）で使う Playwright の Chromium が起動できるかを確かめる。
 * 入っていなければ入れ方を、入っているのに起動しなければその理由を返す。勝手にダウンロードはしない
 * （ダウンロードに人の許可が要る環境があるため。入れるかどうかは実行した人か AI が決める）。
 */

export type BrowserCheck = { ok: true } | { ok: false; reason: "missing" | "launch-failed"; message: string };

/** ブラウザを1回起動して閉じる。失敗したら例外を投げる */
export type LaunchBrowser = () => Promise<void>;

const INSTALL_COMMAND = "bunx playwright install chromium";

export async function checkBrowser(launch: LaunchBrowser): Promise<BrowserCheck> {
  try {
    await launch();
    return { ok: true };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    if (detail.includes("Executable doesn't exist")) {
      return {
        ok: false,
        reason: "missing",
        message: [
          "Story のテスト用のブラウザ（Playwright の Chromium）が入っていません。",
          `\`${INSTALL_COMMAND}\` を実行してから、もう一度実行してください。`,
          "入れられないときは、別のブラウザを指す一時的な設定を作って回さないこと（Skill implement-ui の「5. 検証する」）。",
        ].join("\n"),
      };
    }
    return {
      ok: false,
      reason: "launch-failed",
      message: [
        "Story のテスト用のブラウザ（Playwright の Chromium）を起動できませんでした。",
        `入れ直すときは \`${INSTALL_COMMAND}\`。`,
        "",
        detail.split("\n").slice(0, 5).join("\n"),
      ].join("\n"),
    };
  }
}
