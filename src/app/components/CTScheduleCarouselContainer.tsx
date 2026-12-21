"use client";

import { addSkip, removeSkip } from "@/app/actions";
import { CTScheduleCarousel } from "@/components/CTScheduleCarousel";
import { CTSkipWeekDialog, toShortDate } from "@/components/CTSkipWeekDialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { CT, Schedule } from "@/src/utils/member";
import { toSkipDate } from "@/src/utils/skip";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

/** 1週分のスキップの操作。祝日の週は何も出さない */
const CTSkipControl = ({ schedule }: { schedule: CT }) => {
  const router = useRouter();
  const [isCanceling, setIsCanceling] = useState(false);

  if (schedule.isHoliday) return null;

  const skipDate = toSkipDate(schedule.date);

  if (schedule.isSkipped) {
    const handleCancel = async () => {
      setIsCanceling(true);
      try {
        await removeSkip(skipDate);
        toast.success(`${toShortDate(schedule.date)} のCTを再開しました`);
        router.refresh();
      } catch (error) {
        toast.error("再開できませんでした");
        console.error(error);
      } finally {
        setIsCanceling(false);
      }
    };

    return (
      <Button variant="outline" size="sm" onClick={handleCancel} disabled={isCanceling}>
        {isCanceling && <Spinner />}
        この週のCTを再開
      </Button>
    );
  }

  const handleSkip = async (reason: string) => {
    try {
      await addSkip(skipDate, reason);
      toast.success(`${toShortDate(schedule.date)} のCTを中止しました`);
      router.refresh();
    } catch (error) {
      toast.error("中止できませんでした");
      console.error(error);
      throw error;
    }
  };

  return <CTSkipWeekDialog date={schedule.date} onSkip={handleSkip} />;
};

type Props = {
  schedules: Schedule;
  /** ログイン中なら true。各カードにスキップの操作を出す */
  canEditSkip: boolean;
};

/** トップページのカルーセル。ログイン中だけ、各カードにスキップの操作を足す */
export const CTScheduleCarouselContainer = ({ schedules, canEditSkip }: Props) => (
  <CTScheduleCarousel
    schedules={schedules}
    renderAction={
      canEditSkip ? (schedule) => <CTSkipControl schedule={schedule} /> : undefined
    }
  />
);
