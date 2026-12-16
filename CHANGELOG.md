# Changelog

All notable changes to this plugin are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/), and this project
adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.1.0] — 2026-12-16

### Changed

- 设置页改为单层面板：文字与图片同屏可编辑，不再需要先选择显示方式。
- 默认行为改为「留空即使用宿主默认」：文字与图片都为空时不接管外观；底部按钮相应改为
  **恢复宿主默认**，一键清空文字与两张图片。
- 文字与图片同时存在时，图片优先。

### Added

- 每个主题的图片可单独「更换」或「清除」，删除一张后另一张继续生效。

### Fixed

- 只设置一个主题的图片时，另一主题自动复用该图片，不再出现空白。

### Notes

- 配置键升级为 `config.v3`，旧版（v1/v2）设置不再继承，升级后回到宿主默认外观。

## [1.0.0] — 2026-12-16

### Added

- Settings page at **设置 → 品牌替换** with three display modes: follow native, text, image.
- Separate artwork for the light and dark themes, switched automatically.
- Adjustable height (12–48 px) and gap to the whale icon (0–80 px).
- Live preview for both themes while editing.
- Reset to defaults (back to the native branding).

### Fixed

- The manifest container field that declares `bundle` and `client` used the wrong key, which made
  the host skip the package with `declares no bundle in its package.json`. Corrected before the
  first public release.

### Notes

- The settings page, plugin metadata and package description are in Chinese; the English
  README is kept as `README.en.md`.

- Configuration is stored in the browser (localStorage); the plugin makes no network
  requests and needs no Host permission.
- Follow-native mode registers nothing, so the default appearance is identical to stock
  DeepSeek Harness.
- No DeepSeek logo or brand artwork is bundled.
- Configuration uses a new storage key (`config.v2`), so an earlier draft's settings do not
  carry over: the plugin starts in follow-native mode after upgrading.
