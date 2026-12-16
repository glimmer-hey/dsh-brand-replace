# Changelog

All notable changes to this plugin are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/), and this project
adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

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
