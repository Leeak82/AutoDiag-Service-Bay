import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync, readFileSync} from 'node:fs';
test('Blender Pentastar bay GLB exists, is lean, and carries the bay300 root', () => {
  const url = new URL('../public/assets/parts/c300_bay.glb', import.meta.url);
  const st = statSync(url);
  assert.ok(st.size > 50_000 && st.size < 1.5 * 1024 * 1024, `bay GLB ${st.size} bytes outside budget`);
  const buf = readFileSync(url); assert.equal(buf.toString('ascii', 0, 4), 'glTF');
  assert.ok(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)).includes('"bay300"'));
});
test('stage swaps procedural engine dressing for the bay GLB but keeps pickables', () => {
  const src = readFileSync(new URL('../public/stage3d.js', import.meta.url), 'utf8');
  assert.match(src, /c300Bay: \{url: '\/assets\/parts\/c300_bay\.glb'/);
  assert.match(src, /function applyC300Bay[\s\S]*if \(!g\) return false[\s\S]*userData\.pick/);
});
