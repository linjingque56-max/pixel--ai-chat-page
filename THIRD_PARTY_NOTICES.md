# Third-Party Components and Licenses

This skill's own code and documentation are released under the MIT license (see `LICENSE`). The bundled fonts and the fonts referenced at runtime are listed below.

## Fusion Pixel Font (bundled)

- File: `assets/template/static/fonts/pixel-ui.woff2`
- Version: Fusion Pixel 12px Proportional (zh_hans)
- Copyright: Copyright (c) 2022, TakWolf (https://takwolf.com)
- License: SIL Open Font License 1.1
- Full license text: `assets/template/static/fonts/OFL.txt`
- Project homepage: https://github.com/TakWolf/fusion-pixel-font

The OFL allows copying, distribution, and embedding together with software; the copyright notice and full license text above must be retained when distributing, and the font may not be sold by itself.

## Google Fonts (loaded at runtime)

The page loads the following fonts via `fonts.googleapis.com`; they are not bundled:

- DotGothic16 — SIL Open Font License 1.1
- Press Start 2P — SIL Open Font License 1.1

In offline environments the page falls back to system fonts (`PingFang SC` / `Microsoft YaHei` / `system-ui`); functionality is unaffected.

## Fonts Not Included

This skill does **not** include the Zpix font. Zpix charges for commercial use; for public distribution use the OFL font bundled in this package or obtain your own license.
