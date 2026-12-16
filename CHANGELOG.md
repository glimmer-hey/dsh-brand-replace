# Changelog

All notable changes to this plugin are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/), and this project
adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.3.3] — 2026-12-16

### Changed

- 宿主兼容下限下探到 `0.2.2`，并补上 `0.2.3` 预发布子句；上界仍为 `0.3.0-rc.3`。
  `0.2.0` / `0.2.1` 不在范围内：那时宿主还没有 `settings.section` 插槽，装了也不会出现设置页。

## [1.3.2] — 2026-12-16

### Changed

- 宿主兼容范围改为 `>=0.3.0-0 <0.3.0-rc.4`，即支持到 `0.3.0-rc.3`。

## [1.3.1] — 2026-12-16

### Changed

- 图片宽度范围改为 0–200 px，默认 180 px（原为上限 360 px、默认自动）。
- 图片缩略图框放大到 132 × 44 px，便于分辨上传效果。

## [1.3.0] — 2026-12-16

### Added

- 对齐：左 / 中 / 右，对文字与图片都生效（需把「宽度」设为具体像素才看得出差别）。

### Changed

- 设置面板改为分组标题 + 两列标签布局，滑块右侧显示实时数值。
- 高度上限改为 24 px，默认 22 px。
- 配置按插件版本隔离：每次发行后回到默认设置，不再继承上一版的个人设置。

### Fixed

- 设定宽度时品牌位同时出现深浅两张图：图片的内联 `display` 覆盖了主题隐藏规则，已改由样式表控制。

## [1.2.1] — 2026-12-16

### Fixed

- 配置键升级后已填内容会丢失：读取时先把上一版配置里的文字与图片迁移过来，再清理旧键。

## [1.2.0] — 2026-12-16

### Added

- 文字支持字体选项：字体族（跟随宿主 / 无衬线 / 衬线 / 等宽）、字重（常规 / 半粗 / 粗体）与斜体。
- 图片支持填充方式：完整显示、拉伸满铺、等比满铺。
- 图片宽度可调（0–360 px，0 为按高度自动）。

### Changed

- 未填内容时，预览按宿主品牌名的真实参数（18 px / 600 / 0.04em）呈现，接近原生效果。
- 已设置图片时，文字输入框下方明确提示文字不会生效。

### Fixed

- 「拉伸满铺 / 等比满铺」此前无变化：品牌位是 inline-flex 收缩链，百分比宽度没有参照；改为按设定宽度渲染后生效。

### Notes

- 配置键升级为 `config.v5`，旧版设置不再继承。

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
