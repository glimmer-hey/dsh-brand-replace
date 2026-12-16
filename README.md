# Brand replacement for DeepSeek Harness

Replace the brand name next to the whale in the sidebar with your own text or image.
The whale mark itself is left untouched, and you can go back to the original look at any time.

![icon](icon.svg)

## Features

- **Three display modes** — keep the native DeepSeek branding (default), show your own text, or show an image.
- **Light and dark aware** — upload one image per theme and it switches automatically with the theme.
- **Adjustable** — height (12–48 px) and the gap to the whale icon (0–80 px).
- **Live preview** — see the result for both themes while you edit; changes apply immediately.
- **Local only** — settings and images are stored in your browser (localStorage). Nothing is uploaded, and the plugin needs no Host permission.
- **Reversible** — switch back to *Follow native* or uninstall the plugin; the original branding returns.

## Install

1. Open **Settings → Plugins** in DeepSeek Harness.
2. Use the install entry and supply this repository's URL: `https://github.com/glimmer-hey/dsh-brand-replace`
3. Enable the plugin.

For local development you can install from the checked-out directory instead of the URL.

## Usage

Open **Settings → Brand**:

| Option | What it does |
|---|---|
| Follow native | Leaves the sidebar untouched (default) |
| Text | Replaces the brand text with your own string; colour follows the theme |
| Image | Uses your uploaded image; one file for the dark theme (light artwork) and one for the light theme (dark artwork) |

Height and gap sliders apply to the text and image modes. **Reset to defaults** returns to *Follow native*.

## How it works

The plugin registers into the `sidebar.brand.name` slot (a single-occupancy cell) with a lower
priority than the shipped entry, so it only takes over when you actually choose text or image.
In *Follow native* mode it does not register at all, which is why the default look is identical
to stock DeepSeek Harness. Uploaded images are downscaled to three times the display height
before being stored, to keep browser storage small.

## Privacy and permissions

- No network requests, no Host-side code, no file-system access.
- Images are read by the browser's file picker and stored as data URLs in this browser profile.
- Clearing site data or uninstalling the plugin removes them.

## Updating

Pull the latest commit and reinstall through the same install entry, or let the plugin manager
reload the package. Version history and change notes live in [CHANGELOG.md](CHANGELOG.md);
bump the version there and in `package.json` together.

## Compatibility

Requires DeepSeek Harness `0.3.0-0` or newer (`<1.0.0`).

## Disclaimer

This is an independent, unofficial plugin. It is not affiliated with, endorsed by, or sponsored by
DeepSeek. "DeepSeek" and the whale mark are trademarks of their respective owner and are used here
only to describe the host application. This package contains no DeepSeek logo or brand artwork:
the default mode renders nothing, and the built-in default text is plain type.

## License

MIT — see [LICENSE](LICENSE).

See [CHANGELOG.md](CHANGELOG.md) for release history.
