"use client";

import { type FormEvent, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  /** 確定した検索語。空なら絞り込んでいない */
  query: string;
  /** 絞り込んだ結果の人数（参加と不参加の合計）。query が空のときは使わない */
  resultCount: number;
  /** 「検索」か Enter で確定したときに呼ぶ */
  onSearch: (query: string) => void;
  /** 「検索をやめる」を押したときに呼ぶ */
  onClear: () => void;
};

/**
 * メンバー一覧の検索。表示名か社員番号で、「参加」「不参加」の両方を絞り込む。
 * UI/Input「ガイドライン」に沿って、入力のたびではなく Enter か「検索」で確定してから絞り込む。
 * 絞り込み中は結果の人数と「検索をやめる」を出し、人数は読み上げでも伝える（role="status"）。
 */
export const MemberSearchForm = ({ query, resultCount, onSearch, onClear }: Props) => {
  const inputId = useId();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("q");
    onSearch(typeof value === "string" ? value.trim() : "");
  };

  return (
    <div className="grid gap-2">
      <form role="search" className="grid gap-2" onSubmit={handleSubmit}>
        <Label htmlFor={inputId}>メンバーを検索</Label>
        <div className="flex items-center gap-2 md:max-w-md">
          {/* key: 「検索をやめる」で query が空になったら入力欄も空に戻す */}
          <Input
            key={query}
            id={inputId}
            name="q"
            type="search"
            defaultValue={query}
            placeholder="例: yamada / 1003"
          />
          <Button type="submit" variant="outline">
            検索
          </Button>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">表示名か社員番号で探せます</p>
      </form>
      <div role="status" className="flex flex-wrap items-center gap-2 text-sm">
        {query !== "" && (
          <>
            <span>
              「{query}」に当てはまるメンバー：{resultCount}人
            </span>
            <Button type="button" variant="link" size="sm" onClick={onClear}>
              検索をやめる
            </Button>
          </>
        )}
      </div>
    </div>
  );
};
