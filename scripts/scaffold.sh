#!/usr/bin/env bash
# Usage: scaffold.sh <target-dir> [--port 8019] [--model m1,m2] [--title Title] [--workspace dir] [--prompt prompt-file]
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TPL="$SKILL_DIR/assets/template"

TARGET="${1:-}"; shift || true
if [ -z "$TARGET" ]; then
  echo "Usage: scaffold.sh <target-dir> [--port 8019] [--model m1,m2] [--title Title] [--workspace dir] [--prompt prompt-file]" >&2
  exit 1
fi

PORT=8019
MODEL="deepseek-v4.1-flash"
TITLE="Expert"
WORKSPACE=""
PROMPT_SRC=""

while [ $# -gt 0 ]; do
  case "$1" in
    --port) PORT="$2"; shift 2 ;;
    --model) MODEL="$2"; shift 2 ;;
    --title) TITLE="$2"; shift 2 ;;
    --workspace) WORKSPACE="$2"; shift 2 ;;
    --prompt) PROMPT_SRC="$2"; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 1 ;;
  esac
done

if [ -d "$TARGET" ] && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ]; then
  echo "Target directory is not empty, aborting: $TARGET" >&2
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

echo "Generated: $TARGET"
echo "Next steps:"
echo "  1. Edit $TARGET/prompt.md with the full system prompt (rename modes / add preamble in config.json)"
echo "  2. Start: cd $TARGET && node server.js"
echo "  3. Check: curl -s http://127.0.0.1:$PORT/health"
