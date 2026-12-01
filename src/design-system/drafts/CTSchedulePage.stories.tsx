import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CTMyPair } from "@/components/CTMyPair";
import { CTScheduleList } from "@/components/CTScheduleList";
import { PageHeader, PageLayout, PageSection } from "@/components/PageLayout";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { ctScheduleCardKnown } from "@/src/design-system/a11y-known";
import { createMembers, createSchedules } from "@/src/design-system/mocks/ct";

type PageProps = {
  /** 参加者の人数 */
  participants: number;
  /** 表示する週数（本番は5年分。Storybook では軽くするため絞る。何週先まで出すかは未決） */
  weeks: number;
  /** ログインしているか */
  signedIn: boolean;
};

/**
 * CT組み合わせ表（src/app/page.tsx）を作り直した案。
 * 一番上に「今週のあなたの相手」を1行で出し、その下に週ごとのカードを1列に並べる。カードの中のペアは2〜3列に並べる。
 * page.tsx はサーバー側で DB・Slack に接続するため、ヘッダーのユーザー表示・ログインボタンは見た目の代用品にしている。
 */
const CTSchedulePage = ({ participants, weeks, signedIn }: PageProps) => {
  const members = createMembers(participants);
  const schedules = createSchedules(members, weeks);
  // ログインしている本人。モックでは先頭のメンバー
  const me = members[0];
  const thisWeek = schedules[0];

  return (
    <PageLayout>
      <PageHeader
        title="CT組み合わせ表"
        // 本物は UserDropdown / SigninWithSlackButton (サーバーアクション)
        actions={
          signedIn ? <UserAvatar user={me} /> : <Button variant="outline">Sign in with Slack</Button>
        }
      />
      {signedIn && me?.participate && thisWeek && (
        <PageSection title="今週のあなたの相手">
          <CTMyPair schedule={thisWeek} me={me} />
        </PageSection>
      )}
      <PageSection title="週ごとの組み合わせ">
        {/* 人数は「参加者」の数。リンク先は社員全員なので、数字とリンクを分ける */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
          <p>CTの参加者：{participants}人</p>
          {/* Storybook 内では「Apps/CTスケジュール/Pages/メンバー一覧」へ移動する (本物は next/link で /member へ) */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Storybook の画面間移動 (next/link は使えない) */}
          <a
            href="/?path=/story/apps-ctスケジュール-pages-メンバー一覧--default"
            target="_top"
            className="text-foreground underline underline-offset-4"
          >
            メンバー一覧を見る
          </a>
        </div>
        <CTScheduleList schedules={schedules} />
      </PageSection>
    </PageLayout>
  );
};

const meta = {
  title: "Drafts/CTスケジュール/CT組み合わせ表",
  component: CTSchedulePage,
  parameters: {
    // 直すまで残す a11y の違反。中の CTScheduleCard のもの（理由は src/design-system/a11y-known.ts）
    a11y: { config: { rules: ctScheduleCardKnown } },
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "CT組み合わせ表（本番の `/`、アプリの入口）を作り直した案。ログインしているときは一番上に「今週のあなたの相手」を1行で出す。その下に週ごとのカードを横幅いっぱいで1列に並べ、カードの中のペアは md から2列・xl から3列に並べる。先の週はスクロールで見る。今の正式な画面は「Apps/CTスケジュール/Pages/CT組み合わせ表」。",
      },
    },
  },
  argTypes: {
    participants: { control: { type: "range", min: 0, max: 30, step: 1 } },
    weeks: { control: { type: "range", min: 1, max: 52, step: 1 } },
  },
  args: {
    participants: 20,
    weeks: 12,
    signedIn: true,
  },
} satisfies Meta<typeof CTSchedulePage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ログイン中・本番と同じ 20 人。一番上に今週の自分の相手、その下に週ごとのカード（ペアは3列） */
export const Default: Story = {};

/** 参加人数が奇数（毎週1人がお休み） */
export const OddParticipants: Story = {
  args: { participants: 19 },
};

/** 少人数 */
export const FewParticipants: Story = {
  args: { participants: 3 },
};

/** 参加者が1人以下（組み合わせが作れない） */
export const Empty: Story = {
  args: { participants: 1 },
};

/** ログインしていない（今週の自分の相手は出さない） */
export const SignedOut: Story = {
  args: { signedIn: false },
};
