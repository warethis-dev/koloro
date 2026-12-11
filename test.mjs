import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Koloro = require('./koloro.js');

// 1. Hex parsing (3, 4, 6, 8 digits, with or without #)
assert.deepEqual(Koloro.parse('#fff'), { r: 255, g: 255, b: 255, a: 1 });
assert.deepEqual(Koloro.parse('000'), { r: 0, g: 0, b: 0, a: 1 });
assert.deepEqual(Koloro.parse('#f008'), { r: 255, g: 0, b: 0, a: 0.53 });
assert.deepEqual(Koloro.parse('#3b82f6'), { r: 59, g: 130, b: 246, a: 1 });
assert.deepEqual(Koloro.parse('#3b82f680'), { r: 59, g: 130, b: 246, a: 0.5 });

// 2. RGB / RGBA parsing (comma-separated, space-separated, percentages)
assert.deepEqual(Koloro.parse('rgb(10, 20, 30)'), { r: 10, g: 20, b: 30, a: 1 });
assert.deepEqual(Koloro.parse('rgba(10, 20, 30, 0.25)'), { r: 10, g: 20, b: 30, a: 0.25 });
assert.deepEqual(Koloro.parse('rgba(10, 20, 30, 50%)'), { r: 10, g: 20, b: 30, a: 0.5 });
assert.deepEqual(Koloro.parse('rgb(255 128 0 / 0.4)'), { r: 255, g: 128, b: 0, a: 0.4 });
assert.deepEqual(Koloro.parse('rgb(100% 0% 50% / 75%)'), { r: 255, g: 0, b: 128, a: 0.75 });

// 3. Invalid inputs return null
assert.equal(Koloro.parse(''), null);
assert.equal(Koloro.parse('not-a-color'), null);
assert.equal(Koloro.parse('#12345'), null);
assert.equal(Koloro.parse('rgb(1, 2)'), null);

// 4. HSV <-> RGB round-trips
const primaries = [
  [255, 0, 0],
  [0, 255, 0],
  [0, 0, 255],
  [255, 255, 255],
  [0, 0, 0],
  [59, 130, 246]
];
for (const [r, g, b] of primaries) {
  const hsv = Koloro.rgbToHsv(r, g, b);
  const back = Koloro.hsvToRgb(hsv.h, hsv.s, hsv.v);
  assert.ok(Math.abs(back.r - r) <= 2, `r mismatch for ${r},${g},${b}: ${back.r}`);
  assert.ok(Math.abs(back.g - g) <= 2, `g mismatch for ${r},${g},${b}: ${back.g}`);
  assert.ok(Math.abs(back.b - b) <= 2, `b mismatch for ${r},${g},${b}: ${back.b}`);
}

console.log('All Koloro color tests passed.');
