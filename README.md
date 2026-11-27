# 像素魔毯专家页 · pixel--ai-chat-page

把「模型 + 提示词」变成一个可直接使用的单专家网页：极简无说明、动态魔毯作为对话窗口、毯面飘过像素生物、界面使用中文像素字体。零前端构建、零依赖 Node 服务，直连 Claude Code CLI。

## 特性

- 三张模式卡片 + 魔毯对话页，页面不出现任何使用说明或示例文案
- 魔毯波纹与巡游高光实时动画，像素生物大小/速度/透明度不一，被毯面轮廓裁剪
- 界面文案用 Fusion Pixel 像素字体（OFL），输入与专家输出用可读字体
- 流式任务 + 轮询结果；同一会话续聊，新会话完全隔离记忆
- 支持图片（视觉）与文本附件、历史会话搜索
- 单文件 Node 服务，无需 npm install

## 环境要求

- Node.js ≥ 18
- 已安装并登录 Claude Code CLI（`claude` 在 PATH 中）
- 浏览器（Chrome / Edge / Safari / Firefox 现代版本）

## 安装

将压缩包解压到 Claude Code 的技能目录：

```bash
unzip pixel--ai-chat-page-public-v1.0.0.zip -d ~/.claude/skills/
```

得到 `~/.claude/skills/pixel--ai-chat-page/SKILL.md` 即可。也可以放到项目的 `.claude/skills/` 下。

之后在 Claude Code 里说「用像素魔毯风格做一个 XX 专家页」，技能会被自动加载；也可以按下面的手动流程使用。

## 快速开始（手动）

```bash
bash ~/.claude/skills/pixel--ai-chat-page/scripts/scaffold.sh ./my-expert \
  --port 8020 --model deepseek-v4.1-flash --title "我的专家"

# 写入提示词
vi ./my-expert/prompt.md

cd ./my-expert
node server.js
# 打开 http://127.0.0.1:8020
```

只需要两样东西：`prompt.md`（系统提示词）与 `config.json` 中的 `models`（模型名）。

## 配置

`config.json` 主要字段：

| 字段 | 说明 |
|---|---|
| `title` | 首页 logo 文案与页面标题 |
| `port` | 监听端口，默认 8019 |
| `models` | 模型名数组，第一个为默认，可在页面 HUD 切换 |
| `workspace` | `claude -p` 的工作目录，相对路径基于项目目录 |
| `promptFile` | 提示词文件，默认 `prompt.md` |
| `agent` | 非空时改用 `--agent <名称>`（需已安装对应 agent） |
| `modes` | 最多三个 `{id,label,badge,preamble}`，对应三张卡片 |

环境变量可覆盖：`PORT`、`EXPERT_MODELS`、`EXPERT_WORKSPACE`、`ANTHROPIC_MODEL`、`CONFIG_FILE`。修改 `config.json` 或 `prompt.md` 后重启服务。

## 目录结构

```
pixel--ai-chat-page/
├── SKILL.md                  # 技能说明（Claude 读取）
├── README.md                 # 本文件
├── LICENSE                   # MIT
├── THIRD_PARTY_NOTICES.md    # 字体许可
├── references/
│   └── design-contract.md    # 视觉/交互/服务端细节契约
├── scripts/
│   └── scaffold.sh           # 一键生成新页面
└── assets/template/
    ├── config.json
    ├── prompt.md
    ├── server.js
    └── static/
        ├── index.html
        └── fonts/pixel-ui.woff2 + OFL.txt
```

## 安全提示

服务默认监听 `0.0.0.0` 且没有登录鉴权，仅适合本机或可信内网。若要暴露到公网，请在反向代理层加认证与 HTTPS，并限制请求体大小；会话记录以明文 JSON 存在 `data/sessions/`，不要存放敏感信息。

## 许可

- 本技能代码与文档：MIT（见 `LICENSE`）
- 随附界面字体：Fusion Pixel 12px，SIL OFL 1.1（见 `THIRD_PARTY_NOTICES.md` 与 `assets/template/static/fonts/OFL.txt`）
- 运行时加载的 DotGothic16 / Press Start 2P 来自 Google Fonts，均为 OFL
