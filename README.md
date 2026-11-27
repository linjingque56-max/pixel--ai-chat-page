# Pixel Magic Carpet AI Chat Page · pixel--ai-chat-page

Turn any "model + prompt" into a ready-to-use single-expert web page: minimalist with zero instructional copy, a dynamic magic carpet as the conversation window, pixel critters drifting across the carpet, and a pixel-font UI. Zero frontend build, zero Node dependencies, connects directly to the Claude Code CLI.

## Features

- Three mode cards + magic carpet chat view — the page never shows usage instructions or sample copy
- Real-time carpet ripple and patrol-glint animation; pixel critters vary in size/speed/opacity and are clipped by the carpet outline
- UI copy uses the Fusion Pixel font (OFL); chat input and expert output use a readable font
- Streaming jobs + result polling; follow-ups continue the same session, new sessions have fully isolated memory
- Supports image (vision) and text attachments, plus session history search
- Single-file Node server, no `npm install` needed

## Requirements

- Node.js ≥ 18
- Claude Code CLI installed and logged in (`claude` on PATH)
- A modern browser (Chrome / Edge / Safari / Firefox)

## Installation

Unzip the package into the Claude Code skills directory:

```bash
unzip pixel--ai-chat-page-public-v1.0.0.zip -d ~/.claude/skills/
```

You should end up with `~/.claude/skills/pixel--ai-chat-page/SKILL.md`. It can also be placed under the project's `.claude/skills/`.

Afterwards, say "make me a XX expert page in the pixel magic carpet style" in Claude Code and the skill loads automatically; you can also follow the manual flow below.

## Quick Start (Manual)

```bash
bash ~/.claude/skills/pixel--ai-chat-page/scripts/scaffold.sh ./my-expert \
  --port 8020 --model deepseek-v4.1-flash --title "My Expert"

# Write your prompt
vi ./my-expert/prompt.md

cd ./my-expert
node server.js
# Open http://127.0.0.1:8020
```

Only two things are required: `prompt.md` (the system prompt) and `models` in `config.json`.

## Configuration

Main fields of `config.json`:

| Field | Description |
|---|---|
| `title` | Homepage logo text and page title |
| `port` | Listening port, default 8019 |
| `models` | Array of model names; first is the default, switchable in the page HUD |
| `workspace` | Working directory for `claude -p`; relative paths resolve against the project directory |
| `promptFile` | Prompt file, default `prompt.md` |
| `agent` | When non-empty, switches to `--agent <name>` (the corresponding agent must be installed) |
| `modes` | Up to three `{id,label,badge,preamble}` entries, mapping to the three cards |

Environment variable overrides: `PORT`, `EXPERT_MODELS`, `EXPERT_WORKSPACE`, `ANTHROPIC_MODEL`, `CONFIG_FILE`. Restart the server after editing `config.json` or `prompt.md`.

## Directory Structure

```
pixel--ai-chat-page/
├── SKILL.md                  # Skill description (read by Claude)
├── README.md                 # This file
├── LICENSE                   # MIT
├── THIRD_PARTY_NOTICES.md    # Font licenses
├── references/
│   └── design-contract.md    # Visual/interaction/server-side design contract
├── scripts/
│   └── scaffold.sh           # One-command new page generator
└── assets/template/
    ├── config.json
    ├── prompt.md
    ├── server.js
    └── static/
        ├── index.html
        └── fonts/pixel-ui.woff2 + OFL.txt
```

## Security Notice

The server listens on `0.0.0.0` by default with no authentication — it is intended for localhost or a trusted intranet only. To expose it publicly, add authentication and HTTPS at the reverse proxy layer and limit request body size. Session logs are stored as plaintext JSON in `data/sessions/`; do not keep sensitive information there.

## License

- Skill code and documentation: MIT (see `LICENSE`)
- Bundled UI font: Fusion Pixel 12px, SIL OFL 1.1 (see `THIRD_PARTY_NOTICES.md` and `assets/template/static/fonts/OFL.txt`)
- Runtime-loaded DotGothic16 / Press Start 2P come from Google Fonts, both under the OFL
