import test from 'node:test';
import assert from 'node:assert/strict';
import {drawScene} from '../public/scene.js';
import {Vehicle} from '../public/simulation.js';
import {idsInMarkup, stageCovers} from '../public/stageConfig.js';

test('fuse box view is fully owned by the 3D stage (lid on and off)', () => {
  const v = new Vehicle(null, 'f150-fuse-02');
  for (const lid of [true, false]) {
    v.fuseCover = lid;
    const ids = idsInMarkup(drawScene('fuses', v));
    assert.equal(stageCovers('fuses', v, ids), true, `lid ${lid}`);
  }
  const ids = idsInMarkup(drawScene('fuses', v));
  for (const id of ['ipm4', 'ipm28', 'ipm31', 'fuse', 'relay']) assert.ok(ids.parts.has(id), id);
  for (const id of ['ipm28a', 'ipm28b', 'fuseIn', 'fuseOut']) assert.ok(ids.pins.has(id), id);
});

test('IPM fuses pull with the puller, inspect, reinsert, and drive ported fuse logic', () => {
  const v = new Vehicle(null, 'f150-ckp-01');
  assert.match(v.act('ipm28', 'puller'), /lid/);
  v.act('fuseCover', 'hand');
  assert.match(v.act('ipm28', 'hand'), /puller/);
  v.ignition('KEY ON'); assert.match(v.act('ipm28', 'puller'), /OFF/); v.ignition('KEY OFF');
  assert.match(v.act('ipm28', 'puller'), /pulled.*intact/);
  assert.deepEqual([...v.ipmOpen()], [28]);
  assert.equal(v.ignition('CRANKING') !== 'No crank — IPM starter/engine-module feed open', true);
  v.ignition('KEY OFF');
  assert.match(v.act('ipm28', 'puller'), /reinserted/);
  v.act('ipm4', 'hand'); // cartridge fuse can be pulled by hand
  v.ignition('KEY ON');
  assert.match(v.ignition('CRANKING'), /No crank/);
});

test('meter reads across IPM fuse test points', () => {
  const v = new Vehicle(null, 'f150-ckp-01');
  v.setIpmFuse(31, true);
  assert.ok(v.voltage('ipm31a') > 12);
  assert.equal(v.voltage('ipm31b'), 0);
  assert.equal(v.resistance('ipm31a', 'ipm31b'), Infinity);
  assert.equal(v.resistance('ipm28a', 'ipm28b'), 0.1);
  assert.match(v.act('fuseCover', 'hand'), /open/i);
  assert.match(v.act('ipm31', 'puller'), /OPEN \(blown\)/);
});
