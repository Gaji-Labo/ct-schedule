import { format, parse } from "date-fns";

/** 手動で CT をスキップした週。date は "yyyy-MM-dd" */
export type Skip = {
  date: string;
  reason: string | null;
};

export const SKIP_REASON_MAX_LENGTH = 20;

/** 前後の空白を除いて SKIP_REASON_MAX_LENGTH 文字を超えているか（UTF-16 の単位で数える。絵文字は1つで2文字ぶん） */
export function isSkipReasonTooLong(reason: string): boolean {
  return reason.trim().length > SKIP_REASON_MAX_LENGTH;
}

/**
 * 保存する理由にする。前後の空白を除き、空なら null（理由なし）。
 * SKIP_REASON_MAX_LENGTH 文字を超えたらエラー（画面では超えると「スキップする」を押せないので、届くのはおかしな呼び出しだけ）
 */
export function normalizeSkipReason(reason: string): string | null {
  if (isSkipReasonTooLong(reason)) {
    throw new Error(`理由は${SKIP_REASON_MAX_LENGTH}文字以内で入力してください`);
  }
  return reason.trim() || null;
}

/** カードの日付 "2026/12/7(月)" を、スキップの date の形 "2026-12-07" にする */
export function toSkipDate(scheduleDate: string): string {
  const dateString = scheduleDate.replace(/\([^)]*\)/, "");
  return format(parse(dateString, "yyyy/M/d", new Date()), "yyyy-MM-dd");
}

/** "2026/12/7(月)" 形式の日付に当たるスキップを返す。無ければ undefined */
export function findSkip(scheduleDate: string, skips: Skip[]): Skip | undefined {
  const date = toSkipDate(scheduleDate);
  return skips.find((skip) => skip.date === date);
}
