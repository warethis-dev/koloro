/*!
 * Koloro - Lightweight HTML color selector library
 * Copyright (c) 2026 Warethis Development
 * Released under the MIT License
 * https://opensource.org/licenses/MIT
 */
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Koloro = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var DEFAULT_SWATCHES = [
    '#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#10b981',
    '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#000000',
    '#64748b', '#ffffff', 'rgba(59, 130, 246, 0.5)', 'rgba(239, 68, 68, 0.5)'
  ];

  // --- Color Utilities ---

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function roundAlpha(a) {
    return Math.round(clamp(a, 0, 1) * 100) / 100;
  }

  function toHexByte(n) {
    return clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  }

  function hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 100) / 100;
    v = clamp(v, 0, 100) / 100;

    var c = v * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = v - c;
    var r1 = 0, g1 = 0, b1 = 0;

    if (h < 60) { r1 = c; g1 = x; b1 = 0; }
    else if (h < 120) { r1 = x; g1 = c; b1 = 0; }
    else if (h < 180) { r1 = 0; g1 = c; b1 = x; }
    else if (h < 240) { r1 = 0; g1 = x; b1 = c; }
    else if (h < 300) { r1 = x; g1 = 0; b1 = c; }
    else { r1 = c; g1 = 0; b1 = x; }

    return {
      r: Math.round((r1 + m) * 255),
      g: Math.round((g1 + m) * 255),
      b: Math.round((b1 + m) * 255)
    };
  }

  function rgbToHsv(r, g, b) {
    r = clamp(r, 0, 255) / 255;
    g = clamp(g, 0, 255) / 255;
    b = clamp(b, 0, 255) / 255;

    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var d = max - min;
    var h = 0;
    var s = max === 0 ? 0 : d / max;
    var v = max;

    if (d !== 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }

    return {
      h: Math.round(h),
      s: Math.round(s * 100),
      v: Math.round(v * 100)
    };
  }

  function parseChannel(token) {
    token = token.trim();
    if (token.endsWith('%')) {
      var pct = parseFloat(token.slice(0, -1));
      return isNaN(pct) ? NaN : clamp((pct / 100) * 255, 0, 255);
    }
    var num = parseFloat(token);
    return isNaN(num) ? NaN : clamp(num, 0, 255);
  }

  function parseAlpha(token) {
    token = token.trim();
    if (token.endsWith('%')) {
      var pct = parseFloat(token.slice(0, -1));
      return isNaN(pct) ? NaN : roundAlpha(pct / 100);
    }
    var num = parseFloat(token);
    return isNaN(num) ? NaN : roundAlpha(num);
  }

  function parseColor(input) {
    if (typeof input !== 'string') return null;
    var str = input.trim();
    if (!str) return null;

    // Hex: #RGB, #RGBA, #RRGGBB, #RRGGBBAA (with or without leading #)
    var hexMatch = str.match(/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
    if (hexMatch) {
      var hex = hexMatch[1];
      if (hex.length === 3 || hex.length === 4) {
        var r = parseInt(hex[0] + hex[0], 16);
        var g = parseInt(hex[1] + hex[1], 16);
        var b = parseInt(hex[2] + hex[2], 16);
        var a = hex.length === 4 ? roundAlpha(parseInt(hex[3] + hex[3], 16) / 255) : 1;
        return { r: r, g: g, b: b, a: a };
      }
      var r6 = parseInt(hex.slice(0, 2), 16);
      var g6 = parseInt(hex.slice(2, 4), 16);
      var b6 = parseInt(hex.slice(4, 6), 16);
      var a8 = hex.length === 8 ? roundAlpha(parseInt(hex.slice(6, 8), 16) / 255) : 1;
      return { r: r6, g: g6, b: b6, a: a8 };
    }

    // rgb(...) / rgba(...)
    var rgbMatch = str.match(/^rgba?\(\s*([^)]+)\s*\)$/i);
    if (rgbMatch) {
      var body = rgbMatch[1].trim();
      var rVal, gVal, bVal, aVal = 1;

      if (body.indexOf(',') !== -1) {
        var parts = body.split(',');
        if (parts.length !== 3 && parts.length !== 4) return null;
        rVal = parseChannel(parts[0]);
        gVal = parseChannel(parts[1]);
        bVal = parseChannel(parts[2]);
        if (parts.length === 4) aVal = parseAlpha(parts[3]);
      } else {
        // Space-separated CSS Color 4 syntax: rgb(r g b) or rgb(r g b / a)
        var slashParts = body.split('/');
        if (slashParts.length > 2) return null;
        var channels = slashParts[0].trim().split(/\s+/);
        if (channels.length !== 3) return null;
        rVal = parseChannel(channels[0]);
        gVal = parseChannel(channels[1]);
        bVal = parseChannel(channels[2]);
        if (slashParts.length === 2) aVal = parseAlpha(slashParts[1]);
      }

      if (isNaN(rVal) || isNaN(gVal) || isNaN(bVal) || isNaN(aVal)) return null;
      return {
        r: Math.round(rVal),
        g: Math.round(gVal),
        b: Math.round(bVal),
        a: aVal
      };
    }

    return null;
  }

  function formatColorObject(h, s, v, a, format, alphaEnabled) {
    var rgb = hsvToRgb(h, s, v);
    var alpha = alphaEnabled ? roundAlpha(a) : 1;
    var hex6 = '#' + toHexByte(rgb.r) + toHexByte(rgb.g) + toHexByte(rgb.b);
    var hex8 = hex6 + toHexByte(alpha * 255);
    var rgbStr = 'rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')';
    var rgbaStr = 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + alpha + ')';

    var value;
    if (format === 'rgba') {
      value = alphaEnabled ? rgbaStr : rgbStr;
    } else if (format === 'hex8') {
      value = hex8;
    } else if (format === 'hex6') {
      value = hex6;
    } else if (format === 'auto') {
      value = alpha < 1 ? rgbaStr : hex6;
    } else {
      // 'hex' (default)
      value = alpha < 1 ? hex8 : hex6;
    }

    return {
      r: rgb.r,
      g: rgb.g,
      b: rgb.b,
      a: alpha,
      h: Math.round(h),
      s: Math.round(s),
      v: Math.round(v),
      hex: alpha < 1 ? hex8 : hex6,
      hex6: hex6,
      hex8: hex8,
      rgb: rgbStr,
      rgba: rgbaStr,
      value: value
    };
  }

  // --- Styles ---

  var STYLES = [
    ':host {',
    '  --koloro-bg: #ffffff;',
    '  --koloro-surface: #f8fafc;',
    '  --koloro-border: #e2e8f0;',
    '  --koloro-text: #0f172a;',
    '  --koloro-muted: #64748b;',
    '  --koloro-accent: #3b82f6;',
    '  --koloro-radius: 10px;',
    '  --koloro-shadow: 0 12px 32px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.08);',
    '  --koloro-width: 248px;',
    '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
    '  font-size: 13px;',
    '  color: var(--koloro-text);',
    '  box-sizing: border-box;',
    '  display: inline-block;',
    '  user-select: none;',
    '}',
    ':host([data-theme="dark"]) {',
    '  --koloro-bg: #1e293b;',
    '  --koloro-surface: #0f172a;',
    '  --koloro-border: #334155;',
    '  --koloro-text: #f8fafc;',
    '  --koloro-muted: #94a3b8;',
    '  --koloro-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);',
    '}',
    '@media (prefers-color-scheme: dark) {',
    '  :host([data-theme="auto"]) {',
    '    --koloro-bg: #1e293b;',
    '    --koloro-surface: #0f172a;',
    '    --koloro-border: #334155;',
    '    --koloro-text: #f8fafc;',
    '    --koloro-muted: #94a3b8;',
    '    --koloro-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);',
    '  }',
    '}',
    '*, *::before, *::after { box-sizing: border-box; }',
    '.panel {',
    '  width: var(--koloro-width);',
    '  background: var(--koloro-bg);',
    '  border: 1px solid var(--koloro-border);',
    '  border-radius: var(--koloro-radius);',
    '  box-shadow: var(--koloro-shadow);',
    '  padding: 12px;',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 10px;',
    '}',
    '.panel.inline { box-shadow: none; }',
    '.sv-box {',
    '  position: relative;',
    '  width: 100%;',
    '  height: 150px;',
    '  border-radius: 6px;',
    '  overflow: hidden;',
    '  cursor: crosshair;',
    '  touch-action: none;',
    '  outline: none;',
    '}',
    '.sv-box:focus-visible, .slider:focus-visible {',
    '  box-shadow: 0 0 0 2px var(--koloro-accent);',
    '}',
    '.sv-white {',
    '  position: absolute; inset: 0;',
    '  background: linear-gradient(to right, #fff, rgba(255,255,255,0));',
    '}',
    '.sv-black {',
    '  position: absolute; inset: 0;',
    '  background: linear-gradient(to top, #000, rgba(0,0,0,0));',
    '}',
    '.sv-thumb {',
    '  position: absolute;',
    '  width: 14px; height: 14px;',
    '  border-radius: 50%;',
    '  border: 2px solid #fff;',
    '  box-shadow: 0 0 0 1px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(0,0,0,0.2);',
    '  transform: translate(-50%, -50%);',
    '  pointer-events: none;',
    '}',
    '.sliders-row {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 10px;',
    '}',
    '.preview-wrap {',
    '  position: relative;',
    '  width: 32px; height: 32px;',
    '  flex-shrink: 0;',
    '  border-radius: 6px;',
    '  overflow: hidden;',
    '  border: 1px solid var(--koloro-border);',
    '  background-image: linear-gradient(45deg, #cbd5e1 25%, transparent 25%),',
    '    linear-gradient(-45deg, #cbd5e1 25%, transparent 25%),',
    '    linear-gradient(45deg, transparent 75%, #cbd5e1 75%),',
    '    linear-gradient(-45deg, transparent 75%, #cbd5e1 75%);',
    '  background-size: 10px 10px;',
    '  background-position: 0 0, 0 5px, 5px -5px, -5px 0;',
    '}',
    '.preview-color {',
    '  position: absolute; inset: 0;',
    '}',
    '.sliders {',
    '  flex: 1;',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 8px;',
    '}',
    '.slider {',
    '  position: relative;',
    '  height: 12px;',
    '  border-radius: 999px;',
    '  cursor: pointer;',
    '  touch-action: none;',
    '  outline: none;',
    '}',
    '.hue-slider {',
    '  background: linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%);',
    '}',
    '.alpha-slider {',
    '  background-image: linear-gradient(45deg, #cbd5e1 25%, transparent 25%),',
    '    linear-gradient(-45deg, #cbd5e1 25%, transparent 25%),',
    '    linear-gradient(45deg, transparent 75%, #cbd5e1 75%),',
    '    linear-gradient(-45deg, transparent 75%, #cbd5e1 75%);',
    '  background-size: 8px 8px;',
    '  background-position: 0 0, 0 4px, 4px -4px, -4px 0;',
    '  overflow: visible;',
    '}',
    '.alpha-gradient {',
    '  position: absolute; inset: 0;',
    '  border-radius: 999px;',
    '}',
    '.slider-thumb {',
    '  position: absolute;',
    '  top: 50%;',
    '  width: 14px; height: 14px;',
    '  border-radius: 50%;',
    '  background: #fff;',
    '  border: 1px solid rgba(0,0,0,0.25);',
    '  box-shadow: 0 1px 3px rgba(0,0,0,0.3);',
    '  transform: translate(-50%, -50%);',
    '  pointer-events: none;',
    '}',
    '.controls-row {',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 6px;',
    '}',
    '.value-input {',
    '  flex: 1;',
    '  min-width: 0;',
    '  height: 30px;',
    '  padding: 0 8px;',
    '  border: 1px solid var(--koloro-border);',
    '  border-radius: 6px;',
    '  background: var(--koloro-surface);',
    '  color: var(--koloro-text);',
    '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;',
    '  font-size: 12px;',
    '  outline: none;',
    '}',
    '.value-input:focus { border-color: var(--koloro-accent); }',
    '.value-input.invalid { border-color: #ef4444; }',
    '.btn {',
    '  height: 30px;',
    '  padding: 0 8px;',
    '  border: 1px solid var(--koloro-border);',
    '  border-radius: 6px;',
    '  background: var(--koloro-surface);',
    '  color: var(--koloro-text);',
    '  font-size: 11px;',
    '  font-weight: 600;',
    '  cursor: pointer;',
    '  flex-shrink: 0;',
    '  transition: background 0.12s, border-color 0.12s;',
    '}',
    '.btn:hover { border-color: var(--koloro-muted); }',
    '.btn:active { transform: translateY(0.5px); }',
    '.alpha-readout {',
    '  display: flex;',
    '  justify-content: space-between;',
    '  font-size: 11px;',
    '  color: var(--koloro-muted);',
    '  margin-top: -4px;',
    '}',
    '.swatches {',
    '  display: grid;',
    '  grid-template-columns: repeat(8, 1fr);',
    '  gap: 6px;',
    '  padding-top: 2px;',
    '}',
    '.swatch {',
    '  position: relative;',
    '  width: 100%;',
    '  aspect-ratio: 1;',
    '  border-radius: 4px;',
    '  border: 1px solid rgba(0,0,0,0.12);',
    '  cursor: pointer;',
    '  padding: 0;',
    '  overflow: hidden;',
    '  background-image: linear-gradient(45deg, #cbd5e1 25%, transparent 25%),',
    '    linear-gradient(-45deg, #cbd5e1 25%, transparent 25%),',
    '    linear-gradient(45deg, transparent 75%, #cbd5e1 75%),',
    '    linear-gradient(-45deg, transparent 75%, #cbd5e1 75%);',
    '  background-size: 8px 8px;',
    '  background-position: 0 0, 0 4px, 4px -4px, -4px 0;',
    '}',
    '.swatch span {',
    '  position: absolute; inset: 0;',
    '}',
    '.swatch:hover { transform: scale(1.1); z-index: 1; }',
    '.hidden { display: none !important; }'
  ].join('\n');

  // --- Koloro Class ---

  function Koloro(target, options) {
    if (!(this instanceof Koloro)) {
      return new Koloro(target, options);
    }

    this.target = typeof target === 'string' ? document.querySelector(target) : target;
    if (!this.target) {
      throw new Error('Koloro: target element not found.');
    }

    var opts = options || {};
    var attrFormat = this.target.getAttribute && this.target.getAttribute('data-koloro-format');
    var attrAlpha = this.target.getAttribute && this.target.getAttribute('data-koloro-alpha');
    var attrTheme = this.target.getAttribute && this.target.getAttribute('data-koloro-theme');

    this.options = {
      color: opts.color || (this.target.value || this.target.getAttribute('data-koloro-color') || '#3b82f6'),
      format: opts.format || attrFormat || 'hex', // 'hex' | 'rgba' | 'auto' | 'hex8' | 'hex6'
      alpha: opts.alpha !== undefined ? !!opts.alpha : (attrAlpha !== 'false'),
      inline: !!opts.inline,
      theme: opts.theme || attrTheme || 'light', // 'light' | 'dark' | 'auto'
      swatches: opts.swatches === false ? [] : (Array.isArray(opts.swatches) ? opts.swatches : DEFAULT_SWATCHES),
      showCopy: opts.showCopy !== false,
      closeOnSelect: !!opts.closeOnSelect,
      onChange: typeof opts.onChange === 'function' ? opts.onChange : null,
      onInput: typeof opts.onInput === 'function' ? opts.onInput : null,
      onOpen: typeof opts.onOpen === 'function' ? opts.onOpen : null,
      onClose: typeof opts.onClose === 'function' ? opts.onClose : null
    };

    this._format = this.options.format;
    this._isOpen = this.options.inline;
    this._state = { h: 217, s: 76, v: 96, a: 1 };

    this._buildDOM();
    this._bindEvents();
    this.setColor(this.options.color, { silent: true });

    if (this.options.inline) {
      this.target.appendChild(this.host);
    } else {
      this.host.style.display = 'none';
      this.host.style.position = 'fixed';
      this.host.style.zIndex = '999999';
      document.body.appendChild(this.host);
      this._syncTargetAppearance();
    }

    this.target._koloro = this;
  }

  Koloro.prototype._buildDOM = function () {
    this.host = document.createElement('div');
    this.host.className = 'koloro-host';
    this.host.setAttribute('data-theme', this.options.theme);

    var shadow = this.host.attachShadow({ mode: 'open' });
    var style = document.createElement('style');
    style.textContent = STYLES;

    var panel = document.createElement('div');
    panel.className = 'panel' + (this.options.inline ? ' inline' : '');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Color picker');

    // Saturation/Value box
    var svBox = document.createElement('div');
    svBox.className = 'sv-box';
    svBox.tabIndex = 0;
    svBox.setAttribute('role', 'slider');
    svBox.setAttribute('aria-label', 'Saturation and brightness');
    svBox.innerHTML = '<div class="sv-white"></div><div class="sv-black"></div><div class="sv-thumb"></div>';

    // Sliders + preview row
    var slidersRow = document.createElement('div');
    slidersRow.className = 'sliders-row';

    var previewWrap = document.createElement('div');
    previewWrap.className = 'preview-wrap';
    var previewColor = document.createElement('div');
    previewColor.className = 'preview-color';
    previewWrap.appendChild(previewColor);

    var sliders = document.createElement('div');
    sliders.className = 'sliders';

    var hueSlider = document.createElement('div');
    hueSlider.className = 'slider hue-slider';
    hueSlider.tabIndex = 0;
    hueSlider.setAttribute('role', 'slider');
    hueSlider.setAttribute('aria-label', 'Hue');
    hueSlider.setAttribute('aria-valuemin', '0');
    hueSlider.setAttribute('aria-valuemax', '360');
    hueSlider.innerHTML = '<div class="slider-thumb"></div>';

    var alphaSlider = document.createElement('div');
    alphaSlider.className = 'slider alpha-slider' + (this.options.alpha ? '' : ' hidden');
    alphaSlider.tabIndex = 0;
    alphaSlider.setAttribute('role', 'slider');
    alphaSlider.setAttribute('aria-label', 'Opacity');
    alphaSlider.setAttribute('aria-valuemin', '0');
    alphaSlider.setAttribute('aria-valuemax', '100');
    alphaSlider.innerHTML = '<div class="alpha-gradient"></div><div class="slider-thumb"></div>';

    sliders.appendChild(hueSlider);
    sliders.appendChild(alphaSlider);
    slidersRow.appendChild(previewWrap);
    slidersRow.appendChild(sliders);

    // Alpha percentage readout
    var alphaReadout = document.createElement('div');
    alphaReadout.className = 'alpha-readout' + (this.options.alpha ? '' : ' hidden');
    alphaReadout.innerHTML = '<span>Opacity</span><span class="alpha-pct">100%</span>';

    // Input + format toggle + copy
    var controlsRow = document.createElement('div');
    controlsRow.className = 'controls-row';

    var valueInput = document.createElement('input');
    valueInput.type = 'text';
    valueInput.className = 'value-input';
    valueInput.setAttribute('aria-label', 'Color value');
    valueInput.spellcheck = false;

    var formatBtn = document.createElement('button');
    formatBtn.type = 'button';
    formatBtn.className = 'btn format-btn';
    formatBtn.title = 'Switch format (HEX / RGBA)';

    controlsRow.appendChild(valueInput);
    controlsRow.appendChild(formatBtn);

    var copyBtn = null;
    if (this.options.showCopy) {
      copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn copy-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.title = 'Copy color value';
      controlsRow.appendChild(copyBtn);
    }

    panel.appendChild(svBox);
    panel.appendChild(slidersRow);
    panel.appendChild(alphaReadout);
    panel.appendChild(controlsRow);

    // Swatches
    var swatchesEl = null;
    if (this.options.swatches.length > 0) {
      swatchesEl = document.createElement('div');
      swatchesEl.className = 'swatches';
      this.options.swatches.forEach(function (swatchColor) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch';
        btn.title = swatchColor;
        btn.setAttribute('aria-label', 'Select color ' + swatchColor);
        var fill = document.createElement('span');
        fill.style.background = swatchColor;
        btn.appendChild(fill);
        btn.dataset.color = swatchColor;
        swatchesEl.appendChild(btn);
      });
      panel.appendChild(swatchesEl);
    }

    shadow.appendChild(style);
    shadow.appendChild(panel);

    this._els = {
      shadow: shadow,
      panel: panel,
      svBox: svBox,
      svThumb: svBox.querySelector('.sv-thumb'),
      previewColor: previewColor,
      hueSlider: hueSlider,
      hueThumb: hueSlider.querySelector('.slider-thumb'),
      alphaSlider: alphaSlider,
      alphaGradient: alphaSlider.querySelector('.alpha-gradient'),
      alphaThumb: alphaSlider.querySelector('.slider-thumb'),
      alphaPct: alphaReadout.querySelector('.alpha-pct'),
      valueInput: valueInput,
      formatBtn: formatBtn,
      copyBtn: copyBtn,
      swatches: swatchesEl
    };
  };

  Koloro.prototype._bindDrag = function (el, onMove) {
    var self = this;
    function handle(e) {
      var rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      var y = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      onMove(x, y);
    }

    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      el.focus();
      handle(e);

      function move(ev) {
        handle(ev);
      }
      function up() {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        self._emitChange();
      }

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  };

  Koloro.prototype._bindEvents = function () {
    var self = this;
    var els = this._els;

    // SV drag
    this._bindDrag(els.svBox, function (x, y) {
      self._state.s = Math.round(x * 100);
      self._state.v = Math.round((1 - y) * 100);
      self._render();
      self._emitInput();
    });

    // Hue drag
    this._bindDrag(els.hueSlider, function (x) {
      self._state.h = Math.round(x * 360);
      self._render();
      self._emitInput();
    });

    // Alpha drag
    this._bindDrag(els.alphaSlider, function (x) {
      self._state.a = roundAlpha(x);
      self._render();
      self._emitInput();
    });

    // Keyboard navigation
    els.svBox.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 1;
      var handled = true;
      if (e.key === 'ArrowRight') self._state.s = clamp(self._state.s + step, 0, 100);
      else if (e.key === 'ArrowLeft') self._state.s = clamp(self._state.s - step, 0, 100);
      else if (e.key === 'ArrowUp') self._state.v = clamp(self._state.v + step, 0, 100);
      else if (e.key === 'ArrowDown') self._state.v = clamp(self._state.v - step, 0, 100);
      else handled = false;
      if (handled) {
        e.preventDefault();
        self._render();
        self._emitInput();
        self._emitChange();
      }
    });

    els.hueSlider.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        self._state.h = (self._state.h + step) % 360;
        self._render();
        self._emitInput();
        self._emitChange();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        self._state.h = (self._state.h - step + 360) % 360;
        self._render();
        self._emitInput();
        self._emitChange();
      }
    });

    els.alphaSlider.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 0.1 : 0.02;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        self._state.a = roundAlpha(self._state.a + step);
        self._render();
        self._emitInput();
        self._emitChange();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        self._state.a = roundAlpha(self._state.a - step);
        self._render();
        self._emitInput();
        self._emitChange();
      }
    });

    // Direct text input inside picker
    els.valueInput.addEventListener('input', function () {
      var parsed = parseColor(els.valueInput.value);
      if (parsed) {
        els.valueInput.classList.remove('invalid');
        self._applyRgb(parsed, true);
        self._emitInput();
      } else {
        els.valueInput.classList.add('invalid');
      }
    });

    els.valueInput.addEventListener('change', function () {
      var parsed = parseColor(els.valueInput.value);
      if (parsed) {
        els.valueInput.classList.remove('invalid');
        self._applyRgb(parsed, false);
        self._emitChange();
      } else {
        els.valueInput.classList.remove('invalid');
        self._render();
      }
    });

    // Format toggle
    els.formatBtn.addEventListener('click', function () {
      self._format = self._format === 'rgba' ? 'hex' : 'rgba';
      self._render();
      self._emitInput();
      self._emitChange();
    });

    // Copy button
    if (els.copyBtn) {
      els.copyBtn.addEventListener('click', function () {
        var val = self.getColor().value;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).catch(function () {});
        } else {
          els.valueInput.select();
          try { document.execCommand('copy'); } catch (_) {}
        }
        els.copyBtn.textContent = 'Copied';
        setTimeout(function () {
          els.copyBtn.textContent = 'Copy';
        }, 1100);
      });
    }

    // Swatches
    if (els.swatches) {
      els.swatches.addEventListener('click', function (e) {
        var btn = e.target.closest('.swatch');
        if (!btn) return;
        self.setColor(btn.dataset.color);
        if (self.options.closeOnSelect && !self.options.inline) {
          self.close();
        }
      });
    }

    // Target element bindings for popover mode
    if (!this.options.inline) {
      this._onTargetClick = function () {
        self.toggle();
      };
      this._onTargetInput = function () {
        if (self.target.tagName === 'INPUT') {
          var parsed = parseColor(self.target.value);
          if (parsed) {
            self._applyRgb(parsed, false);
          }
        }
      };
      this._onDocPointerDown = function (e) {
        if (!self._isOpen) return;
        var path = e.composedPath ? e.composedPath() : [];
        if (path.indexOf(self.host) !== -1 || path.indexOf(self.target) !== -1) return;
        if (self.host.contains(e.target) || self.target.contains(e.target)) return;
        self.close();
      };
      this._onDocKeyDown = function (e) {
        if (self._isOpen && e.key === 'Escape') {
          self.close();
        }
      };
      this._onWindowReposition = function () {
        if (self._isOpen) self._position();
      };

      this.target.addEventListener('click', this._onTargetClick);
      if (this.target.tagName === 'INPUT') {
        this.target.addEventListener('input', this._onTargetInput);
      }
      document.addEventListener('pointerdown', this._onDocPointerDown);
      document.addEventListener('keydown', this._onDocKeyDown);
      window.addEventListener('resize', this._onWindowReposition);
      window.addEventListener('scroll', this._onWindowReposition, true);
    }
  };

  Koloro.prototype._applyRgb = function (rgb, preserveInputText) {
    var hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    // Keep hue stable when saturation is 0 (grayscale)
    if (hsv.s > 0) this._state.h = hsv.h;
    this._state.s = hsv.s;
    this._state.v = hsv.v;
    this._state.a = this.options.alpha ? rgb.a : 1;
    this._render(preserveInputText);
  };

  Koloro.prototype._render = function (preserveInputText) {
    var s = this._state;
    var els = this._els;
    var color = this.getColor();

    var hueColor = 'hsl(' + s.h + ', 100%, 50%)';
    els.svBox.style.background = hueColor;
    els.svThumb.style.left = s.s + '%';
    els.svThumb.style.top = (100 - s.v) + '%';
    els.svThumb.style.background = color.hex6;

    els.hueThumb.style.left = (s.h / 360) * 100 + '%';
    els.hueThumb.style.background = hueColor;
    els.hueSlider.setAttribute('aria-valuenow', String(s.h));

    if (this.options.alpha) {
      els.alphaGradient.style.background =
        'linear-gradient(to right, rgba(' + color.r + ',' + color.g + ',' + color.b + ',0), ' +
        'rgb(' + color.r + ',' + color.g + ',' + color.b + '))';
      els.alphaThumb.style.left = (s.a * 100) + '%';
      els.alphaPct.textContent = Math.round(s.a * 100) + '%';
      els.alphaSlider.setAttribute('aria-valuenow', String(Math.round(s.a * 100)));
    }

    els.previewColor.style.background = color.rgba;
    els.formatBtn.textContent = this._format === 'rgba' ? 'RGBA' : 'HEX';

    if (!preserveInputText) {
      els.valueInput.value = color.value;
      els.valueInput.classList.remove('invalid');
    }

    this._syncTargetAppearance(color);
  };

  Koloro.prototype._syncTargetAppearance = function (color) {
    if (this.options.inline) return;
    color = color || this.getColor();
    if (this.target.tagName === 'INPUT') {
      if (this.target.value !== color.value) {
        this.target.value = color.value;
      }
    } else {
      this.target.style.backgroundColor = color.rgba;
    }
  };

  Koloro.prototype._emitInput = function () {
    var color = this.getColor();
    this._syncTargetAppearance(color);
    if (this.target.tagName === 'INPUT') {
      this.target.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (this.options.onInput) {
      this.options.onInput(color, this);
    }
  };

  Koloro.prototype._emitChange = function () {
    var color = this.getColor();
    this._syncTargetAppearance(color);
    if (this.target.tagName === 'INPUT') {
      this.target.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (this.options.onChange) {
      this.options.onChange(color, this);
    }
  };

  Koloro.prototype._position = function () {
    var rect = this.target.getBoundingClientRect();
    var panelRect = this._els.panel.getBoundingClientRect();
    var gap = 6;
    var top = rect.bottom + gap;
    var left = rect.left;

    if (top + panelRect.height > window.innerHeight - 8 && rect.top - panelRect.height - gap >= 8) {
      top = rect.top - panelRect.height - gap;
    }
    if (left + panelRect.width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - panelRect.width - 8);
    }
    left = Math.max(8, left);
    top = Math.max(8, top);

    this.host.style.top = top + 'px';
    this.host.style.left = left + 'px';
  };

  // --- Public API ---

  Koloro.prototype.getColor = function () {
    return formatColorObject(
      this._state.h,
      this._state.s,
      this._state.v,
      this._state.a,
      this._format,
      this.options.alpha
    );
  };

  Koloro.prototype.setColor = function (colorStr, opts) {
    var parsed = parseColor(colorStr);
    if (!parsed) return false;
    this._applyRgb(parsed, false);
    if (!opts || !opts.silent) {
      this._emitInput();
      this._emitChange();
    }
    return true;
  };

  Koloro.prototype.setFormat = function (format) {
    this._format = format;
    this._render();
  };

  Koloro.prototype.open = function () {
    if (this.options.inline || this._isOpen) return;
    this._isOpen = true;
    this.host.style.display = 'inline-block';
    this._position();
    if (this.options.onOpen) this.options.onOpen(this);
  };

  Koloro.prototype.close = function () {
    if (this.options.inline || !this._isOpen) return;
    this._isOpen = false;
    this.host.style.display = 'none';
    if (this.options.onClose) this.options.onClose(this);
  };

  Koloro.prototype.toggle = function () {
    if (this._isOpen) this.close();
    else this.open();
  };

  Koloro.prototype.destroy = function () {
    if (!this.options.inline) {
      this.target.removeEventListener('click', this._onTargetClick);
      if (this.target.tagName === 'INPUT') {
        this.target.removeEventListener('input', this._onTargetInput);
      }
      document.removeEventListener('pointerdown', this._onDocPointerDown);
      document.removeEventListener('keydown', this._onDocKeyDown);
      window.removeEventListener('resize', this._onWindowReposition);
      window.removeEventListener('scroll', this._onWindowReposition, true);
    }
    if (this.host.parentNode) {
      this.host.parentNode.removeChild(this.host);
    }
    delete this.target._koloro;
  };

  // --- Static Helpers ---

  Koloro.parse = parseColor;
  Koloro.hsvToRgb = hsvToRgb;
  Koloro.rgbToHsv = rgbToHsv;

  Koloro.attach = function (targetOrSelector, options) {
    var els = typeof targetOrSelector === 'string'
      ? document.querySelectorAll(targetOrSelector)
      : [targetOrSelector];
    var instances = [];
    for (var i = 0; i < els.length; i++) {
      if (els[i] && !els[i]._koloro) {
        instances.push(new Koloro(els[i], options));
      }
    }
    return instances;
  };

  if (typeof document !== 'undefined' && !globalThis.KOLORO_NO_AUTO_INIT) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        Koloro.attach('[data-koloro]');
      });
    } else {
      Koloro.attach('[data-koloro]');
    }
  }

  return Koloro;
}));
