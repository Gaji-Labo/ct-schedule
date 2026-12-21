import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ctScheduleCardKnown } from "@/src/design-system/a11y-known";
import { createMembers, createSchedules } from "@/src/design-system/mocks/ct";
import { CTScheduleList } from "./CTScheduleList";

const meta = {
  title: "Apps/CTスケジュール/Components/CTScheduleList",
  component: CTScheduleList,
  tags: ["autodocs"],
  parameters: {
    // 中の CTScheduleCard の既知の違反（理由は src/design-system/a11y-known.ts）
    a11y: { config: { rules: ctScheduleCardKnown } },
    docs: {
      description: {
        component: [
          "週ごとの組み合わせカード（`CTScheduleCard`）を、上から下へ1列に並べる一覧。",
          "",
          "- カードは横幅いっぱいに広げ、中のペアを `md` から2列・`xl` から3列に並べる（`pairLayout=\"grid\"`）",
          "- 先頭（今週）のカードは `CTScheduleCard` の強調枠で示す",
          "- 送りボタンは置かず、ページのスクロールで先の週を見る",
          "- 横に送って見せる `CTScheduleCarousel` の代わりの案（試作）",
        ].join("\n"),
      },
    },
  },
  args: {
    schedules: createSchedules(createMembers(12), 3),
  },
} satisfies Meta<typeof CTScheduleList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 3週分。先頭が今週（強調枠）。カードの中のペアが2〜3列に並ぶ */
export const Default: Story = {};

/** 参加人数が奇数（毎週1人がお休み） */
export const WithRest: Story = {
  args: { schedules: createSchedules(createMembers(11), 3) },
};

/** 1週分だけ */
export const SingleWeek: Story = {
  args: { schedules: createSchedules(createMembers(12), 1) },
};
