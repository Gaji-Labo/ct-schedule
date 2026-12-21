import { User } from "@/app/actions";
import { UserAvatar } from "@/components/UserAvatar";
import { getNoCTLabel } from "@/components/CTScheduleCard";
import { Button } from "@/components/ui/button";
import type { CT } from "@/src/utils/member";
import { Headphones, Moon } from "lucide-react";

type Props = {
  /** 今週のスケジュール */
  schedule: CT;
  /** ログインしている本人 */
  me: User;
};

/** 今週の本人の相手。相手がいない（お休み）ときは null */
const findPartner = (schedule: CT, me: User): User | null | undefined => {
  const pair = schedule.round?.find(([a, b]) => a?.id === me.id || b?.id === me.id);
  if (!pair) return undefined;
  return pair[0]?.id === me.id ? pair[1] : pair[0];
};

/**
 * 今週の本人の CT の相手を1行で見せる。CT組み合わせ表の一番上に置く。
 * 相手のアバター・名前と、相手との Slack ハドルを始めるボタンを並べる。
 * 祝日・手動スキップの週は CTScheduleCard と同じ文言（祝日名・スキップの理由）、相手がいない週は「お休み」、
 * 本人が参加していない週は何も出さない。
 */
export const CTMyPair = ({ schedule, me }: Props) => {
  const noCTLabel = getNoCTLabel(schedule);
  const partner = noCTLabel === undefined ? findPartner(schedule, me) : undefined;
  if (noCTLabel === undefined && partner === undefined) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-highlight-current p-4">
      <div className="flex flex-wrap items-center gap-4">
        <time dateTime={schedule.date} className="text-sm font-medium">
          {schedule.date}
        </time>
        {noCTLabel !== undefined ? (
          <span className="text-lg font-semibold">{noCTLabel}</span>
        ) : partner ? (
          <div className="flex items-center gap-2">
            <UserAvatar user={partner} size="lg" />
            <span className="text-lg font-semibold">{partner.slack_display_name}</span>
          </div>
        ) : (
          // CTScheduleCard と同じく、相手のアバターと同じ位置・同じ大きさの円に月を置き、太字の「お休み」を添える
          <div className="flex items-center gap-2">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-status-rest text-status-rest-foreground">
              {/* 輪郭の線を足すと三日月の先がなまるので、塗りだけで描く */}
              <Moon className="h-7 w-7 fill-current" strokeWidth={0} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold">お休み</span>
          </div>
        )}
      </div>
      {partner?.slack_u_channel_id && (
        <Button asChild>
          <a
            href={`https://app.slack.com/huddle/${process.env.SLACK_WORKSPACE_ID}/${partner.slack_u_channel_id}`}
          >
            <Headphones />
            ハドルを開始
          </a>
        </Button>
      )}
    </div>
  );
};
