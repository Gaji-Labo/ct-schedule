import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { CTSkipWeekDialog } from "./CTSkipWeekDialog";

const meta = {
  title: "Apps/CTスケジュール/Components/CTSkipWeekDialog",
  component: CTSkipWeekDialog,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "週カードの下に置く「この週のCTを中止」ボタンと、理由を入れるダイアログ。ログイン中だけ出す。",
          "",
          "- 理由は任意（20文字まで）。入れた理由はカードに祝日名と同じように出る。空なら「CTなし」",
          "- 20文字を超えても入力はできる。超えた時点で入力欄をエラーの状態（`aria-invalid` と `InputErrorMessage`）にし、「中止する」を押せなくする。前後の空白は数えない",
          "- 中止した週は全員のCTがなくなり、Slack 通知も送らない。翌週以降の組み合わせは変わらない（ダイアログの説明に書く）。個人の「お休み」（奇数のときに余った人）と紛れないよう、操作の文言は「スキップ」「お休み」ではなく「中止」「再開」にする",
          "- もう一度「この週のCTを再開」で戻せるので、取り消せない操作ではない。実行ボタンは `default`",
          "- 保存は `onSkip` で渡す（本物は `CTScheduleCarouselContainer` がサーバーアクション `addSkip` を呼び、toast を出す）。失敗したら `onSkip` が throw し、ダイアログは入力を残したまま開いておく",
        ].join("\n"),
      },
    },
  },
  args: {
    date: "2026/12/7(月)",
    onSkip: fn(async () => {}),
  },
} satisfies Meta<typeof CTSkipWeekDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 閉じている状態。ボタンだけが出る */
export const Default: Story = {};

export const ShouldSkipWithReason: Story = {
  name: "理由を入れて中止するとダイアログが閉じる",
  tags: ["!dev", "!autodocs"],
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "この週のCTを中止" }));

    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole("dialog", { name: "12/7(月) のCTを中止しますか？" });
    // 開くアニメーションが終わるまで待つ
    await waitFor(() => expect(within(dialog).getByText("全員のCTがなくなり、Slack 通知も送られません。翌週以降の組み合わせは変わりません")).toBeVisible());

    await userEvent.type(within(dialog).getByLabelText("中止の理由（任意）"), "定例延長");
    await userEvent.click(within(dialog).getByRole("button", { name: "中止する" }));

    await expect(args.onSkip).toHaveBeenCalledWith("定例延長");
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
  },
};

export const ShouldShowErrorOver20Chars: Story = {
  name: "理由が20文字を超えるとエラーが出て、スキップできない",
  tags: ["!dev", "!autodocs"],
  play: async ({ args, canvas, canvasElement, step }) => {
    await userEvent.click(canvas.getByRole("button", { name: "この週のCTを中止" }));

    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole("dialog");
    const input = within(dialog).getByLabelText("中止の理由（任意）");
    const submit = within(dialog).getByRole("button", { name: "中止する" });

    await step("20文字まではエラーが出ない", async () => {
      await userEvent.type(input, "a".repeat(20));
      await expect(input).not.toHaveAttribute("aria-invalid", "true");
      await expect(submit).toBeEnabled();
    });

    await step("21文字目でエラーが出て、押せなくなる", async () => {
      await userEvent.type(input, "a");
      await expect(input).toHaveValue("a".repeat(21));
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(input).toHaveAccessibleDescription(
        "理由は20文字以内で入力してください（21/20）",
      );
      await expect(submit).toBeDisabled();
    });

    await step("20文字に戻すとエラーが消える", async () => {
      await userEvent.type(input, "{backspace}");
      await expect(input).not.toHaveAttribute("aria-invalid", "true");
      await expect(within(dialog).queryByText(/20文字以内/)).toBeNull();
      await userEvent.click(submit);
      await expect(args.onSkip).toHaveBeenCalledWith("a".repeat(20));
    });
  },
};

/** 理由が20文字を超えたとき。枠が invalid の色になり、エラー文が出て「中止する」が押せない */
export const ReasonTooLong: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "この週のCTを中止" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("中止の理由（任意）"), "あ".repeat(21));
  },
};

export const ShouldStayOpenOnError: Story = {
  name: "保存に失敗したらダイアログは開いたまま",
  tags: ["!dev", "!autodocs"],
  args: {
    onSkip: fn(async () => {
      throw new Error("failed");
    }),
  },
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "この週のCTを中止" }));

    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("中止の理由（任意）"), "定例延長");
    await userEvent.click(within(dialog).getByRole("button", { name: "中止する" }));

    await expect(args.onSkip).toHaveBeenCalled();
    await expect(body.getByRole("dialog")).toBeInTheDocument();
    await expect(within(dialog).getByLabelText("中止の理由（任意）")).toHaveValue("定例延長");
  },
};
