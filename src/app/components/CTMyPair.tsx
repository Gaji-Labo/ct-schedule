import { User } from "@/app/actions";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CT } from "@/src/utils/member";
import { Headphones } from "lucide-react";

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
 * 祝日の週は祝日名、相手がいない週は「お休み」、本人が参加していない週は何も出さない。
 */
export const CTMyPair = ({ schedule, me }: Props) => {
  const partner = schedule.isHoliday ? undefined : findPartner(schedule, me);
  if (!schedule.isHoliday && partner === undefined) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-highlight-current p-4">
      <div className="flex flex-wrap items-center gap-4">
        <time dateTime={schedule.date} className="text-sm font-medium">
          {schedule.date}
        </time>
        {schedule.isHoliday ? (
          <Badge className="rounded-full bg-status-rest text-status-rest-foreground hover:bg-status-rest">
            {schedule.holidayName}
          </Badge>
        ) : partner ? (
          <div className="flex items-center gap-2">
            <UserAvatar user={partner} size="lg" />
            <span className="text-lg font-semibold">{partner.slack_display_name}</span>
          </div>
        ) : (
          <Badge className="rounded-full bg-status-rest text-status-rest-foreground hover:bg-status-rest">
            お休み
          </Badge>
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
