import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent } from "storybook/test";
import { MemberSearchForm } from "./MemberSearchForm";

const meta = {
  title: "Apps/CTスケジュール/Components/MemberSearchForm",
  component: MemberSearchForm,
  tags: ["autodocs"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: [
          "メンバー一覧の検索。表示名か社員番号で、「参加」「不参加」の両方を絞り込む。",
          "",
          "- 入力のたびではなく、Enter か「検索」で確定してから絞り込む（UI/Input「ガイドライン」）",
          "- 表示名は一部が当てはまればよく、社員番号は全部が一致したときだけ当てはまる。大文字・小文字と全角・半角は区別しない（`src/utils/memberSearch.ts`）",
          "- 絞り込み中は「「○○」に当てはまるメンバー：○人」と「検索をやめる」を出す。人数は `role=\"status\"` で読み上げにも伝わる",
          "- 見出しの「参加（○人）」は絞り込んでも全員の人数のまま（`MemberGroup` の `shownMembers`）",
        ].join("\n"),
      },
    },
  },
  args: {
    query: "",
    resultCount: 0,
    onSearch: fn(),
    onClear: fn(),
  },
} satisfies Meta<typeof MemberSearchForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 絞り込んでいない状態 */
export const Default: Story = {};

/** 絞り込み中。結果の人数と「検索をやめる」が出る */
export const Searching: Story = {
  args: { query: "yama", resultCount: 3 },
};

/** 絞り込み中で、当てはまる人がいない */
export const NoMatch: Story = {
  args: { query: "zzz", resultCount: 0 },
};

export const ShouldSearchOnEnter: Story = {
  name: "Enter で確定すると、前後の空白を落とした検索語で onSearch が呼ばれる",
  tags: ["!dev", "!autodocs"],
  play: async ({ args, canvas }) => {
    const input = canvas.getByLabelText("メンバーを検索");
    await userEvent.type(input, " yama ");
    await expect(args.onSearch).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    await expect(args.onSearch).toHaveBeenCalledWith("yama");
  },
};

export const ShouldClear: Story = {
  name: "「検索をやめる」で onClear が呼ばれる",
  tags: ["!dev", "!autodocs"],
  args: { query: "yama", resultCount: 3 },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "検索をやめる" }));
    await expect(args.onClear).toHaveBeenCalled();
  },
};
