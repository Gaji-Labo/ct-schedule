/**
 * デザインシステム準拠をチェックする ESLint ローカルプラグイン
 *
 * className 属性と cn() / clsx() / cva() / twMerge() の引数に書かれた Tailwind クラスを検査する。
 * 共通部品がある要素の生タグ (<button> など) の自作スタイリングも検査する。
 * エラーメッセージは AI・人間が「代わりに何を使うか」をその場で判断できるよう、
 * 参照ドキュメント (Storybook の Foundations の MDX。索引は docs/design/rules.md) の該当箇所を必ず含める。
 * トークン名は変わる前提のため、メッセージに具体的なトークン名は書かない。
 */

const CLASS_HELPERS = new Set(["cn", "clsx", "cva", "twMerge", "twJoin"]);

const PALETTE =
  "black|white|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";

const COLOR_UTILITY =
  "bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|fill|stroke|divide|outline|from|via|to|placeholder|decoration|shadow|accent|caret";

const PALETTE_CLASS = new RegExp(
  `^(?:${COLOR_UTILITY})-(?:${PALETTE})(?:-\\d{2,3})?(?:\\/\\d+)?$`,
);
const ARBITRARY_COLOR = /^[a-z-]+-\[(?:#|rgba?\(|hsla?\(|oklch\(|color:)/;
const ARBITRARY_VALUE = /^[a-z-]+-\[.+\]$/;
// CSS 変数の参照 (例: origin-[--radix-...], w-[var(--x)]) はトークン経由とみなして許可する
const CSS_VAR_VALUE = /^[a-z-]+-\[(?:--|var\()/;
// 影は shadow-md / shadow-lg の2段階だけ (shadow-none は影を消すので許可)。色と任意値はほかのルールで扱う
const DISALLOWED_SHADOW = /^shadow(?:-(?:2xs|xs|sm|xl|2xl|inner))?$/;
const TIGHT_TRACKING = /^tracking-(?:tight|tighter)$/;
const HEADING_ELEMENT = /^(?:h[1-6]|[A-Z]\w*Title)$/;
const WIDTH_CLASS = /^(?:min-|max-)?w-/;
const RAW_FORM_ELEMENTS = new Set(["button", "input"]);

/**
 * "hover:md:!-mt-2" → "mt-2" のように、variant・important・負号を外したユーティリティ本体を返す。
 * data-[state=open]: や [&_svg]: のように [] 内に ":" を含む variant も扱う。
 */
export function toUtility(className) {
  let depth = 0;
  let lastColon = -1;
  for (let i = 0; i < className.length; i++) {
    const ch = className[i];
    if (ch === "[") depth++;
    else if (ch === "]") depth--;
    else if (ch === ":" && depth === 0) lastColon = i;
  }
  return className.slice(lastColon + 1).replace(/^!/, "").replace(/^-/, "");
}

export function findPaletteColors(text) {
  return splitClasses(text).filter((cls) => {
    const utility = toUtility(cls);
    return PALETTE_CLASS.test(utility) || ARBITRARY_COLOR.test(utility);
  });
}

export function findArbitraryValues(text) {
  return splitClasses(text).filter((cls) => {
    const utility = toUtility(cls);
    return (
      ARBITRARY_VALUE.test(utility) &&
      !ARBITRARY_COLOR.test(utility) &&
      !CSS_VAR_VALUE.test(utility)
    );
  });
}

export function findDisallowedShadows(text) {
  return splitClasses(text).filter((cls) =>
    DISALLOWED_SHADOW.test(toUtility(cls)),
  );
}

/** 字間を詰める tracking-tight / tracking-tighter と、見出し (h1〜h6・*Title 部品) の leading-none を返す */
export function findTightTypography(text, elementName) {
  const isHeading = elementName != null && HEADING_ELEMENT.test(elementName);
  return splitClasses(text).filter((cls) => {
    const utility = toUtility(cls);
    return (
      TIGHT_TRACKING.test(utility) || (isHeading && utility === "leading-none")
    );
  });
}

/** DialogContent に書かれた幅のクラス (sm:max-w-md など) を返す */
export function findDialogContentWidths(text, elementName) {
  if (elementName !== "DialogContent") return [];
  return splitClasses(text).filter((cls) => WIDTH_CLASS.test(toUtility(cls)));
}

function splitClasses(text) {
  return text.split(/\s+/).filter(Boolean);
}

function jsxElementName(openingElement) {
  const { name } = openingElement;
  if (name.type === "JSXIdentifier") return name.name;
  if (name.type === "JSXMemberExpression") return name.property.name;
  return null;
}

function isClassAttribute(attribute) {
  return (
    attribute.type === "JSXAttribute" &&
    (attribute.name.name === "className" || attribute.name.name === "class")
  );
}

/**
 * 文字列ノードが className 属性またはクラス結合ヘルパーの引数の中にあるかを調べる。
 * 中にあれば、className を書いた JSX 要素の名前を返す (cn() を JSX の外で呼んでいるときは null)。
 * 中になければ undefined を返す。
 */
function findClassContext(node) {
  let inHelper = false;
  for (let current = node.parent; current; current = current.parent) {
    if (current.type === "JSXAttribute") {
      if (isClassAttribute(current)) return { elementName: jsxElementName(current.parent) };
      return inHelper ? { elementName: null } : undefined;
    }
    if (
      current.type === "CallExpression" &&
      current.callee.type === "Identifier" &&
      CLASS_HELPERS.has(current.callee.name)
    ) {
      inHelper = true;
    }
  }
  return inHelper ? { elementName: null } : undefined;
}

function createClassRule(find, messageId) {
  return (context) => {
    const check = (node, text) => {
      if (typeof text !== "string") return;
      const classContext = findClassContext(node);
      if (!classContext) return;
      for (const className of find(text, classContext.elementName)) {
        context.report({ node, messageId, data: { className } });
      }
    };
    return {
      Literal: (node) => check(node, node.value),
      TemplateElement: (node) => check(node, node.value.cooked),
    };
  };
}

/** @type {import("eslint").Rule.RuleModule} */
const noPaletteColor = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Tailwind のパレット色 (gray-400, black など) や色の任意値を禁止し、Semantic トークンの使用を強制する",
    },
    schema: [],
    messages: {
      paletteColor:
        "`{{className}}` はパレット色の直書きです。src/design-system/tokens.ts の semanticColors（Storybook: Foundations/Colors）から用途に合う Semantic トークンを選んで置き換えてください。該当するトークンが無ければ先にトークンを追加します。",
    },
  },
  create: createClassRule(findPaletteColors, "paletteColor"),
};

/** @type {import("eslint").Rule.RuleModule} */
const noArbitraryValue = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Tailwind の任意値 (p-[13px], max-w-[425px] など) を禁止し、既定スケールの使用を強制する",
    },
    schema: [],
    messages: {
      arbitraryValue:
        "`{{className}}` は任意値です。Tailwind の既定スケール (p-4, max-w-md など) を使ってください。同じ任意値が繰り返し必要なら、コンポーネントの variant かトークンとして追加します。参照: src/design-system/foundations/Layout.mdx「Spacing」（Storybook: Foundations/Layout）",
    },
  },
  create: createClassRule(findArbitraryValues, "arbitraryValue"),
};

/** @type {import("eslint").Rule.RuleModule} */
const noSurfaceShadow = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "カード・ボタン・入力欄などの面に付ける影 (shadow-sm, shadow など) を禁止する",
    },
    schema: [],
    messages: {
      surfaceShadow:
        "`{{className}}` は使わない強さの影です。カードやリストの区切りは枠線 (border) で表し、影は付けません。メニューやダイアログのように浮く要素の影は部品に組み込み済みです。参照: src/design-system/foundations/Elevation.mdx（Storybook: Foundations/Elevation）",
    },
  },
  create: createClassRule(findDisallowedShadows, "surfaceShadow"),
};

/** @type {import("eslint").Rule.RuleModule} */
const noTightTypography = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "見出しの leading-none と、字間を詰める tracking-tight / tracking-tighter を禁止する",
    },
    schema: [],
    messages: {
      tightTypography:
        "`{{className}}` は使いません。見出しの行間は決まった組み合わせから選び（leading-none は和文が2行になると行が重なる）、字間は詰めません。参照: src/design-system/foundations/Typography.mdx「サイズと行間」（Storybook: Foundations/Typography）",
    },
  },
  create: createClassRule(findTightTypography, "tightTypography"),
};

/** @type {import("eslint").Rule.RuleModule} */
const noDialogContentWidth = {
  meta: {
    type: "suggestion",
    docs: {
      description: "DialogContent の幅を className で決めることを禁止する",
    },
    schema: [],
    messages: {
      dialogContentWidth:
        "`{{className}}` で DialogContent の幅を決めないでください。幅は size（確認ダイアログは size=\"confirm\"、入力フォームは既定）で選びます。それより広い中身はダイアログではなくページに置きます。参照: src/design-system/guidelines/Dialog.mdx「幅」（Storybook: UI/Dialog の「ガイドライン」）",
    },
  },
  create: createClassRule(findDialogContentWidths, "dialogContentWidth"),
};

/** @type {import("eslint").Rule.RuleModule} */
const noRawFormElement = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "共通部品がある <button> / <input> を生タグのまま className でスタイリングすることを禁止する",
    },
    schema: [],
    messages: {
      rawFormElement:
        "`<{{element}}>` を className でスタイリングせず、共通部品（src/app/components/ui/ の Button・Input・Checkbox）を使ってください。参照: src/app/components/ui/button.stories.tsx・input.stories.tsx（Storybook: UI/Button・UI/Input の「Docs」）",
    },
  },
  create: (context) => ({
    JSXOpeningElement: (node) => {
      const element = jsxElementName(node);
      if (!RAW_FORM_ELEMENTS.has(element)) return;
      if (!node.attributes.some(isClassAttribute)) return;
      context.report({ node, messageId: "rawFormElement", data: { element } });
    },
  }),
};

const plugin = {
  meta: { name: "design-system" },
  rules: {
    "no-palette-color": noPaletteColor,
    "no-arbitrary-value": noArbitraryValue,
    "no-surface-shadow": noSurfaceShadow,
    "no-tight-typography": noTightTypography,
    "no-dialog-content-width": noDialogContentWidth,
    "no-raw-form-element": noRawFormElement,
  },
};

export default plugin;
