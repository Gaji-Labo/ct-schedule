import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { createMember } from "@/src/design-system/mocks/ct";
import { MemberGroup } from "./MemberGroup";

const participants = Array.from({ length: 4 }, (_, i) => createMember(i));
const nonParticipants = Array.from({ length: 2 }, (_, i) =>
  createMember(i + 4, { participate: false }),
);

const meta = {
  title: "Apps/CTスケジュール/Components/MemberGroup",
  component: MemberGroup,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: [
          "メンバー一覧ページの1グループ。「参加」「不参加」の2つに分けて並べる。",
          "",
          "- 見出しに人数を出す（`参加（20人）`）。CT組み合わせ表の「CTの参加者：○人」と同じ数になる",
          "- 0人のときは `emptyText` を出す（見出しは残す）",
          "- 検索で絞り込んだときは `shownMembers` に当てはまる人だけを渡す。見出しの人数は `members`（全員）のまま。当てはまる人がいなければ `noMatchText`（既定「当てはまるメンバーはいません」）を出す",
          "- 用語: **メンバー** = Slack 連携で登録された社員全員、**参加者** = そのうち CT に参加している人（docs/design/apps/ct-schedule.md）",
        ].join("\n"),
      },
    },
  },
} satisfies Meta<typeof MemberGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Participants: Story = {
  args: { label: "参加", members: participants, emptyText: "CTに参加しているメンバーはいません" },
};

export const NonParticipants: Story = {
  args: { label: "不参加", members: nonParticipants, emptyText: "不参加のメンバーはいません" },
};

/** 0人のとき */
export const Empty: Story = {
  args: { label: "不参加", members: [], emptyText: "不参加のメンバーはいません" },
};

/** 検索で絞り込んだとき。見出しは全員の人数（4人）のまま、当てはまる人だけを並べる */
export const Filtered: Story = {
  args: {
    label: "参加",
    members: participants,
    shownMembers: participants.slice(0, 1),
    emptyText: "CTに参加しているメンバーはいません",
  },
};

/** 検索で絞り込んで、このグループに当てはまる人がいないとき */
export const NoMatch: Story = {
  args: {
    label: "参加",
    members: participants,
    shownMembers: [],
    emptyText: "CTに参加しているメンバーはいません",
  },
};
