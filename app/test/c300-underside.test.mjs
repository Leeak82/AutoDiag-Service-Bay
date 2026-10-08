import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {presetById} from '../public/stageConfig.js';
const src = readFileSync(new URL('../public/stage3d.js', import.meta.url), 'utf8');
test('300 lower engine view looks up from below the car, framed close enough for a phone', () => {
  const pr = presetById('underbody300');
  assert.equal(pr.view, 'under'); assert.equal(pr.target, 'ckp');
  const [x, y, z] = pr.dir, n = Math.hypot(x, y, z);
  assert.ok(y / n < -0.6, 'camera should sit below the pan, looking up');
  assert.ok(x < 0, 'camera on the passenger side (300 is LHD, passenger = -x)');
  assert.ok(pr.dist <= 1.1 && pr.distPortrait <= 1.1);
  const near = presetById('underbody300near'); assert.equal(near.view, 'under'); assert.ok(near.dist < pr.dist && near.distPortrait < pr.distPortrait, 'pan off: closer on the sensor');
});
test('300 underside has block, oil pan, bellhousing, manifold/downpipe, subframe around the CKP', () => {
  const body = src.match(/function buildUnderside300[\s\S]*?\n  }\n/)?.[0] || '';
  for (const k of ['block300', 'oilPan300', 'bell300', 'downpipe', 'K-member', 'retainer clip']) assert.ok(body.includes(k), `missing ${k}`);
  assert.match(src, /if \(c300\) buildCkpAccess300\(g, sx, sy, sz\)/);
  assert.match(src, /buildUnderside300\(g, sx, sy, sz, cast\)/);
});
test('underbody fill light only runs in the lower engine view', () => {
  assert.match(src, /const underFill = new THREE\.DirectionalLight\([^)]*\); underFill\.visible = false/);
  assert.match(src, /const below = state\.ui\.view === 'under';[\s\S]*underFill\.visible = below/);
});
