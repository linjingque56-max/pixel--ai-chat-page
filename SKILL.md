---
name: pixel--ai-chat-page
description: 把任意专家提示词 + 模型包装成「像素魔法毯」极简对话网页：页面没有任何说明文案，魔毯本身就是对话窗口，毯面不时飘过像素生物，界面全部使用像素字体；自带零依赖 Node 服务，直连 `claude -p`，支持流式结果、单会话记忆隔离、图片与文本附件、历史记录。只要用户想要像素风专家页 / AI 对话皮肤 / 魔法毯或哈利波特风格界面，或提到像素字体、像素生物、魔毯互动窗口、把提示词变成网页，就使用本技能，即使没有明确说「做个页面」。
---

# 像素魔毯专家页

把「模型 + 提示词」变成一个可直接使用的单一专家网页。页面风格与交互是硬约束：极简、无说明、魔毯窗口、像素生物、像素字体。服务端零依赖，仅需 Node ≥ 18 与 Claude Code CLI。

## 交付物

目标目录结构（由脚手架生成，`assets/template/` 为模板）：

```
<目标目录>/
├── config.json        # 标题、端口、模型、工作区、三个模式
├── prompt.md          # 系统提示词（用户唯一必填的内容）
├── server.js          # 零依赖 HTTP 服务，调用 claude -p
├── static/index.html  # 像素魔毯单页
├── static/fonts/pixel-ui.woff2   # Fusion Pixel 12px (OFL)
└── data/sessions/     # 运行后生成的会话记录
```

## 工作流

### 1. 收集最少参数
- `title`：页面标题（logo 文字），例如「逻辑梳理专家」。
- `port`：默认 8019；先 `curl /health` 或 `ss -ltn` 确认未被占用。
- `model`：一个或多个模型名，逗号分隔；第一个为默认。不确定就用 `deepseek-v4.1-flash`（支持图片）。
- `workspace`：`claude -p` 的工作目录，默认目标目录本身。
- `prompt`：完整系统提示词正文。
- 三张卡片的名称：默认「梳理 / 生成 / 实现」；用户没提就不要追问，直接沿用或按提示词语义改名。

只缺提示词时不必等待：先脚手架起来，占位 `prompt.md` 可后补。

### 2. 生成页面
```bash
bash <skill>/scripts/scaffold.sh <目标目录> \
  --port 8019 --model deepseek-v4.1-flash --title "标题" [--workspace <目录>]
```
目标目录必须为空，脚本不会覆盖已有内容。

### 3. 写入提示词
用 Write 覆盖 `<目标目录>/prompt.md`，内容就是用户的提示词。提示词通过 `--append-system-prompt` 传给 CLI（不依赖 `~/.claude/agents`，无需安装 agent）。若用户已有 agent md，可在 `config.json` 填 `agent` 字段改走 `--agent`。

### 4. 启动
```bash
cd <目标目录> && nohup node server.js > server.log 2>&1 &
```
重启前先用 `ss -ltnp 'sport = :<port>'` 或 `ps -eo pid,args | grep <目标目录>` 定位**本服务**的 node 进程再 kill；不要用宽泛的 `pkill -f node`，避免误杀其他服务。

### 5. 验证
- `curl -s http://127.0.0.1:<port>/health` 返回 `{"ok":true,...}`。
- `curl -s http://127.0.0.1:<port>/api/app` 返回标题与三个模式名。
- 首页包含注入的 `window.__APP__` 与 `id="critters"`。
- `/fonts/pixel-ui.woff2?v=1` 返回 200。
- 真实验证一次 `POST /api/ask`（问题用一句话），确认 `status=done` 且 `answer` 非空；再发同一 `session_id` 的追问确认记忆，换新会话确认不共享。
- 没有浏览器时，只能做代码级验证，必须向用户说明「动画与排版未做实际视觉预览」。

## 视觉与交互契约（必须保留）

以下规则是这个页面的核心，改版时不要为了「更完整」而破坏：

- **极简、零说明**：首页只有标题 + 三张卡片；对话页只有 HUD、魔毯、输入区。不写欢迎语、使用说明、示例提示、页脚。
- **魔毯即对话窗口**：专家输出直接铺在动态魔毯上（波纹路径每帧重算，带巡游高光），不是普通聊天气泡。
- **像素生物伴随**：毯面不时飘过深一号的像素剪影（幽灵、蝙蝠、眼球、猫头鹰、巨型雷龙、比魔毯更大的龙爪），大小/速度/透明度不一，被魔毯轮廓裁剪。
- **像素字体分工**：除输入输出外，logo、卡名、HUD、徽章、按钮、历史、空状态全部用中文像素字体 `--pxc`（PixelUI，Fusion Pixel 12px）；对话输入框与专家输出正文用 `--bd`（DotGothic16）保证可读性。
- **输入气泡不透明**：魔毯上的用户提问块用 `--ask-bg` / `--ask-bg2` 纯色，禁止半透明。
- **三卡同基线**：三个模式名居中显示在卡片底部，同一水平线。
- **会话记忆隔离**：切换卡片 / 新会话都会丢弃本地 session id，新会话不共享任何上下文；只有同一会话内的追问才 `--resume`。服务端会话按用户哈希目录存储。
- **回复渲染**：`#一级`/`# 一级`、`##二级`、`- 列表` 都转为像素风标题/列表（兼容无空格），其他按段落；支持 `**粗体**` 与反引号。

细节参数（配色、动画帧率、生物精灵、字体变量）见 `references/design-contract.md`，改样式前先读。

## 配置说明

`config.json`：
```json
{
  "title": "专家",
  "port": 8019,
  "models": ["deepseek-v4.1-flash"],
  "defaultModel": "deepseek-v4.1-flash",
  "workspace": ".",
  "promptFile": "prompt.md",
  "agent": "",
  "placeholder": "",
  "modes": [
    { "id": "m1", "label": "梳理", "badge": "梳理", "preamble": "" }
  ]
}
```
- `modes` 最多三个，对应三张卡片；`label` 是卡名，`badge` 是对话页顶部徽章。
- `preamble` 非空时会拼在用户问题前，仅模型可见；要求模型不得复述该标记。
- 环境变量可覆盖：`PORT`、`EXPERT_MODELS`、`EXPERT_WORKSPACE`、`ANTHROPIC_MODEL`、`CONFIG_FILE`。
- 改 `config.json` / `prompt.md` 后需重启服务。

## 已知坑

- 图片消息必须 `--input-format stream-json` + `--output-format stream-json`，stdin 写入一条 user 消息后**延迟约 1.2 秒再 `end()`**，立即 EOF 会被忽略。
- 子进程必须 `shell: false`：提示词是参数内容，经 shell 会被拆分或注入。
- `--disallowedTools` 已禁用全部工具，专家只输出文本。
- 界面字体为 Fusion Pixel 12px（SIL OFL 1.1，679KB，覆盖常用简体中文 + ASCII），可随技能自由分发；字体文件与 `OFL.txt` 在 `static/fonts/`。
- 12px 像素字体在 12/24/36px 整数倍下最清晰；UI 字号已按此设置。
- 单次调用超时 300 秒；请求体上限 14MB，最多 4 张图（每张 base64 ≤ 3.6MB）。

## 常见改动

- 换标题/模式名：只改 `config.json`，不用动 HTML。
- 换提示词：只改 `prompt.md`。
- 换主色/主题：改 `index.html` 顶部 `:root` 与 `html[data-theme="light"]` 的 CSS 变量。
- 新增生物：在 `CRITTER_DEFS` 增加 ASCII 帧（所有帧等宽等高），必要时改 `pickCritterDef()` 概率。
