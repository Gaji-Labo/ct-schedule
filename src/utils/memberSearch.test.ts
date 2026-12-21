import { describe, expect, test } from "vitest";
import { matchesMemberQuery, normalizeMemberQuery } from "@/src/utils/memberSearch";

const yamada = { slack_display_name: "Yamada", employee_number: 1003 };

describe("normalizeMemberQuery", () => {
  test("全角を半角に、大文字を小文字にし、前後の空白を落とす", () => {
    expect(normalizeMemberQuery("　ＹＡＭＡ１ ")).toBe("yama1");
  });
});

describe("matchesMemberQuery", () => {
  test("空の検索は全員が当てはまる", () => {
    expect(matchesMemberQuery(yamada, "  ")).toBe(true);
  });

  test("表示名の一部で当てはまる。大文字・小文字と全角・半角は区別しない", () => {
    expect(matchesMemberQuery(yamada, "yama")).toBe(true);
    expect(matchesMemberQuery(yamada, "ＡＤＡ")).toBe(true);
  });

  test("表示名に含まれなければ当てはまらない", () => {
    expect(matchesMemberQuery(yamada, "sato")).toBe(false);
  });

  test("社員番号は全部が一致したときだけ当てはまる", () => {
    expect(matchesMemberQuery(yamada, "1003")).toBe(true);
    expect(matchesMemberQuery(yamada, "１００３")).toBe(true);
    expect(matchesMemberQuery(yamada, "100")).toBe(false);
  });

  test("表示名・社員番号が無くても落ちない", () => {
    expect(matchesMemberQuery({ slack_display_name: undefined, employee_number: undefined }, "a")).toBe(false);
  });
});
