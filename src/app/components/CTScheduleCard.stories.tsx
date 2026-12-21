import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { createMember, createMembers, createSchedules } from "@/src/design-system/mocks/ct";
import { repoUrl } from "@/src/design-system/repo";
import { ctScheduleCardKnown } from "@/src/design-system/a11y-known";
import type { CT } from "@/src/utils/member";
import { Button } from "@/components/ui/button";
import { CTScheduleCard } from "./CTScheduleCard";
import { CTSkipWeekDialog } from "./CTSkipWeekDialog";

const regularWeek = createSchedules(createMembers(6), 12).find((s) => !s.isHoliday) as CT;
const oddWeek = createSchedules(createMembers(5), 12).find((s) => !s.isHoliday) as CT;

const meta = {
  title: "Apps/CTスケジュール/Components/CTScheduleCard",
  component: CTScheduleCard,
  tags: ["autodocs"],
  parameters: {
    // 直すまで残す a11y の違反（理由は src/design-system/a11y-known.ts）
    a11y: { config: { rules: ctScheduleCardKnown } },
    docs: {
      description: {
        component: [
          "CT組み合わせ表の1週分のカード。日付・ペアの一覧・ハドル開始ボタンを表示する。",
          "",
          "**状態**",
          "- `index=0`: 今週（直近）のカード。強調枠で示す",
          "- 祝日の週: 組み合わせは無く、祝日名のラベルだけを出す",
          "- 参加人数が奇数: 1人が「お休み」になる",
          "- 手動でスキップした週: 祝日の週と同じ見た目で、祝日名の代わりに理由（空なら「CTなし」）を出す",
          "",
          "**操作（`action`）**",
          "- ログイン中だけ、カードの下に操作を渡す。本物は `CTScheduleCarouselContainer` が、祝日でない週に「この週のCTを中止」（`CTSkipWeekDialog`）か「この週のCTを再開」を渡す",
          "- 操作はカードの下端にそろえる（カルーセルの中でカードの高さがそろうため）",
          "",
          `※ 現状はパレット色（gray-*）の直書きが残っている（[eslint.config.mjs](${repoUrl("eslint.config.mjs")}) の既知の違反リスト）。`,
          "Semantic トークン（`border-highlight-current` / `bg-status-holiday` / `bg-status-rest` など）への置き換え前後を、この Story で確認する。",
        ].join("\n"),
      },
    },
  },
  args: {
    schedule: regularWeek,
    index: 1,
  },
} satisfies Meta<typeof CTScheduleCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 通常の週 */
export const Default: Story = {};

/** 今週のカード（強調枠） */
export const CurrentWeek: Story = {
  args: { index: 0 },
};

/** ペアを2〜3列に並べたもの（縦に並べる一覧 CTScheduleList で使う）。幅いっぱいで見る */
export const PairGrid: Story = {
  args: { schedule: createSchedules(createMembers(20), 12).find((s) => !s.isHoliday) as CT, pairLayout: "grid" },
};

/** 祝日の週 */
export const Holiday: Story = {
  args: {
    schedule: { date: "2026/10/12(月)", round: null, isHoliday: true, holidayName: "スポーツの日" },
  },
};

/** 参加人数が奇数で「お休み」がいる週 */
export const WithRest: Story = {
  args: { schedule: oddWeek },
};

/** 長い表示名でもレイアウトが崩れないか */
export const LongNames: Story = {
  args: {
    schedule: {
      date: "2026/10/19(月)",
      isHoliday: false,
      round: [
        [
          createMember(0, { slack_display_name: "yamada-taro-design-unit" }),
          createMember(1, { slack_display_name: "sato-hanako-engineering" }),
        ],
        [createMember(2), createMember(3)],
      ],
    },
  },
};

/** ハドル用の uチャンネルが未設定のメンバー（ボタンが出ない） */
export const WithoutHuddle: Story = {
  args: {
    schedule: {
      date: "2026/10/19(月)",
      isHoliday: false,
      round: [
        [createMember(0), createMember(1, { slack_u_channel_id: undefined })],
        [createMember(2), createMember(3)],
      ],
    },
  },
};

const skippedWeek = {
  date: "2026/12/7(月)",
  round: null,
  isHoliday: false,
  isSkipped: true,
  skipReason: "定例延長",
} satisfies CT;

/** 手動でスキップした週（理由あり） */
export const Skipped: Story = {
  args: { schedule: skippedWeek },
};

/** 手動でスキップした週（理由なし。「CTなし」を出す） */
export const SkippedWithoutReason: Story = {
  args: { schedule: { ...skippedWeek, skipReason: undefined } },
};

/** ログイン中の通常の週。下に「この週のCTを中止」が出る（Storybook では保存しない） */
export const WithSkipAction: Story = {
  args: {
    action: <CTSkipWeekDialog date={regularWeek.date} onSkip={async () => {}} />,
  },
};

/** ログイン中のスキップした週。下に「この週のCTを再開」が出る */
export const SkippedWithCancelAction: Story = {
  args: {
    schedule: skippedWeek,
    // 本物は CTScheduleCarouselContainer の中のボタン（サーバーアクション removeSkip を呼ぶ）
    action: (
      <Button variant="outline" size="sm">
        この週のCTを再開
      </Button>
    ),
  },
};
