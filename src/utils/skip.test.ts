import { describe, expect, test } from "vitest";
import { findSkip, isSkipReasonTooLong, normalizeSkipReason, toSkipDate } from "@/src/utils/skip";

describe("toSkipDate", () => {
  test("カードの日付を yyyy-MM-dd にする", () => {
    expect(toSkipDate("2026/12/7(月)")).toBe("2026-12-07");
  });
});

describe("findSkip", () => {
  const skips = [{ date: "2026-12-07", reason: "定例延長" }];

  test("同じ日のスキップを返す", () => {
    expect(findSkip("2026/12/7(月)", skips)).toEqual(skips[0]);
  });

  test("無ければ undefined", () => {
    expect(findSkip("2026/12/14(月)", skips)).toBeUndefined();
  });
});

describe("normalizeSkipReason", () => {
  test("20文字ちょうどはそのまま", () => {
    const reason = "あ".repeat(20);
    expect(normalizeSkipReason(reason)).toBe(reason);
  });

  test("21文字はエラー", () => {
    expect(() => normalizeSkipReason("あ".repeat(21))).toThrow("理由は20文字以内");
  });

  test("前後の空白は除いてから数える", () => {
    const reason = "あ".repeat(20);
    expect(normalizeSkipReason(`  ${reason}  `)).toBe(reason);
  });

  test("空・空白だけなら理由なし (null)", () => {
    expect(normalizeSkipReason("")).toBeNull();
    expect(normalizeSkipReason("   ")).toBeNull();
  });
});

describe("isSkipReasonTooLong", () => {
  test("前後の空白を除いて20文字までなら false", () => {
    expect(isSkipReasonTooLong(` ${"あ".repeat(20)} `)).toBe(false);
  });

  test("21文字なら true", () => {
    expect(isSkipReasonTooLong("あ".repeat(21))).toBe(true);
  });
});
