import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ctStatusLabelKnown } from "@/src/design-system/a11y-known";
import { CTStatusLabel } from "./CTStatusLabel";

const meta = {
  title: "Apps/CTスケジュール/Components/CTStatusLabel",
  component: CTStatusLabel,
  tags: ["autodocs"],
  parameters: {
    // 直すまで残す a11y の違反（理由は src/design-system/a11y-known.ts）
    a11y: { config: { rules: ctStatusLabelKnown } },
    docs: {
      description: {
        component: [
          "CT の週カード（`CTScheduleCard`）で、組み合わせの代わりに状態を示すラベル。見るだけの表示で、押せない。",
          "",
          "- 参加人数が奇数の週: ペアの相手の位置に「お休み」",
          "- 祝日の週: 祝日名。手動でスキップした週: 理由（空なら「CTなし」）",
          "",
          "色は CT 専用の Semantic トークン `status-rest` を使う。汎用の `Badge` には variant を足さない（`status-*` を汎用の部品に入れないため）。",
          "幅いっぱいに広げたいときは、使う側で grid の子にする。",
        ].join("\n"),
      },
    },
  },
  args: { children: "お休み" },
} satisfies Meta<typeof CTStatusLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 「お休み」（参加人数が奇数の週） */
export const Default: Story = {};

/** 祝日名 */
export const Holiday: Story = {
  args: { children: "スポーツの日" },
};

/** 長いスキップの理由 */
export const LongText: Story = {
  args: { children: "全社オフサイトのため、この週はCTなし" },
};

/** カードの幅いっぱいに広げる（祝日・スキップの週のカードと同じ置き方） */
export const FullWidth: Story = {
  args: { children: "スポーツの日" },
  render: (args) => (
    <div className="grid w-72">
      <CTStatusLabel {...args} />
    </div>
  ),
};
