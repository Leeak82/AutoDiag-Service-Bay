import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vehicle} from '../public/simulation.js';
test('300 coil job: engine cover must come off before the coil can be lifted', () => {
  const v = new Vehicle(null, 'c300-coil-02');
  assert.match(String(v.act('engineCover', 'hand')), /hood/i);           // hood first
  v.act('hood', 'hand');
  assert.match(String(v.act('engineCover', 'socket16')), /by hand/i);    // hand only
  assert.match(String(v.act('coilBody', 'hand')), /engine cover/i);      // blocked while fitted
  assert.equal(v.coilOut, false);
  v.act('engineCover', 'hand'); assert.equal(v.engineCover, false);
  v.act('coilBody', 'hand'); assert.equal(v.coilOut, true);
  v.act('coilBody', 'hand'); v.act('engineCover', 'hand'); assert.equal(v.engineCover, true);
});
test('other vehicles are not gated by an engine cover', () => {
  const v = new Vehicle(); v.act('hood', 'hand'); v.act('coilBody', 'hand'); assert.equal(v.coilOut, true);
});
test('stage wires the 300 cover: pickable, lifts off, reveals under-cover coils', () => {
  const src = readFileSync(new URL('../public/stage3d.js', import.meta.url), 'utf8');
  assert.match(src, /register\(refs\.engineCover, 'part', 'engineCover', 'bay'\)/);
  assert.match(src, /refs\.underCover\.visible = off/);
  assert.match(src, /p\.id === 'engineCover'/);
  const glb = readFileSync(new URL('../public/assets/parts/c300_bay.glb', import.meta.url));
  const json = glb.toString('utf8', 20, 20 + glb.readUInt32LE(12));
  for (const n of ['engineCover300', 'underCover300']) assert.ok(json.includes(`"${n}"`), n);
});
