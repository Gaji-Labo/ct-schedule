import nextPlugin from "@next/eslint-plugin-next";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";
import storybook from "eslint-plugin-storybook";
import designSystem from "./eslint/design-system-plugin.mjs";

export default [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "dist/**",
      "build/**",
      "storybook-static/**",
    ],
  },
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      "@next/next": nextPlugin,
      "@typescript-eslint": typescriptEslint,
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
    },
  },
  ...storybook.configs["flat/recommended"],

  // デザインシステム準拠チェック (ルールの意図は Storybook の Foundations の MDX。索引は docs/design/rules.md)
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "design-system": designSystem },
    rules: {
      "design-system/no-palette-color": "error",
      "design-system/no-arbitrary-value": "error",
      "design-system/no-surface-shadow": "error",
      "design-system/no-tight-typography": "error",
      "design-system/no-dialog-content-width": "error",
      "design-system/no-raw-form-element": "error",
    },
  },
  {
    // shadcn/ui の生成コードは配置計算などで任意値を使い、共通部品そのものとして生タグをスタイリングするため対象外
    files: ["src/app/components/ui/**"],
    rules: {
      "design-system/no-arbitrary-value": "off",
      "design-system/no-raw-form-element": "off",
    },
  },
  {
    // 既知の違反 (デザインシステム導入前のコード)。置き換えたらこのリストから外す
    files: [
      "src/app/components/CTScheduleCard.tsx",
      "src/app/components/SigninWithSlackButton.tsx",
      "src/app/components/ui/dialog.tsx",
    ],
    rules: { "design-system/no-palette-color": "warn" },
  },
  {
    files: [
      "src/app/components/CTScheduleCard.tsx",
    ],
    rules: { "design-system/no-arbitrary-value": "warn" },
  },
  {
    files: [
      "src/app/components/SigninWithSlackButton.tsx",
    ],
    rules: { "design-system/no-raw-form-element": "warn" },
  },
];
