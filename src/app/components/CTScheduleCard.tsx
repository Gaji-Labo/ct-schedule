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
import { Headphones, Moon } from "lucide-react";

const CTScheduleItem = ({ user }: { user: User }) => (
  <div className="flex items-center gap-2 min-w-0">
    <UserAvatar user={user} size="sm" />
    <span className="font-medium text-sm truncate">
      {user.slack_display_name}
    </span>
  </div>
);

type Props = {
  schedule: CT;
  index: number;
  /**
   * ペアの並べ方。`stack` は縦に1列（横に送るカルーセル用）、
   * `grid` は md から2列・xl から3列（カードを横幅いっぱいに縦に並べる一覧 CTScheduleList 用）
   */
  pairLayout?: "stack" | "grid";
  /** カードの下に置く操作（CTの中止・再開など）。ログイン中だけ渡す */
  action?: React.ReactNode;
};

/** grid のときのタイル内の列。名前の2列を同じ幅にして、タイル同士でも2人目の位置をそろえる */
const PAIR_TILE_COLUMNS = "auto minmax(0, 1fr) auto minmax(0, 1fr) auto";

/** 祝日・手動スキップの週に、組み合わせの代わりに出す文言 */
export const getNoCTLabel = (schedule: CT): string | undefined => {
  if (schedule.isHoliday) return schedule.holidayName;
  if (schedule.isSkipped) return schedule.skipReason ?? "CTなし";
  return undefined;
};

export const CTScheduleCard = ({
  schedule,
  index,
  pairLayout = "stack",
  action,
}: Props) => {
  const isNoCTWeek = schedule.isHoliday || schedule.isSkipped;
  const isGrid = pairLayout === "grid";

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
      {/*
        番号 / 1人目 / × / 2人目 / ハドル の5列で、2人目の位置を行ごとにそろえる。
        stack: 各行は subgrid で列を共有する。
        grid: ペアをタイルにして横に並べ、タイルごとに同じ列幅（1fr）を持たせてそろえる
      */}
      <div
        className={
          isGrid ? "grid gap-2 md:grid-cols-2 xl:grid-cols-3" : "grid gap-y-2"
        }
        style={isGrid ? undefined : { gridTemplateColumns: "repeat(5, auto)" }}
      >
        {schedule.round?.map((pair, pairIndex) => (
          <div
            key={pairIndex}
            className={cn(
              "grid items-center gap-x-2 p-3 rounded-md",
              // stack は奇数行だけ面を付けて区切りを示す。grid は横にも並ぶので全タイルに面を付ける
              isGrid ? "bg-muted" : "col-span-5 grid-cols-subgrid odd:bg-muted",
            )}
            style={isGrid ? { gridTemplateColumns: PAIR_TILE_COLUMNS } : undefined}
          >
            <span className="text-right tabular-nums text-muted-foreground text-xs">
              {pairIndex + 1}
            </span>
            <CTScheduleItem user={pair[0]} />
            {pair[1] ? (
              <>
                <span className="text-center text-muted-foreground text-xs">
                  ×
                </span>
                <CTScheduleItem user={pair[1]} />
                {pair[1].slack_u_channel_id && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <a
                        href={`https://app.slack.com/huddle/${process.env.SLACK_WORKSPACE_ID}/${pair[1].slack_u_channel_id}`}
                        className="p-2 rounded-md border pointer justify-self-end"
                      >
                        <Headphones className="w-4 h-4 text-muted-foreground" />
                      </a>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>ハドルを開始</p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </>
            ) : (
              <>
                {/* × の列は空けて、2人目のアバターと同じ位置・同じ大きさの円に「お休み」を置く */}
                <span />
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-status-rest text-status-rest-foreground">
                    {/* 輪郭の線を足すと三日月の先がなまるので、塗りだけで描いてシャープにする */}
                    <Moon
                      className="h-5 w-5 fill-current"
                      strokeWidth={0}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-sm font-bold">お休み</span>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      {action && <div className="mt-auto flex justify-center pt-4">{action}</div>}
    </div>
  );
};
