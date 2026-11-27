# 第三方组件与许可

本技能自身的代码与文档以 MIT 许可发布（见 `LICENSE`）。随附的字体与运行时引用的字体如下。

## Fusion Pixel Font（随附）

- 文件：`assets/template/static/fonts/pixel-ui.woff2`
- 版本：Fusion Pixel 12px Proportional（zh_hans）
- 版权：Copyright (c) 2022, TakWolf (https://takwolf.com)
- 许可：SIL Open Font License 1.1
- 许可证全文：`assets/template/static/fonts/OFL.txt`
- 项目主页：https://github.com/TakWolf/fusion-pixel-font

OFL 允许随软件一同复制、分发与嵌入；分发时须保留上述版权声明与许可证全文，且不得单独售卖字体。

## Google Fonts（运行时加载）

页面通过 `fonts.googleapis.com` 加载以下字体，未随包分发：

- DotGothic16 — SIL Open Font License 1.1
- Press Start 2P — SIL Open Font License 1.1

离线环境会回退到系统字体（`PingFang SC` / `Microsoft YaHei` / `system-ui`），页面功能不受影响。

## 未包含的字体

本技能**不包含** Zpix（最像素）字体。Zpix 对商业产品收费，公开分发请改用本包内的 OFL 字体或自行取得授权。
