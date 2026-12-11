# Koloro

A lightweight, zero-dependency HTML color picker library with `rgba()` and Hex (`#rrggbb` / `#rrggbbaa`) support, opacity/alpha slider, and Shadow DOM style isolation.

## Quick Start

Include via CDN (jsDelivr) or download `koloro.min.js` directly - no CSS file or build step required:

```html
<input type="text" data-koloro value="rgba(59, 130, 246, 0.75)" />
<script src="https://cdn.jsdelivr.net/gh/warethis-dev/koloro@1.0.0/koloro.min.js"></script>
```

Any element with `data-koloro` is automatically initialized on `DOMContentLoaded`.

## Usage

### 1. Declarative (HTML attributes)

```html
<!-- Hex with alpha (#rrggbbaa when transparent, #rrggbb when opaque) -->
<input data-koloro value="#3b82f680" />

<!-- Output rgba() by default -->
<input data-koloro data-koloro-format="rgba" value="rgba(16, 185, 129, 0.8)" />

<!-- Dark theme, opaque-only -->
<input data-koloro data-koloro-theme="dark" data-koloro-alpha="false" value="#ec4899" />
```

### 2. Programmatic (Popover or Inline)

```html
<button id="swatch-btn" style="width: 36px; height: 36px;"></button>
<div id="inline-container"></div>

<script src="koloro.js"></script>
<script>
  // Popover attached to a button
  const picker = new Koloro('#swatch-btn', {
    color: 'rgba(99, 102, 241, 0.65)',
    format: 'rgba',
    onInput(color) {
      document.body.style.setProperty('--accent', color.rgba);
    }
  });

  // Inline picker rendered inside a container
  const inlinePicker = new Koloro('#inline-container', {
    inline: true,
    theme: 'auto',
    color: '#f59e0b'
  });
</script>
```

### 3. CommonJS / Bundlers

```js
const Koloro = require('./koloro.js');
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `color` | `string` | `target.value` or `'#3b82f6'` | Initial color (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()`). |
| `format` | `'hex' \| 'rgba' \| 'auto' \| 'hex8' \| 'hex6'` | `'hex'` | Output format. `'hex'` uses `#rrggbb` when opaque and `#rrggbbaa` when transparent. `'auto'` uses `#rrggbb` when opaque and `rgba(...)` when transparent. |
| `alpha` | `boolean` | `true` | Enable opacity/alpha slider and transparent output. |
| `inline` | `boolean` | `false` | Render directly inside `target` instead of a floating popover. |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'light'` | Color scheme (`'auto'` follows `prefers-color-scheme`). |
| `swatches` | `string[] \| false` | 16 presets | Preset color swatches, or `false` to hide. |
| `showCopy` | `boolean` | `true` | Show the Copy button. |
| `closeOnSelect` | `boolean` | `false` | Close popover when clicking a preset swatch. |
| `onInput` | `(color, instance) => void` | `null` | Fires continuously while dragging or typing. |
| `onChange` | `(color, instance) => void` | `null` | Fires when a drag finishes, swatch is clicked, or value is committed. |
| `onOpen` / `onClose` | `(instance) => void` | `null` | Popover lifecycle callbacks. |

## Color Object

Callbacks and `picker.getColor()` return:

```js
{
  r: 59, g: 130, b: 246, a: 0.75,
  h: 217, s: 76, v: 96,
  hex: '#3b82f6bf',
  hex6: '#3b82f6',
  hex8: '#3b82f6bf',
  rgb: 'rgb(59, 130, 246)',
  rgba: 'rgba(59, 130, 246, 0.75)',
  value: 'rgba(59, 130, 246, 0.75)' // formatted according to active format
}
```

## Methods

- `getColor()` - returns the current `KoloroColor` object.
- `setColor(str, { silent?: boolean })` - parses and applies any supported Hex or RGB/RGBA string.
- `setFormat(format)` - switches output format (`'hex'`, `'rgba'`, `'auto'`, `'hex8'`, `'hex6'`).
- `open()`, `close()`, `toggle()` - control popover visibility.
- `destroy()` - removes listeners and DOM elements.

## Theming

Customize CSS variables on the host element if needed:

```css
.koloro-host {
  --koloro-bg: #ffffff;
  --koloro-border: #e2e8f0;
  --koloro-text: #0f172a;
  --koloro-accent: #3b82f6;
  --koloro-radius: 10px;
  --koloro-width: 248px;
}
```
