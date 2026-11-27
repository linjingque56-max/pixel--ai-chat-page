#!/usr/bin/env bash
# 用法：scaffold.sh <目标目录> [--port 8019] [--model m1,m2] [--title 标题] [--workspace 目录] [--prompt 提示词文件]
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TPL="$SKILL_DIR/assets/template"

TARGET="${1:-}"; shift || true
if [ -z "$TARGET" ]; then
  echo "用法：scaffold.sh <目标目录> [--port 8019] [--model m1,m2] [--title 标题] [--workspace 目录] [--prompt 提示词文件]" >&2
  exit 1
fi

PORT=8019
MODEL="deepseek-v4.1-flash"
TITLE="专家"
WORKSPACE=""
PROMPT_SRC=""

while [ $# -gt 0 ]; do
  case "$1" in
    --port) PORT="$2"; shift 2 ;;
    --model) MODEL="$2"; shift 2 ;;
    --title) TITLE="$2"; shift 2 ;;
    --workspace) WORKSPACE="$2"; shift 2 ;;
    --prompt) PROMPT_SRC="$2"; shift 2 ;;
    *) echo "未知参数：$1" >&2; exit 1 ;;
  esac
done

if [ -d "$TARGET" ] && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ]; then
  echo "目标目录非空，已中止：$TARGET" >&2
  exit 1
fi
mkdir -p "$TARGET"
cp -R "$TPL/." "$TARGET/"

if [ -n "$PROMPT_SRC" ]; then
  cp "$PROMPT_SRC" "$TARGET/prompt.md"
fi

[ -z "$WORKSPACE" ] && WORKSPACE="$TARGET"
WORKSPACE="$(cd "$WORKSPACE" 2>/dev/null && pwd || echo "$WORKSPACE")"

python3 - "$TARGET/config.json" "$PORT" "$MODEL" "$TITLE" "$WORKSPACE" <<'PY'
import json, sys
file, port, models, title, workspace = sys.argv[1:6]
cfg = json.load(open(file, encoding='utf8'))
cfg['port'] = int(port)
cfg['models'] = [m.strip() for m in models.split(',') if m.strip()]
cfg['defaultModel'] = cfg['models'][0] if cfg['models'] else cfg.get('defaultModel', '')
cfg['title'] = title
cfg['workspace'] = workspace
json.dump(cfg, open(file, 'w', encoding='utf8'), ensure_ascii=False, indent=2)
PY

echo "已生成：$TARGET"
echo "下一步："
echo "  1. 编辑 $TARGET/prompt.md 填入完整提示词（config.json 的 modes 可改名/加 preamble）"
echo "  2. 启动：cd $TARGET && node server.js"
echo "  3. 检查：curl -s http://127.0.0.1:$PORT/health"
