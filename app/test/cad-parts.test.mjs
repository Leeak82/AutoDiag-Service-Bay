import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const partsDir = join(dirname(fileURLToPath(import.meta.url)), '../public/assets/parts');
const REQUIRED = [
  'c101_connector.glb',
  'ckp_sensor.glb',
  'battery.glb',
  'fuse_box.glb',
  'v6_engine_top.glb'
];
const MAX_EACH = 500_000; // phone-friendly budget per GLB
const MAX_TOTAL = 2_000_000;

test('CAD part GLBs exist under size budget', () => {
  const names = new Set(readdirSync(partsDir));
  let total = 0;
  for (const name of REQUIRED) {
    assert.ok(names.has(name), `missing ${name}`);
    const size = statSync(join(partsDir, name)).size;
    assert.ok(size > 500, `${name} too small (${size})`);
    assert.ok(size <= MAX_EACH, `${name} ${size} exceeds ${MAX_EACH}`);
    total += size;
  }
  assert.ok(total <= MAX_TOTAL, `total GLB ${total} exceeds ${MAX_TOTAL}`);
});
