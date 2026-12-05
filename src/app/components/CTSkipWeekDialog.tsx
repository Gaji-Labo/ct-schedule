"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input, InputErrorMessage } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { isSkipReasonTooLong, SKIP_REASON_MAX_LENGTH } from "@/src/utils/skip";
import { useId, useState } from "react";

type Props = {
  /** 週の日付（例: "2026/12/7(月)"） */
  date: string;
  /** 「中止する」を押したときに呼ぶ。失敗したら throw する（ダイアログは開いたまま） */
  onSkip: (reason: string) => Promise<void>;
};

/** "2026/12/7(月)" → "12/7(月)" */
export const toShortDate = (date: string) => date.replace(/^\d{4}\//, "");

/**
 * 「この週のCTを中止」ボタンと、理由を入れるダイアログ。
 * 本物の保存は CTSkipControl が onSkip で渡す（サーバーアクション addSkip）。
 */
export const CTSkipWeekDialog = ({ date, onSkip }: Props) => {
  const reasonId = useId();
  const reasonErrorId = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isReasonTooLong = isSkipReasonTooLong(reason);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setReason("");
    setOpen(nextOpen);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReasonTooLong) return;
    setIsSubmitting(true);
    try {
      await onSkip(reason);
      handleOpenChange(false);
    } catch {
      // 失敗の通知は onSkip の側で出す。入力を残したまま開いておく
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          この週のCTを中止
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{toShortDate(date)} のCTを中止しますか？</DialogTitle>
            <DialogDescription>全員のCTがなくなり、Slack 通知も送られません。翌週以降の組み合わせは変わりません</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor={reasonId}>中止の理由（任意）</Label>
            <Input
              id={reasonId}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="例: 定例延長"
              aria-invalid={isReasonTooLong}
              aria-describedby={isReasonTooLong ? reasonErrorId : undefined}
            />
            {isReasonTooLong && (
              <InputErrorMessage id={reasonErrorId}>
                理由は{SKIP_REASON_MAX_LENGTH}文字以内で入力してください（{reason.trim().length}/{SKIP_REASON_MAX_LENGTH}）
              </InputErrorMessage>
            )}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">キャンセル</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting || isReasonTooLong}>
              {isSubmitting && <Spinner />}
              中止する
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
