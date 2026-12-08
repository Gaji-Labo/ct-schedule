#!/bin/zsh
# Skill improve-harness を手元で定期実行するための起動スクリプト（launchd から週 1 回呼ぶ）。
# 手動実行: zsh .claude/skills/improve-harness/run.sh [--force]
#   --force: 同じ日の 2 回目の起動を止めるガードを無視する
#   IMPROVE_HARNESS_REF=origin/<ブランチ>: main に入る前の Skill を試すとき、worktree を合わせる先を変える
#
# ふだんの作業ツリーには触らない。このリポジトリの隣に専用の worktree
# （<リポジトリ名>-improve-harness）を作り、origin/main の内容でそこから Claude を動かす。
# レポートは、隣にある implement-ui-reports の checkout を最新にして読ませる。

set -u

export PATH="$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"

REPO="${0:A:h:h:h:h}"
WORK="${REPO:h}/${REPO:t}-improve-harness"
REPORTS="${REPO:h}/implement-ui-reports"
MODEL="${IMPROVE_HARNESS_MODEL:-claude-opus-5-5}"
REF="${IMPROVE_HARNESS_REF:-origin/main}"
LOG_DIR="$HOME/Library/Logs/improve-harness"
TODAY="$(date +%Y-%m-%d)"
LOG_FILE="$LOG_DIR/$TODAY.log"
MARKER="$LOG_DIR/.last-run"

mkdir -p "$LOG_DIR"
log() { echo "[$(date '+%F %T')] $*" >> "$LOG_FILE"; }

# スリープ復帰時に launchd がもう一度起動したときなど、同じ日の 2 回目は何もしない
if [[ "${1:-}" != "--force" && -f "$MARKER" && "$(cat "$MARKER")" == "$TODAY" ]]; then
  log "skip: 今日はもう実行した"
  exit 0
fi

log "improve-harness start (repo=$REPO, ref=$REF)"

if ! git -C "$REPO" fetch --quiet origin >> "$LOG_FILE" 2>&1; then
  log "stop: origin を取ってこられなかった"
  exit 1
fi

# 専用の worktree を $REF（ふつうは origin/main）に合わせる。前回の変更が残っていたら、消さずに止まる
if [[ -d "$WORK" ]]; then
  if [[ -n "$(git -C "$WORK" status --porcelain)" ]]; then
    log "stop: $WORK にコミットしていない変更が残っている。中を確かめてから実行し直す"
    exit 1
  fi
  git -C "$WORK" checkout --quiet --detach "$REF" >> "$LOG_FILE" 2>&1 || { log "stop: worktree を $REF に合わせられなかった"; exit 1; }
else
  git -C "$REPO" worktree add --quiet --detach "$WORK" "$REF" >> "$LOG_FILE" 2>&1 || { log "stop: worktree を作れなかった"; exit 1; }
fi

if [[ ! -f "$WORK/.claude/skills/improve-harness/SKILL.md" ]]; then
  log "stop: $REF に Skill improve-harness がない"
  exit 1
fi

# レポートの checkout を最新にする。失敗しても、手元にある分で進める
if [[ -d "$REPORTS/.git" ]]; then
  git -C "$REPORTS" pull --quiet --ff-only >> "$LOG_FILE" 2>&1 || log "warn: $REPORTS を最新にできなかった。手元にある分を読む"
else
  log "warn: $REPORTS がない。Skill の中の bun run report:pull に任せる"
fi

# PR の作成に使う gh が、このリポジトリに書けるアカウントになっているか
# （リポジトリは公開なので、読めるだけでは確かめたことにならない）
SLUG="$(git -C "$REPO" remote get-url origin | sed -E 's#.*github\.com[:/]##; s#\.git$##')"
if [[ "$(gh api "repos/$SLUG" --jq .permissions.push 2>> "$LOG_FILE")" != "true" ]]; then
  log "stop: gh のアクティブなアカウントが $SLUG に書けない。gh auth status で確かめる"
  exit 1
fi

echo "$TODAY" > "$MARKER"
cd "$WORK" || exit 1

claude -p "Skill improve-harness（.claude/skills/improve-harness/SKILL.md）の手順を、最初から最後まで実行してください。人に質問せずに進め、最後に「6. 報告する」の内容を出力すること。レポートの checkout はこのディレクトリの隣（$REPORTS）にあります。" \
  --model "$MODEL" \
  --permission-mode auto \
  >> "$LOG_FILE" 2>&1

log "improve-harness end (exit=$?)"
