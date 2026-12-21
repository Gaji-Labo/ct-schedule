import { Fragment, type ReactNode } from "react";
import type { User } from "@/app/actions";
import { MemberListItem } from "@/components/MemberListItem";
import { PageSection } from "@/components/PageLayout";
import { Separator } from "@/components/ui/separator";

type Props = {
  /** 見出し。人数は自動で付く（例: 「参加」→「参加（20人）」） */
  label: string;
  /** このグループのメンバー全員。見出しの人数はこの数 */
  members: User[];
  /** 0人のときに出す文言 */
  emptyText: string;
  /**
   * 検索で絞り込んだときに並べるメンバー。渡さなければ members を全員並べる。
   * 絞り込んでも見出しの人数は members のまま（CT組み合わせ表の参加者数と食い違わないように）
   */
  shownMembers?: User[];
  /** 絞り込んで当てはまる人がいないときに出す文言 */
  noMatchText?: string;
  /** 行の右端に置く操作（削除ボタンなど）。ログイン中だけ渡す */
  renderAction?: (member: User) => ReactNode;
};

/**
 * メンバー一覧の1グループ（参加 / 不参加）。見出しに人数を出し、MemberListItem を区切り線つきで並べる。
 * 見出しの人数が、CT組み合わせ表の「CTの参加者：○人」と一致するようにするための部品。
 */
export const MemberGroup = ({
  label,
  members,
  emptyText,
  shownMembers = members,
  noMatchText = "当てはまるメンバーはいません",
  renderAction,
}: Props) => (
  <PageSection title={`${label}（${members.length}人）`}>
    {shownMembers.length === 0 ? (
      <p className="text-sm leading-relaxed text-muted-foreground">
        {members.length === 0 ? emptyText : noMatchText}
      </p>
    ) : (
      // grid-cols-1 (= minmax(0, 1fr)): 長い表示名で列幅が広がり、行が横にはみ出さないようにする
      <div className="grid grid-cols-1 gap-3">
        {shownMembers.map((member) => (
          <Fragment key={member.id}>
            <MemberListItem member={member} action={renderAction?.(member)} />
            <Separator />
          </Fragment>
        ))}
      </div>
    )}
  </PageSection>
);
