import type { User } from "@/app/actions";

/** 全角・半角と大文字・小文字の違いをならし、前後の空白を落とす */
export function normalizeMemberQuery(query: string): string {
  return query.normalize("NFKC").trim().toLowerCase();
}

/**
 * メンバー一覧の検索に当てはまるか。
 * - 表示名: 一部が当てはまればよい（「yama」で yamada・yamaguchi）
 * - 社員番号: 全部が一致したときだけ（「10」で 1000 番台の全員が当たらないように）
 * - 空の検索は全員が当てはまる
 */
export function matchesMemberQuery(
  member: Pick<User, "slack_display_name" | "employee_number">,
  query: string,
): boolean {
  const q = normalizeMemberQuery(query);
  if (q === "") return true;
  const name = normalizeMemberQuery(member.slack_display_name ?? "");
  if (name.includes(q)) return true;
  return member.employee_number !== undefined && String(member.employee_number) === q;
}
