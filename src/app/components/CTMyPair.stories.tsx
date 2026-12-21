import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { createMember, createMembers, createSchedules } from "@/src/design-system/mocks/ct";
import type { CT } from "@/src/utils/member";
import { CTMyPair } from "./CTMyPair";

const members = createMembers(6);
const me = members[0];
const regularWeek = createSchedules(members, 12).find((s) => !s.isHoliday) as CT;

const meta = {
  title: "Apps/CTスケジュール/Components/CTMyPair",
  component: CTMyPair,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "今週の本人の CT の相手を1行で見せる。CT組み合わせ表の一番上に置く（ログインしているときだけ）。",
          "",
          "- 相手のアバター・名前と、相手との Slack ハドルを始めるボタン",
          "- 祝日の週は祝日名、手動でスキップした週はスキップの理由（なければ「CTなし」）を出す。文言は CTScheduleCard と同じ",
          "- 相手がいない週は、CTScheduleCard と同じ月の円と太字の「お休み」を出す",
          "- 本人がその週の組み合わせにいない（CT に参加していない）ときは何も出さない",
        ].join("\n"),
      },
    },
  },
  args: { schedule: regularWeek, me },
} satisfies Meta<typeof CTMyPair>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 今週の相手がいる */
export const Default: Story = {};

/** 今週は相手がいない（参加者が奇数でお休み） */
export const Rest: Story = {
  args: {
    schedule: { date: "2026/12/7(月)", isHoliday: false, round: [[me, null], [members[1], members[2]]] },
  },
};

/** 今週は祝日 */
export const Holiday: Story = {
  args: {
    schedule: { date: "2026/11/23(月)", round: null, isHoliday: true, holidayName: "勤労感謝の日" },
  },
};

/** 今週は手動でスキップした（理由あり） */
export const Skipped: Story = {
  args: {
    schedule: { date: "2026/12/28(月)", round: null, isHoliday: false, isSkipped: true, skipReason: "年末休み" },
  },
};

/** 今週は手動でスキップした（理由なし） */
export const SkippedWithoutReason: Story = {
  args: {
    schedule: { date: "2026/12/28(月)", round: null, isHoliday: false, isSkipped: true },
  },
};

/** 相手にハドル用の uチャンネルが未設定（ボタンが出ない） */
export const WithoutHuddle: Story = {
  args: {
    schedule: {
      date: "2026/12/7(月)",
      isHoliday: false,
      round: [[me, createMember(1, { slack_u_channel_id: undefined })]],
    },
  },
};

/** 相手の表示名が長い */
export const LongName: Story = {
  args: {
    schedule: {
      date: "2026/12/7(月)",
      isHoliday: false,
      round: [[me, createMember(1, { slack_display_name: "sato-hanako-engineering-division" })]],
    },
  },
};
