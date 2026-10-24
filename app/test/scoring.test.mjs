import test from 'node:test';
import assert from 'node:assert/strict';
import {Vehicle} from '../public/simulation.js';

function access(v) {
  v.act('hood', 'hand');
  v.act('cover', 'hand');
}

function replaceCkp(v) {
  v.ignition('KEY OFF');
  if (v.connectors.ckp.connected) v.act('connector', 'hand');
  v.boltDirection = 'loosen';
  for (let i = 0; i < 3; i++) v.act('bolt', 'socket8');
  v.act('sensor', 'hand');
  v.act('sensor', 'replacement');
  v.boltDirection = 'tighten';
  for (let i = 0; i < 3; i++) v.act('bolt', 'socket8');
  if (!v.connectors.ckp.connected) v.act('connector', 'hand');
}

function orderedDiagnosis() {
  const v = new Vehicle();
  access(v);
  v.act('obd', 'scanner');
  v.ignition('CRANKING');
  v.tick(300);
  v.release();
  v.scan('codes');
  v.measure('dc', 'bat+', 'bat-');
  v.measure('dc', 'ref', 'ground');
  v.measure('dc', 'gnd', 'ground');
  v.ignition('CRANKING');
  v.tick(300);
  v.waveform('sig', 'ground');
  v.release();
  v.ignition('KEY OFF');
  v.act('connector', 'hand');
  v.act('pcmConnector', 'hand');
  v.measure('ohm', 'sig', 'pcm');
  v.act('pcmConnector', 'hand');
  replaceCkp(v);
  v.ignition('CRANKING');
  v.tick(1800);
  v.scan('live');
  v.clearCodes();
  v.tick(5200);
  v.scan('codes');
  v.finish();
  return v;
}

test('in-order diagnosis outscores a parts-cannon replacement', () => {
  const careful = orderedDiagnosis();
  const cannon = new Vehicle();
  access(cannon);
  replaceCkp(cannon);
  assert.equal(careful.complete, true);
  assert.ok(careful.sequence.indexOf('confirm') < careful.sequence.indexOf('scan'));
  assert.ok(careful.sequence.indexOf('scan') < careful.sequence.indexOf('measure'));
  assert.ok(careful.sequence.indexOf('measure') < careful.sequence.indexOf('repair'));
  assert.ok(careful.score() > cannon.score());
  assert.ok(cannon.penalties > careful.penalties);
  assert.equal(cannon.verified, false);
});

test('replacing the wrong part adds a penalty and leaves the fault in place', () => {
  const v = new Vehicle(null, 'f150-filter-03');
  access(v);
  v.act('obd', 'scanner');
  v.ignition('KEY ON');
  v.scan('codes');
  v.pressure('fuel', true);
  const before = v.penalties;
  replaceCkp(v);
  v.ignition('KEY ON');
  assert.equal(v.components.fuelFilter.condition, 'failed');
  assert.equal(v.fuel(), 14);
  assert.ok(v.wrongParts >= 1);
  assert.ok(v.penalties >= before + 18);
  assert.equal(v.faultsCleared(), false);
  v.ignition('KEY OFF');
  v.act('servicePart', 'hand');
  v.act('servicePart', 'replacement');
  v.ignition('KEY ON');
  assert.equal(v.fuel(), 42);
  assert.equal(v.faultsCleared(), true);
});
