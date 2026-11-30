import { User } from "@/app/actions";
import { UserAvatar } from "@/components/UserAvatar";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/src/lib/utils";
import { CT } from "@/src/utils/member";
import { Headphones } from "lucide-react";

const CTScheduleItem = ({ user }: { user: User }) => (
  <div className="flex items-center gap-2">
    <UserAvatar user={user} size="sm" />
    <span className="font-medium text-sm">{user.slack_display_name}</span>
  </div>
);

type Props = {
  schedule: CT;
  index: number;
  /** カードの下に置く操作（スキップする・取り消すなど）。ログイン中だけ渡す */
  action?: React.ReactNode;
};

/** 祝日・手動スキップの週に、組み合わせの代わりに出す文言 */
const getNoCTLabel = (schedule: CT): string | undefined => {
  if (schedule.isHoliday) return schedule.holidayName;
  if (schedule.isSkipped) return schedule.skipReason ?? "CTなし";
  return undefined;
};

export const CTScheduleCard = ({ schedule, index, action }: Props) => {
  const isNoCTWeek = schedule.isHoliday || schedule.isSkipped;

  return (
    <div
      className={cn(
        "border rounded-lg p-4 flex-shrink-0 min-w-[300px]",
        // 操作 (action) をカードの下端にそろえる
        "flex flex-col",
        index === 0 && "border-2 border-highlight-current",
        isNoCTWeek && "bg-gray-100",
      )}
    >
      <h2 className="text-lg font-semibold leading-snug mb-4 text-center">
        <time dateTime={schedule.date}>{schedule.date}</time>
      </h2>
      {isNoCTWeek && (
        <Badge className="grid text-center bg-gray-400 rounded-full hover:bg-gray-400">
          {getNoCTLabel(schedule)}
        </Badge>
      )}
      <div className="flex flex-col gap-2">
        {schedule.round?.map((pair, pairIndex) => (
          <div
            key={pairIndex}
            className="flex items-center gap-2 p-3 bg-gray-50 rounded-md"
          >
            <span className="text-gray-400 text-xs">{pairIndex + 1}</span>
            <CTScheduleItem user={pair[0]} />
            {pair[1] ? (
              <>
                <span className="text-gray-400 text-xs">×</span>
                <CTScheduleItem user={pair[1]} />
                {pair[1].slack_u_channel_id && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <a
                        href={`https://app.slack.com/huddle/${process.env.SLACK_WORKSPACE_ID}/${pair[1].slack_u_channel_id}`}
                        className="p-2 rounded-md border pointer ml-auto"
                      >
                        <Headphones className="w-4 h-4 text-gray-500" />
                      </a>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>ハドルを開始</p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </>
            ) : (
              <Badge className="bg-gray-400 rounded-full hover:bg-gray-400">
                お休み
              </Badge>
            )}
          </div>
        ))}
      </div>
      {action && <div className="mt-auto flex justify-center pt-4">{action}</div>}
    </div>
  );
};
