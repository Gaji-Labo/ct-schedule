import { describe, expect, it, test } from "vitest";
import { RuleTester } from "eslint";
import typescriptParser from "@typescript-eslint/parser";
import plugin, {
  findArbitraryValues,
  findDialogContentWidths,
  findDisallowedShadows,
  findPaletteColors,
  findTightTypography,
  toUtility,
} from "./design-system-plugin.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: typescriptParser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

describe("toUtility", () => {
  test("variant・important・負号を外す", () => {
    expect(toUtility("hover:md:!-mt-2")).toBe("mt-2");
  });

  test("[] 内に : を含む variant を扱える", () => {
    expect(toUtility("data-[state=open]:bg-gray-100")).toBe("bg-gray-100");
    expect(toUtility("[&_svg]:size-4")).toBe("size-4");
  });
});

describe("findPaletteColors", () => {
  test("パレット色・black/white・不透明度付きを検出する", () => {
    expect(
      findPaletteColors("bg-gray-400 text-black border-x-red-500 bg-black/80"),
    ).toEqual(["bg-gray-400", "text-black", "border-x-red-500", "bg-black/80"]);
  });

  test("variant 付きも検出する", () => {
    expect(findPaletteColors("hover:bg-gray-400 dark:text-white")).toEqual([
      "hover:bg-gray-400",
      "dark:text-white",
    ]);
  });

  test("色の任意値を検出する", () => {
    expect(findPaletteColors("bg-[#fff] text-[rgb(0,0,0)]")).toEqual([
      "bg-[#fff]",
      "text-[rgb(0,0,0)]",
    ]);
  });

  test("Semantic トークンや色以外のユーティリティは検出しない", () => {
    expect(
      findPaletteColors(
        "bg-primary text-muted-foreground bg-status-rest border-highlight-current text-sm border-2 shadow-sm ring-1",
      ),
    ).toEqual([]);
  });
});

describe("findArbitraryValues", () => {
  test("サイズ・余白の任意値を検出する", () => {
    expect(findArbitraryValues("min-w-[300px] max-w-[425px] p-4")).toEqual([
      "min-w-[300px]",
      "max-w-[425px]",
    ]);
  });

  test("任意 variant と CSS 変数参照は検出しない", () => {
    expect(
      findArbitraryValues(
        "data-[state=open]:animate-in group-[.toast]:text-sm origin-[--radix-x] w-[var(--w)]",
      ),
    ).toEqual([]);
  });

  test("色の任意値は no-palette-color 側で扱うため検出しない", () => {
    expect(findArbitraryValues("bg-[#fff]")).toEqual([]);
  });
});

describe("findDisallowedShadows", () => {
  test("shadow-md・shadow-lg 以外の強さの影を検出する", () => {
    expect(
      findDisallowedShadows("shadow shadow-sm shadow-xs shadow-xl shadow-2xl shadow-inner"),
    ).toEqual(["shadow", "shadow-sm", "shadow-xs", "shadow-xl", "shadow-2xl", "shadow-inner"]);
  });

  test("variant 付きも検出する", () => {
    expect(findDisallowedShadows("hover:shadow-sm")).toEqual(["hover:shadow-sm"]);
  });

  test("浮く要素の影・影を消すクラス・影以外は検出しない", () => {
    expect(
      findDisallowedShadows("shadow-md shadow-lg shadow-none data-[state=open]:shadow-md border"),
    ).toEqual([]);
  });
});

describe("findTightTypography", () => {
  test("字間を詰める tracking はどの要素でも検出する", () => {
    expect(findTightTypography("tracking-tight tracking-tighter", "p")).toEqual([
      "tracking-tight",
      "tracking-tighter",
    ]);
    expect(findTightTypography("md:tracking-tight", null)).toEqual(["md:tracking-tight"]);
  });

  test("見出しの leading-none を検出する", () => {
    expect(findTightTypography("text-2xl leading-none", "h1")).toEqual(["leading-none"]);
    expect(findTightTypography("leading-none", "DialogTitle")).toEqual(["leading-none"]);
  });

  test("見出し以外の leading-none と、字間を広げる tracking は検出しない", () => {
    expect(findTightTypography("leading-none", "span")).toEqual([]);
    expect(findTightTypography("leading-none", null)).toEqual([]);
    expect(findTightTypography("tracking-widest tracking-normal", "h2")).toEqual([]);
  });
});

describe("findDialogContentWidths", () => {
  test("DialogContent に書いた幅のクラスを検出する", () => {
    expect(
      findDialogContentWidths("sm:max-w-md w-full min-w-80 gap-6", "DialogContent"),
    ).toEqual(["sm:max-w-md", "w-full", "min-w-80"]);
  });

  test("DialogContent 以外の要素の幅は検出しない", () => {
    expect(findDialogContentWidths("max-w-md", "div")).toEqual([]);
    expect(findDialogContentWidths("max-w-md", null)).toEqual([]);
  });
});

ruleTester.run("no-palette-color", plugin.rules["no-palette-color"], {
  valid: [
    { code: '<div className="bg-muted text-muted-foreground" />' },
    { code: 'cn("bg-status-rest", isCurrent && "border-highlight-current")' },
    // className 以外の文字列は対象外
    { code: 'const label = "bg-gray-400 という名前";' },
    { code: '<input placeholder="text-black" />' },
  ],
  invalid: [
    {
      code: '<div className="p-4 bg-gray-100" />',
      errors: [{ messageId: "paletteColor", data: { className: "bg-gray-100" } }],
    },
    {
      code: 'cn("rounded-lg", isHoliday && "bg-gray-100")',
      errors: [{ messageId: "paletteColor" }],
    },
    {
      code: 'cva("inline-flex", { variants: { v: { a: "bg-black/80" } } })',
      errors: [{ messageId: "paletteColor" }],
    },
    {
      code: "<div className={`${active ? \"bg-green-500\" : \"bg-gray-200\"} h-2 w-2`} />",
      errors: [{ messageId: "paletteColor" }, { messageId: "paletteColor" }],
    },
    {
      code: "<div className={`text-white ${size}`} />",
      errors: [{ messageId: "paletteColor" }],
    },
  ],
});

ruleTester.run("no-arbitrary-value", plugin.rules["no-arbitrary-value"], {
  valid: [
    { code: '<div className="min-w-72 max-w-md p-4" />' },
    { code: '<div className="data-[state=open]:animate-in" />' },
  ],
  invalid: [
    {
      code: '<div className="min-w-[300px]" />',
      errors: [{ messageId: "arbitraryValue", data: { className: "min-w-[300px]" } }],
    },
    {
      code: 'cn("sm:max-w-[425px]")',
      errors: [{ messageId: "arbitraryValue" }],
    },
  ],
});

ruleTester.run("no-surface-shadow", plugin.rules["no-surface-shadow"], {
  valid: [
    { code: '<div className="rounded-lg border bg-card" />' },
    { code: 'cn("border shadow-md", className)' },
  ],
  invalid: [
    {
      code: '<div className="rounded-lg border shadow-sm" />',
      errors: [{ messageId: "surfaceShadow", data: { className: "shadow-sm" } }],
    },
    {
      code: '<Button className={cn("shadow", isActive && "shadow-xl")} />',
      errors: [{ messageId: "surfaceShadow" }, { messageId: "surfaceShadow" }],
    },
  ],
});

ruleTester.run("no-tight-typography", plugin.rules["no-tight-typography"], {
  valid: [
    { code: '<h1 className="text-2xl font-bold leading-snug" />' },
    // 見出し以外 (Label など) の leading-none は対象外
    { code: '<span className="text-sm leading-none" />' },
    { code: 'cva("text-sm font-medium leading-none")' },
  ],
  invalid: [
    {
      code: '<h2 className="text-xl leading-none" />',
      errors: [{ messageId: "tightTypography", data: { className: "leading-none" } }],
    },
    {
      code: '<DialogTitle className={cn("leading-none", className)} />',
      errors: [{ messageId: "tightTypography" }],
    },
    {
      code: '<p className="tracking-tight" />',
      errors: [{ messageId: "tightTypography", data: { className: "tracking-tight" } }],
    },
  ],
});

ruleTester.run("no-dialog-content-width", plugin.rules["no-dialog-content-width"], {
  valid: [
    { code: '<DialogContent size="confirm" />' },
    { code: '<DialogContent className="gap-6" />' },
    { code: '<div className="max-w-md" />' },
  ],
  invalid: [
    {
      code: '<DialogContent className="sm:max-w-md" />',
      errors: [{ messageId: "dialogContentWidth", data: { className: "sm:max-w-md" } }],
    },
    {
      code: '<DialogContent className={cn("w-full", className)} />',
      errors: [{ messageId: "dialogContentWidth" }],
    },
  ],
});

ruleTester.run("no-raw-form-element", plugin.rules["no-raw-form-element"], {
  valid: [
    { code: '<Button variant="outline">保存</Button>' },
    // スタイリングしていない生タグは対象外
    { code: '<input type="hidden" name="id" value={id} />' },
    { code: '<button type="submit">送信</button>' },
  ],
  invalid: [
    {
      code: '<button className="rounded-md border px-4">保存</button>',
      errors: [{ messageId: "rawFormElement", data: { element: "button" } }],
    },
    {
      code: '<input className={cn("h-9 border", className)} />',
      errors: [{ messageId: "rawFormElement", data: { element: "input" } }],
    },
  ],
});
