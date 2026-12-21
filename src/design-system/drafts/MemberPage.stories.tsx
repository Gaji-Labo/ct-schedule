import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import type { User } from "@/app/actions";
import { MemberGroup } from "@/components/MemberGroup";
import { MemberSearchForm } from "@/components/MemberSearchForm";
import { PageHeader, PageLayout, PageSection } from "@/components/PageLayout";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createMembers } from "@/src/design-system/mocks/ct";
import { matchesMemberQuery } from "@/src/utils/memberSearch";

/**
 * 削除ボタンの代用品。見た目と確認ダイアログは本物 (DeleteMemberDialog) と同じで、
 * 「削除」を押してもデータは消えない (ダイアログが閉じるだけ)。
 */
const DeleteMemberButton = ({ member }: { member: User }) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button variant="ghost" size="icon" aria-label={`${member.slack_display_name} を削除`}>
        <Trash2 />
      </Button>
    </DialogTrigger>
    <DialogContent size="confirm">
      <div className="grid gap-5">
        <DialogHeader>
          <DialogTitle>メンバーを削除</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">{member.slack_display_name} を削除しますか？</div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">キャンセル</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive">削除</Button>
          </DialogClose>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
);

const LONG_NAMES = [
  "yamada-taro-design-and-engineering-team-leader",
  "suzuki_hanako_backend_infra_and_security_working_group",
];

type PageProps = {
  /** 参加者の人数 */
  participants: number;
  /** 不参加の人数 (メンバー = 参加者 + 不参加 = 社員全員) */
  nonParticipants: number;
  /** ログイン中なら各行の右端に削除ボタンが出る (アプリと同じ条件) */
  signedIn: boolean;
  /** 開いたときにすでに確定している検索語 (状態を見せるため。本物は空から始まる) */
  initialQuery: string;
  /** 先頭の2人を長い表示名にする */
  longNames: boolean;
};

/**
 * メンバー一覧ページ（src/app/member/page.tsx）に検索を足した案を、モックデータで再現したもの。
 * 一覧の行 (MemberListItem)・グループ (MemberGroup)・検索 (MemberSearchForm) は本物を使い、
 * ログインボタンと削除ボタンだけ代用品にしている (本物はサーバーアクションで DB に接続するため)。
 */
const MemberPage = ({ participants, nonParticipants, signedIn, initialQuery, longNames }: PageProps) => {
  const [query, setQuery] = useState(initialQuery);
  const members = createMembers(participants, nonParticipants).map((member, i) =>
    longNames && i < LONG_NAMES.length ? { ...member, slack_display_name: LONG_NAMES[i] } : member,
  );
  const shown = members.filter((member) => matchesMemberQuery(member, query));
  const renderAction = signedIn
    ? // 本物は DeleteMemberDialog (アプリではログイン中だけ表示)
      (member: User) => <DeleteMemberButton member={member} />
    : undefined;

  return (
    <PageLayout>
      <PageHeader
        title="メンバー一覧"
        breadcrumb={
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                {/* Storybook 内では「Apps/CTスケジュール/Pages/CT組み合わせ表」へ移動する (本物は next/link で / へ) */}
                <BreadcrumbLink
                  href="/?path=/story/apps-ctスケジュール-pages-ct組み合わせ表--default"
                  target="_top"
                >
                  CT組み合わせ表
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>メンバー一覧</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        }
        // 本物は SigninWithSlackButton / UserDropdown
        actions={signedIn ? null : <Button variant="outline">Sign in with Slack</Button>}
      />
      <PageSection>
        <MemberSearchForm
          query={query}
          resultCount={shown.length}
          onSearch={setQuery}
          onClear={() => setQuery("")}
        />
      </PageSection>
      <MemberGroup
        label="参加"
        members={members.filter((member) => member.participate)}
        shownMembers={shown.filter((member) => member.participate)}
        emptyText="CTに参加しているメンバーはいません"
        renderAction={renderAction}
      />
      <MemberGroup
        label="不参加"
        members={members.filter((member) => !member.participate)}
        shownMembers={shown.filter((member) => !member.participate)}
        emptyText="不参加のメンバーはいません"
        renderAction={renderAction}
      />
    </PageLayout>
  );
};

const meta = {
  title: "Drafts/CTスケジュール/メンバー一覧",
  component: MemberPage,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "本番（https://ct-schedule.vercel.app/member）のメンバー一覧ページに、検索を足した案。CT組み合わせ表の「メンバー一覧を見る」のリンク先。表示名か社員番号で「参加」「不参加」の両方を絞り込む。見出しの「参加（○人）」は絞り込んでも全員の人数のままで、CT組み合わせ表の「CTの参加者：○人」と同じ数。",
      },
    },
  },
  argTypes: {
    participants: { control: { type: "range", min: 0, max: 30, step: 1 } },
    nonParticipants: { control: { type: "range", min: 0, max: 30, step: 1 } },
  },
  args: {
    participants: 20,
    nonParticipants: 15,
    signedIn: true,
    initialQuery: "",
    longNames: false,
  },
  // 引数を変えたら、検索語を initialQuery からやり直す
  render: (args) => <MemberPage key={JSON.stringify(args)} {...args} />,
} satisfies Meta<typeof MemberPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ログイン中・絞り込んでいない。検索欄の下に参加20人・不参加15人が並び、各行の右端に削除ボタンがある */
export const Default: Story = {};

/** 表示名の一部「yama」で絞り込んだ。参加・不参加の両方に当てはまる人がいる。見出しの人数は全員のまま */
export const Searched: Story = {
  args: { initialQuery: "yama" },
};

/** 社員番号「1003」で絞り込んだ。参加に1人だけ当てはまり、不参加は「当てはまるメンバーはいません」 */
export const SearchedByEmployeeNumber: Story = {
  args: { initialQuery: "1003" },
};

/** 絞り込んで、誰も当てはまらない */
export const NoMatch: Story = {
  args: { initialQuery: "zzz" },
};

/** ログインしていない状態（削除ボタンは出ない。検索はできる） */
export const SignedOut: Story = {
  args: { signedIn: false },
};

/** メンバーが少ない */
export const FewMembers: Story = {
  args: { participants: 2, nonParticipants: 1 },
};

/** 全員が参加している（不参加は0人）。絞り込んでも「不参加のメンバーはいません」のまま */
export const AllParticipating: Story = {
  args: { nonParticipants: 0, initialQuery: "yama" },
};

/** 表示名が長い */
export const LongNames: Story = {
  args: { longNames: true },
};

export const ShouldFilterAndClear: Story = {
  name: "検索で絞り込み、見出しの人数は変わらず、「検索をやめる」で全員に戻る",
  tags: ["!dev", "!autodocs"],
  play: async ({ canvas, step }) => {
    await step("「yama」で検索する", async () => {
      await userEvent.type(canvas.getByLabelText("メンバーを検索"), "yama{Enter}");
      await waitFor(() =>
        expect(canvas.getByRole("status")).toHaveTextContent("「yama」に当てはまるメンバー：5人"),
      );
    });
    await step("当てはまる人だけが並び、見出しの人数は全員のまま", async () => {
      await expect(canvas.getByRole("heading", { name: "参加（20人）" })).toBeVisible();
      await expect(canvas.getAllByText("yamada")).toHaveLength(2);
      await expect(canvas.queryByText("sato")).toBeNull();
    });
    await step("「検索をやめる」で全員に戻る", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "検索をやめる" }));
      await expect(canvas.getAllByText("sato")).toHaveLength(2);
      await expect(canvas.getByLabelText("メンバーを検索")).toHaveValue("");
    });
  },
};
