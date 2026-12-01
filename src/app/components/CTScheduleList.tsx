import { CTScheduleCard } from "@/components/CTScheduleCard";
import type { Schedule } from "@/src/utils/member";

type Props = {
  schedules: Schedule;
};

/**
 * 週ごとの組み合わせカードを、上から下へ1列に並べる一覧。
 * カードは横幅いっぱいに広げ、中のペアを md から2列・xl から3列に並べる（CTScheduleCard の pairLayout="grid"）。
 * 先頭（今週）のカードは CTScheduleCard の強調枠で示す。送りボタンは置かず、ページのスクロールで先の週を見る。
 */
export const CTScheduleList = ({ schedules }: Props) => (
  <ol aria-label="CTの組み合わせ（週ごと）" className="grid gap-4">
    {schedules.map((schedule, index) => (
      <li key={schedule.date}>
        <CTScheduleCard schedule={schedule} index={index} pairLayout="grid" />
      </li>
    ))}
  </ol>
);
