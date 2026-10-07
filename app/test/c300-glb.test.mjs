import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync, readFileSync} from 'node:fs';
const url = new URL('../public/assets/parts/c300_front.glb', import.meta.url);
test('Blender Chrysler 300 front-end GLB exists, is a GLB and fits the phone budget', () => {
  const st = statSync(url);
  assert.ok(st.size > 50_000, 'GLB suspiciously small');
  assert.ok(st.size < 3 * 1024 * 1024, `GLB ${st.size} bytes exceeds 3 MB phone budget`);
  const buf = readFileSync(url);
  assert.equal(buf.toString('ascii', 0, 4), 'glTF');
  const json = buf.toString('utf8', 20, 20 + buf.readUInt32LE(12));
  for (const n of ['shell300', 'hood300', 'body300', 'greenhouse', 'hoodInner', 'hoodPad', 'grilleSurround', 'strutTower', 'tailLamp']) assert.ok(json.includes(`"${n}`), `missing node ${n}`);
});
test('stage registers the 300 front-end GLB with a procedural fallback', () => {
  const src = readFileSync(new URL('../public/stage3d.js', import.meta.url), 'utf8');
  assert.match(src, /c300Front: \{url: '\/assets\/parts\/c300_front\.glb'/);
  assert.match(src, /function applyC300Front[\s\S]*if \(!g\) return false/);
});
