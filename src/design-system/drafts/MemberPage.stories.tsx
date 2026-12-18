import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Search, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, userEvent, within } from "storybook/test";
import { MemberGroup } from "@/components/MemberGroup";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createMembers } from "@/src/design-system/mocks/ct";
import type { User } from "@/app/actions";

/**
 * 削除ボタンの代用品。見た目と確認ダイアログは本物 (DeleteMemberDialog) と同じで、
 * 「削除」を押してもデータは消えない (ダイアログが閉じるだけ)。
 */
const DeleteMemberButton = ({ member }: { member: User }) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`${member.slack_display_name} を削除`}
      >
        <Trash2 />
      </Button>
    </DialogTrigger>
    <DialogContent size="confirm">
      <div className="grid gap-5">
        <DialogHeader>
          <DialogTitle>メンバーを削除</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            {member.slack_display_name} を削除しますか？
          </div>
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

/** Slack の表示名（大文字・小文字を区別しない）か社員番号に、検索語を含むか */
const matches = (member: User, query: string) => {
  const q = query.toLowerCase();
  return (
    (member.slack_display_name ?? "").toLowerCase().includes(q) ||
    String(member.employee_number).includes(q)
  );
};

type PageProps = {
  /** 参加者の人数 */
  participants: number;
  /** 不参加の人数 (メンバー = 参加者 + 不参加 = 社員全員) */
  nonParticipants: number;
  /** ログイン中なら各行の右端に削除ボタンが出る (アプリと同じ条件) */
  signedIn: boolean;
};

/** 検索語を URL に残す。検索語が空なら ?q= を消す */
const memberUrl = (query: string) =>
  query ? `/member?q=${encodeURIComponent(query)}` : "/member";

/**
 * メンバー一覧ページ（src/app/member/page.tsx）に検索を足した案を、モックデータで再現したもの。
 * 一覧の行 (MemberListItem / MemberGroup) は本物を使い、ログインボタンと削除ボタンだけ代用品にしている
 * (本物はサーバーアクションで DB に接続するため)。
 */
const MemberPage = ({ participants, nonParticipants, signedIn }: PageProps) => {
  const members = createMembers(participants, nonParticipants);
  const inputId = useId();
  const hintId = useId();
  const router = useRouter();
  // 確定した検索語は URL の ?q= に残す (再読み込み・リンクの共有・戻るでも同じ絞り込みになる)
  const initialQuery = (useSearchParams()?.get("q") ?? "").trim();
  // input: 入力欄の文字。query: Enter か「検索」で確定した検索語 (入力のたびには絞り込まない。UI/Input「ガイドライン」)
  // 本物は URL (useSearchParams) をそのまま query にする。Storybook では router.replace が記録だけされて
  // URL が変わらないので、画面の中でも query を持っている
  const [input, setInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const applyQuery = (next: string) => {
    setQuery(next);
    // push ではなく replace: 検索のたびに履歴を増やさない。scroll: false で一覧の位置を保つ
    router.replace(memberUrl(next), { scroll: false });
  };

  const renderAction = signedIn
    ? // 本物は DeleteMemberDialog (アプリではログイン中だけ表示)
      (member: User) => <DeleteMemberButton member={member} />
    : undefined;

  const allParticipants = members.filter((member) => member.participate);
  const allNonParticipants = members.filter((member) => !member.participate);
  const filter = (list: User[]) => (query ? list.filter((member) => matches(member, query)) : list);
  const shownParticipants = filter(allParticipants);
  const shownNonParticipants = filter(allNonParticipants);
  const noMatchText = `「${query}」に当てはまるメンバーはいません`;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    applyQuery(input.trim());
  };
  const clear = () => {
    setInput("");
    applyQuery("");
  };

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
        <form role="search" onSubmit={submit} className="grid gap-2 md:max-w-md">
          <Label htmlFor={inputId}>メンバーを検索</Label>
          <div className="flex items-center gap-2">
            <Input
              id={inputId}
              type="search"
              placeholder="例: yamada、1005"
              aria-describedby={hintId}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                // 入力を消したら (× ボタンを含む)、確定を待たずにすべてのメンバーの表示に戻す
                if (event.target.value === "" && query) applyQuery("");
              }}
            />
            <Button type="submit" variant="outline">
              <Search />
              検索
            </Button>
          </div>
          <p id={hintId} className="text-sm leading-relaxed text-muted-foreground">
            Slack の表示名か社員番号で探せます
          </p>
        </form>
        {/* 絞り込みの結果を読み上げでも伝えるため、role="status" の領域は常に置いておく */}
        <div role="status" className="flex flex-wrap items-center gap-2">
          {query && (
            <>
              <p className="text-sm leading-relaxed">
                「{query}」に当てはまるメンバー：
                {shownParticipants.length + shownNonParticipants.length}人
              </p>
              <Button variant="ghost" size="sm" onClick={clear}>
                検索をクリア
              </Button>
            </>
          )}
        </div>
      </PageSection>
      <MemberGroup
        label="参加"
        members={shownParticipants}
        count={allParticipants.length}
        emptyText={query ? noMatchText : "CTに参加しているメンバーはいません"}
        renderAction={renderAction}
      />
      <MemberGroup
        label="不参加"
        members={shownNonParticipants}
        count={allNonParticipants.length}
        emptyText={query ? noMatchText : "不参加のメンバーはいません"}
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
    // next/navigation を App Router の代用品にする。Story ごとに navigation.query で ?q= を渡す
    nextjs: { appDirectory: true, navigation: { pathname: "/member", query: {} } },
    docs: {
      description: {
        component: [
          "本番（https://ct-schedule.vercel.app/member）のメンバー一覧ページに、検索を足した案（確認待ち）。CT組み合わせ表の「メンバー一覧を見る」のリンク先。",
          "",
          "- Slack の表示名か社員番号の一部を入れ、Enter か「検索」で確定すると、「参加」「不参加」の両方がその文字を含むメンバーに絞り込まれる",
          "- 見出しの「参加（○人）」「不参加（○人）」は絞り込んでも全体の人数のまま（CT組み合わせ表の「CTの参加者：○人」と一致させるため）。当てはまった人数は検索欄の下に出す",
          "- 入力を消すか「検索をクリア」で、すべてのメンバーの表示に戻る",
          "- 確定した検索語は URL の `?q=` に残す（`router.replace`。再読み込みやリンクの共有でも同じ絞り込みになる）。Storybook では URL は変わらず、Actions パネルに `replace` の呼び出しが記録される。開いた時点の検索語は Story の `parameters.nextjs.navigation.query` で渡す",
          "- 要件: docs/design/apps/ct-schedule/screens/member.md",
        ].join("\n"),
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
  },
} satisfies Meta<typeof MemberPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ログイン中・絞り込む前。検索欄の下に全員が並び、各行の右端に削除ボタンがある */
export const Default: Story = {};

/** 表示名で絞り込んで開いた（URL が /member?q=yama）。見出しの人数は全体（参加 20人・不参加 15人）のまま */
export const Searched: Story = {
  parameters: { nextjs: { navigation: { query: { q: "yama" } } } },
};

/** 社員番号で絞り込んでいる（1人だけ当てはまる） */
export const SearchedByEmployeeNumber: Story = {
  parameters: { nextjs: { navigation: { query: { q: "1005" } } } },
};

/** 当てはまるメンバーがいない。両方のグループに「当てはまるメンバーはいません」が出る */
export const NoMatch: Story = {
  parameters: { nextjs: { navigation: { query: { q: "hasegawa-takahiro-designteam" } } } },
};

/** 不参加のメンバーにだけ当てはまる。「参加」には「当てはまるメンバーはいません」が出て、見出しは 20人のまま */
export const MatchInOneGroup: Story = {
  parameters: { nextjs: { navigation: { query: { q: "1030" } } } },
};

/** ログインしていない状態（削除ボタンは出ない。検索は使える） */
export const SignedOut: Story = {
  args: { signedIn: false },
};

/** メンバーが少ない */
export const FewMembers: Story = {
  args: { participants: 2, nonParticipants: 1 },
};

/** 全員が参加している（不参加は0人） */
export const AllParticipating: Story = {
  args: { nonParticipants: 0 },
};

export const ShouldFilterOnSubmit: Story = {
  name: "Enter で確定すると絞り込まれ、見出しの人数は変わらない",
  tags: ["!dev", "!autodocs"],
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("メンバーを検索");

    await step("入力しただけでは絞り込まない", async () => {
      await userEvent.type(input, "yama");
      await expect(canvas.queryByText(/に当てはまるメンバー：/)).toBeNull();
      await expect(canvas.getAllByText("sato").length).toBeGreaterThan(0);
    });

    await step("Enter で確定すると、当てはまるメンバーだけが残る", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(await canvas.findByText(/「yama」に当てはまるメンバー：/)).toBeVisible();
      await expect(canvas.queryByText("sato")).toBeNull();
      await expect(canvas.getAllByText("yamada").length).toBeGreaterThan(0);
    });

    await step("見出しは全体の人数のまま", async () => {
      await expect(canvas.getByRole("heading", { name: "参加（20人）" })).toBeVisible();
      await expect(canvas.getByRole("heading", { name: "不参加（15人）" })).toBeVisible();
    });

    await step("検索語が URL に残る", async () => {
      await expect(getRouter().replace).toHaveBeenCalledWith("/member?q=yama", { scroll: false });
    });
  },
};

export const ShouldResetWhenCleared: Story = {
  name: "URL の検索語で絞り込んで開き、入力を消すと全員の表示に戻って ?q= が消える",
  tags: ["!dev", "!autodocs"],
  parameters: { nextjs: { navigation: { query: { q: "yama" } } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("sato")).toBeNull();
    await userEvent.clear(canvas.getByLabelText("メンバーを検索"));
    await expect(canvas.queryByText(/に当てはまるメンバー：/)).toBeNull();
    await expect(canvas.getAllByText("sato").length).toBeGreaterThan(0);
    await expect(getRouter().replace).toHaveBeenCalledWith("/member", { scroll: false });
  },
};

export const ShouldResetWithButton: Story = {
  name: "「検索をクリア」で、すべてのメンバーの表示に戻る",
  tags: ["!dev", "!autodocs"],
  parameters: { nextjs: { navigation: { query: { q: "yama" } } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "検索をクリア" }));
    await expect(canvas.getByLabelText("メンバーを検索")).toHaveValue("");
    await expect(canvas.getAllByText("sato").length).toBeGreaterThan(0);
  },
};
