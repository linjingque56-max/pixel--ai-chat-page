# 像素魔毯页 · 设计契约

改样式或复刻此页面前读这份文件。所有数值都在模板 `static/index.html` 内，以下为意图与关键参数。

## 1. 页面骨架

```
#landing                         一级界面（无说明文案）
├── .logo                         标题（像素字，金色像素投影）
└── .cards                        三张卡片，grid 三列；每张：canvas 像素图标 + .card-name
#chatview                        二级界面
├── .hud                          返回 / 模式徽章 / 在线灯 / 模型选择 / 历史 / 新会话 / 主题
├── .carpet-shell                 魔毯对话框
│   ├── svg.carpet-path           每帧重算的波纹毯面（编织 pattern）
│   ├── canvas#critters           毯面生物，按毯面路径裁剪
│   ├── .carpet-glint             巡游高光
│   └── #output                   对话内容，直接铺在毯上
└── .composer-wrap                可拖拽高度的输入区（附件条 + 文本域 + 附件 + 发送）
```

一级界面只允许出现标题与三张卡片；二级界面不出现任何使用说明、示例或页脚。这是产品决定，不是遗漏。

## 2. 字体

- `--pxc: 'PixelUI', 'Press Start 2P', monospace`：**所有界面文案**（logo、`.card-name`、HUD、徽章、按钮、历史、空状态）。
- `--px: 'Press Start 2P', 'PixelUI', monospace`：拉丁/符号按钮与小标签。
- `--bd: 'DotGothic16', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`：**只用于**输入框 `#input` 与专家输出 `#output`（含 `.lvl`、`.p`、附件名）。
- PixelUI 使用 Fusion Pixel 12px（`static/fonts/pixel-ui.woff2`，SIL OFL 1.1，679KB，常用简体中文 + ASCII）；许可证 `OFL.txt` 与字体同目录，可随页面公开分发。12px 像素字体在 12/24/36px 整数倍下最清晰。
- 字号按 2px 网格（10/12/13/13.5/14.5px），卡名 12px、字距 2px、居中。

## 3. 配色（像素 3D）

深色（默认）：
```
--bg #16132f  --bg2 #2b2560  --pn #2d2858  --ink #07051a  --tx #f4f1ff
--gold #ffd23f  --teal #3ddc97  --pink #ff7aa9  --blue #7aa7ff
--carpet-bg #332d5e  --carpet-a rgba(255,210,63,.16)  --carpet-line rgba(244,241,255,.12)
--critter #221d40  --ask-bg #4b2b55  --ask-bg2 #3c2347  --ask-fg #ffe6f2
```
亮色（`html[data-theme="light"]`）：
```
--bg #9fdcff  --bg2 #e4f6ff  --pn #fff1cf  --ink #2a2140  --tx #2a2140
--carpet-bg #fff6e0  --carpet-a rgba(255,184,0,.28)  --critter #e3d3b2
--ask-bg #ffd3e1  --ask-bg2 #ffe8f0  --ask-fg #2a2140
```
像素边框 4px（小件 3px/2px）、内嵌明暗 bevel、硬投影 `0 6px 0 var(--ink)`；圆角一律 0。

## 4. 魔毯动画

- `buildPath(w,h,t,phase,pulse,px)` 每帧生成路径：上边 `24`、下边 `h-24`，双正弦叠加，振幅 `min(5, h*0.03)`；高光脉冲时叠加高斯鼓包（峰值 `min(14, h*0.14)`）。
- 高光每 3–6.8 秒随机巡游一次，周期 1.4 秒。
- 帧率限制约 30fps（`now-lastFrame<33` 跳过），`prefers-reduced-motion` 下停住波形与生物，页面仍可用。
- 毯面用 16px 编织 `pattern`；canvas 必须叠在 svg 之上、`#output` 之下。

## 5. 像素生物

- 全部为 ASCII 精灵（`#` 为实体），逐格 `fillRect`，颜色取 `--critter`（主题切换时刷新）。canvas 内部尺寸 = CSS 像素，`image-rendering: pixelated`；**canvas 自身不设 opacity**，透明度逐只控制。
- 体型与速度（`CRITTER_DEFS`）：
  | 生物 | 精灵 | 格大小 | 速度 px/s | alpha |
  |---|---|---|---|---|
  | 小幽灵 | 11×6，2 帧 | 2–4 | 80–150 | .62 |
  | 眼球 | 9×8，2 帧 | 2–5 | 65–130 | .60 |
  | 猫头鹰 | 10×11，2 帧 | 3–6 | 38–72 | .58 |
  | 蝙蝠 | 11×6，2 帧 | 3–6 | 42–80 | .58 |
  | 雷龙 | 36×20 | ≈0.8–1.1×毯宽 | 26–46 | .34 |
  | 龙爪 | 30×21 | 高度≈1.8×毯高 | 46–72 | .30 |
- 生成：首只约 3.2s 后出现，此后每 7–15s 一只，最多 3 只；场上没有巨型生物时才有 8% 龙爪 / 12% 雷龙，其余为小中型。
- 巨型生物被毯面路径裁剪，只露在毯内；龙爪以底边对齐毯底（`y = h - sh*s + s/2`），观感是巨爪从上方探入。
- 帧动画 320ms（巨型 900ms）；小中型带轻微上下浮动；水平镜像按 `dir` 逐行翻转，出场/退场在屏幕外。

## 6. 对话与输入

- 用户提问：`<details class="ask">`，摘要条与展开全文都用**不透明** `--ask-bg` / `--ask-bg2`；禁止半透明、毛玻璃。
- 输出渲染：`#`→金色块标题、`##`→青色左线标题、`###`→弱化小字、`-`→方块列表；空行留 7px 间距。
- 标题识别必须兼容 **`#标题`（无空格）** 与 `# 标题`；专家提示词示例常写成 `#待补充`，若要求空格会原样漏出 `#`。
- 输入区高度默认 116px，可拖拽 84px–min(45vh,380px)；金色拖拽把手。
- 附件：最多 5 个，文本合计 45 万字符、单文件 15 万；图片最多 4 张、单张 ≤2MB，读取为 dataURL 预览。
- 会话：进入任一卡片都算新会话（清除本地 session id）；同一页面内追问才带 `session_id` 续聊。服务端只按用户哈希目录保存会话，不做跨会话检索。

## 7. 服务端

- 端点：`/health`、`/api/app`、`/api/models`、`/api/modes`、`/api/ask`、`/api/result/:id`、`/api/history`、`/api/history/:sid`、`/fonts/*`、`/`。
- 首页每次请求读取后用 `<!--__APP_CONFIG__-->` 注入 `window.__APP__`（标题、占位符、模式名），`Cache-Control: no-store`。
- `claude -p --output-format stream-json --verbose --max-turns 30 --disallowedTools ...`，提示词 `--append-system-prompt`（或 `--agent`），模型 `--model`，续聊 `--resume`。
- 图片走 stream-json stdin（见 SKILL.md 的 stdin 延迟坑）。
- 安全边界：session id 正则、图片类型白名单 + base64 校验 + 大小上限、请求体上限、模型名白名单字符。
