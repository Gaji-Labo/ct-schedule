import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CTScheduleCarousel } from "@/components/CTScheduleCarousel";
import { CTSkipWeekDialog } from "@/components/CTSkipWeekDialog";
import { PageHeader, PageLayout, PageSection } from "@/components/PageLayout";
import { Button } from "@/components/ui/button";
import { ctScheduleCarouselKnown } from "@/src/design-system/a11y-known";
import { createMembers, createSchedules, createSkip } from "@/src/design-system/mocks/ct";
import type { CT } from "@/src/utils/member";
import type { Skip } from "@/src/utils/skip";

/**
 * スキップの操作の代用品。見た目とダイアログは本物 (CTScheduleCarouselContainer の CTSkipControl) と同じで、
 * 押してもデータは変わらない（ダイアログが閉じるだけ）。
 */
const SkipControl = ({ schedule }: { schedule: CT }) => {
  if (schedule.isHoliday) return null;
  if (schedule.isSkipped) {
    // 本物はサーバーアクション removeSkip を呼ぶ
    return (
      <Button variant="outline" size="sm">
        スキップを取り消す
      </Button>
    );
  }
  // 本物は onSkip でサーバーアクション addSkip を呼ぶ
  return <CTSkipWeekDialog date={schedule.date} onSkip={async () => {}} />;
};

type PageProps = {
  /** 参加者の人数 */
  participants: number;
  /** 表示する週数（本番は5年分。Storybook では軽くするため絞る） */
  weeks: number;
  /** ログイン中なら各カードの下にスキップの操作が出る（アプリと同じ条件） */
  signedIn: boolean;
  /** 手動でスキップした週 */
  skips: Skip[];
};

/**
 * トップページ（src/app/page.tsx）の見た目を、モックデータで再現したもの。
 * カード (CTScheduleCard) と組み合わせのロジックは本物を使い、
 * ログインボタンとスキップの操作だけ代用品にしている（本物はサーバーアクションで DB に接続するため）。
 */
const CTSchedulePage = ({ participants, weeks, signedIn, skips }: PageProps) => {
  const members = createMembers(participants);
  const schedules = createSchedules(members, weeks, skips);

  return (
    <PageLayout>
      <PageHeader
        title="CT組み合わせ表"
        // 本物は SigninWithSlackButton / UserDropdown
        actions={signedIn ? null : <Button variant="outline">Sign in with Slack</Button>}
      />
      <PageSection>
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
        <CTScheduleCarousel
          schedules={schedules}
          // 本物は CTScheduleCarouselContainer (ログイン中だけ CTSkipControl を渡す)
          renderAction={signedIn ? (schedule) => <SkipControl schedule={schedule} /> : undefined}
        />
      </PageSection>
    </PageLayout>
  );
};

const meta = {
  title: "Apps/CTスケジュール/Pages/CT組み合わせ表",
  component: CTSchedulePage,
  parameters: {
    // 直すまで残す a11y の違反。CTScheduleCarousel のもの（理由は src/design-system/a11y-known.ts）
    a11y: { config: { rules: ctScheduleCarouselKnown } },
    layout: "fullscreen",
    docs: {
      description: {
        component: [
          "本番（https://ct-schedule.vercel.app/）のトップページをモックデータで再現した画面。デザインシステムの変更が画面全体にどう効くかをここで確認する。",
          "ログイン中は、祝日でない週のカードの下に「この週をスキップ」（スキップ済みなら「スキップを取り消す」）が出る。",
          "スキップした週は祝日の週と同じ見た目で、理由（空なら「CTなし」）を出し、その週のペアはお休みになり、翌週以降の組み合わせは変わらない。",
        ].join("\n"),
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
    skips: [createSkip(1, "定例延長")],
  },
} satisfies Meta<typeof CTSchedulePage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** ログイン中・本番と同じ 20 人。2週目をスキップしている（理由「定例延長」）。各カードの下にスキップの操作がある */
export const Default: Story = {};

/** ログインしていない状態。スキップの表示だけが出て、操作は出ない */
export const SignedOut: Story = {
  args: { signedIn: false },
};

/** 理由を入れずにスキップした週（「CTなし」を出す） */
export const SkippedWithoutReason: Story = {
  args: { skips: [createSkip(1)] },
};

/** スキップしている週が無い */
export const NoSkips: Story = {
  args: { skips: [] },
};

/** 参加人数が奇数（毎週1人がお休み） */
export const OddParticipants: Story = {
  args: { participants: 19 },
};

/** 参加者が1人以下（組み合わせが作れない） */
export const Empty: Story = {
  args: { participants: 1 },
};
