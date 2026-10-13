import {proveCkp} from './ckp-evidence.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENARIOS} from '../public/catalog.js';
import {Vehicle} from '../public/simulation.js';

function snapshot(v) {
  v.act('hood', 'hand');
  v.act('obd', 'scanner');
  v.ignition('KEY ON');
  const scan = v.scan('codes');
  const keyOn = {
    ref: v.measure('dc', 'ref', 'ground', false).value,
    gnd: v.measure('dc', 'gnd', 'ground', false).value,
    bat: v.measure('dc', 'bat+', 'bat-', false).value,
    fuel: v.fuel(),
    glow: v.measure('dc', 'glow', 'bat-', false).value,
    map: v.measure('dc', 'map', 'ground', false).value,
    ect: v.measure('dc', 'ect', 'ground', false).value,
    interlock: v.measure('dc', 'interlock', 'ground', false).value,
    resolver: v.measure('dc', 'resolver', 'ground', false).value,
    connected: Boolean(scan.connected),
    compression: v.compressionAvailable()
  };
  v.ignition('CRANKING');
  v.tick(1600);
  return {...keyOn, rpm: v.rpm(), spark: v.spark(true, 'ground'), key: v.key, canRun: v.canRun()};
}

function heal(v) {
  for (const fault of v.scenario.faults) {
    if (fault.circuit) v.circuits[fault.circuit].condition = 'healthy';
    const id = fault.component || fault.target;
    if (id && v.components[id]) {
      v.components[id].condition = 'healthy';
      v.components[id].installed = true;
    }
  }
}

export function open300(v) {  // battery - off at the jump post, lift up, pan pins + pan off, shield back, harness retainer released
  if (v.batteryConnected) v.act('jumpNeg', 'wrench10');
  if (!v.lifted) v.act('lift', 'hand');
  while (v.panRetainers > 0 && v.bellyPan) v.act('panRetainer', 'hand');
  if (v.bellyPan) v.act('bellyPan', 'hand'); if (v.heatShield) v.act('heatShield', 'hand'); if (v.harnessClip) v.act('harnessClip', 'hand');
}
export function ckp300(v) {  // 2011 300 3.6 factory CKP procedure (CKP_REFERENCE.md): flush seat, 12 Nm torque, relearn
  v.ignition('KEY OFF');
  open300(v);
  if (v.connectors.ckp.connected) v.act('connector', 'hand');
  v.boltDirection = 'loosen'; for (let i = 0; i < 3; i++) v.act('bolt', 'socket10');
  v.act('sensor', 'hand'); v.act('sensor', 'sandpaper'); v.act('sensor', 'oil'); v.act('sensor', 'replacement'); v.act('sensor', 'hand');
  v.boltDirection = 'tighten'; for (let i = 0; i < 3; i++) v.act('bolt', 'socket10');
  v.torqueSetting = 12; v.act('bolt', 'torque');
  v.act('connector', 'hand'); v.act('harnessClip', 'hand'); v.act('heatShield', 'hand'); v.act('bellyPan', 'hand');
  for (let i = 0; i < 4; i++) v.act('panRetainer', 'hand');
  v.act('lift', 'hand'); v.act('jumpNeg', 'wrench10');
  if (!v.connectors.pcm.connected) v.act('pcmConnector', 'hand');
  const obd = v.obd; v.obd = true; v.ignition('KEY ON'); v.relearn(); v.ignition('KEY OFF'); v.obd = obd;  // scan tool: Cam/Crank Variation Relearn
}
function repair(v) {
  v.ignition('KEY OFF');
  if (!v.hood) v.act('hood', 'hand');
  const procedure = v.repair.procedure;
  if (procedure === 'sensor-bolt' && v.ckpUnder) { ckp300(v); } else
  if (procedure === 'sensor-bolt') {
    if (!v.cover) v.act('cover', 'hand');
    else {v.act('cover', 'hand');}
    if (v.connectors.ckp.connected) v.act('connector', 'hand');
    v.boltDirection = 'loosen';
    for (let i = 0; i < 3; i++) v.act('bolt', 'socket8');
    v.act('sensor', 'hand');
    v.act('sensor', 'replacement');
    v.boltDirection = 'tighten';
    for (let i = 0; i < 3; i++) v.act('bolt', 'socket8');
    if (!v.connectors.ckp.connected) v.act('connector', 'hand');
    if (!v.connectors.pcm.connected) v.act('pcmConnector', 'hand');
  } else if (procedure === 'service-part') {
    if (v.repair.component === 'isolation') {
      v.ignition('KEY OFF');
      if (!v.ppe) v.act('ppe', 'hand');
      if (!v.lockedOut) v.act('lockout', 'hand');
    }
    v.act('servicePart', 'hand');
    v.act('servicePart', 'replacement');
    if (v.lockedOut) v.act('lockout', 'hand');
  } else if (procedure === 'fuse') {
    if (v.fuseCover) v.act('fuseCover', 'hand');
    v.act('fuse', 'hand');
    v.act('fuse', 'replacement');
  } else if (procedure === 'circuit') {
    v.act('wireRepair', 'replacement');
  } else if (procedure === 'coil') {
    if (v.spec?.id === 'c300' && v.engineCover !== false) v.act('engineCover', 'hand');  // 300: cover hides the coils
    if (!v.coilOut) v.act('coilBody', 'hand');
    v.act('coilBody', 'replacement');
  } else if (procedure === 'battery') {
    if (v.batteryConnected) v.act('battery', 'wrench10');
    v.act('battery', 'replacement');
    if (!v.batteryConnected) v.act('battery', 'wrench10');
  } else {
    throw new Error('Unknown procedure ' + procedure);
  }
}

function gatherProof(v) {
  const need = new Set((v.proof?.test || []).filter(key => !['complaint', 'dtc', 'rpm'].includes(key)));
  if (!need.size) return;
  if (!v.hood) v.act('hood', 'hand');
  if (!v.obd) v.act('obd', 'scanner');
  v.ignition('KEY ON');
  if (need.has('cam')) v.measure('dc', 'cmp', 'ground');
  if (need.has('reference') || need.has('refMissing')) v.measure('dc', 'ref', 'ground');
  if (need.has('ground')) v.measure('dc', 'gnd', 'ground');
  if (need.has('battery')) v.measure('dc', 'bat+', 'bat-');
  for (const pin of ['glow', 'map', 'ect', 'interlock', 'resolver', 'pickup']) {
    if (need.has(pin)) v.measure('dc', pin, 'ground');
  }
  if (need.has('fuel')) v.pressure('fuel', true);
  if (need.has('spark') || need.has('signal')) {
    v.ignition('CRANKING');
    v.tick(300);
    if (need.has('spark')) v.spark(true, 'ground');
    if (need.has('signal')) v.waveform('sig', 'ground');
    v.release();
  }
  if (need.has('insulation')) {
    v.ignition('KEY OFF');
    if (!v.ppe) v.act('ppe', 'hand');
    if (!v.lockedOut) v.act('lockout', 'hand');
    v.act('hvCable', 'hvTester');
    if (v.lockedOut) v.act('lockout', 'hand');
  }
  if (need.has('continuity')) {
    v.ignition('KEY OFF');
    if (v.ckpUnder) open300(v); else if (v.cover) v.act('cover', 'hand');
    if (v.connectors.ckp.connected) v.act('connector', 'hand');
    if (v.connectors.pcm.connected) v.act('pcmConnector', 'hand');
    v.measure('ohm', 'sig', 'pcm');
    if (!v.connectors.ckp.connected) v.act('connector', 'hand');
    if (!v.connectors.pcm.connected) v.act('pcmConnector', 'hand');
    if (!v.cover) v.act('cover', 'hand');
  }
  v.ignition('KEY OFF');
}

function closeJob(v) {
  if (!v.obd) v.act('obd', 'scanner');
  v.ignition('KEY ON');
  v.ignition('CRANKING');
  v.tick(1800);
  assert.equal(v.key, 'RUNNING', v.scenarioId + ' should run after the real repair');
  v.scan('live');
  if (v.spec.obd !== 'none' && v.scenario.codes.length) {
    v.clearCodes();
    v.tick(5200);
  } else {
    v.tick(5200);
  }
  v.scan('codes');
  assert.equal(v.verified, true, v.scenarioId + ' did not verify');
  assert.match(v.finish(), /Work order closed/);
  assert.equal(v.complete, true);
}

test('every injected fault changes a real measurement from the healthy vehicle', () => {
  for (const job of SCENARIOS) {
    const faulty = snapshot(new Vehicle(null, job.id));
    const healthyVehicle = new Vehicle(null, job.id);
    heal(healthyVehicle);
    const healthy = snapshot(healthyVehicle);
    assert.notDeepEqual(faulty, healthy, job.id);
    assert.equal(healthy.key, 'RUNNING', job.id + ' healthy twin should start');
  }
});

test('repair procedures clear the fault and verify on every scenario', () => {
  for (const job of SCENARIOS) {
    const v = new Vehicle(null, job.id);
    if (v.evidenceGate()) proveCkp(v);
    if (job.faults.some(f => (f.component || f.target) === 'rings')) {
      v.act('hood', 'hand');
      v.ignition('KEY OFF');
      v.coilOut = true;
      v.plugOut = true;
      v.components.relay.installed = false;
      v.ignition('CRANKING');
      v.tick(9000);
      v.pressure('compression', true);
      v.release();
      v.ignition('KEY OFF');
      v.plugOut = false;
      v.coilOut = false;
      v.components.relay.installed = true;
      assert.ok(v.evidence.compression, job.id);
      assert.ok(v.compressionAvailable() < v.num('compressionMin', 120), job.id);
    }
    gatherProof(v);
    repair(v);
    assert.equal(v.faultsCleared(), true, job.id);
    closeJob(v);
  }
});

test('platform readings stay distinct from the gas truck', () => {
  const truck = new Vehicle();
  truck.components.ckp.condition = 'healthy';
  truck.ignition('CRANKING');
  truck.tick(1800);
  assert.equal(truck.rpm(), 735);
  assert.equal(truck.fuel(), 42);

  const sedan = new Vehicle(null, 'civic-filter-03');
  sedan.ignition('KEY ON');
  assert.equal(sedan.fuel(), 18);
  sedan.components.fuelFilter.condition = 'healthy';
  assert.equal(sedan.fuel(), 58);
  sedan.ignition('CRANKING');
  sedan.tick(1800);
  assert.equal(sedan.rpm(), 680);

  const diesel = new Vehicle(null, 'duramax-rings-03');
  assert.equal(diesel.compressionAvailable(), 210);
  assert.equal(diesel.spec.fuelSystem, 'diesel');
  diesel.ignition('KEY ON');
  const glow = new Vehicle(null, 'duramax-glow-01');
  glow.ignition('KEY ON');
  assert.equal(glow.measure('dc', 'glow', 'bat-', false).value, 0);
  glow.components.glowRelay.condition = 'healthy';
  assert.ok(glow.measure('dc', 'glow', 'bat-', false).value > 12);

  const hybrid = new Vehicle(null, 'prius-ect-05');
  hybrid.components.ect.condition = 'healthy';
  hybrid.ignition('CRANKING');
  hybrid.tick(1800);
  assert.equal(hybrid.stateLabel(), 'READY');
  assert.equal(hybrid.measure('dc', 'ect', 'ground', false).value, 2.5);

  const bike = new Vehicle(null, 'dr650-carb-02');
  assert.equal(bike.spec.obd, 'none');
  assert.equal(bike.fuel(), 0);
  bike.act('obd', 'scanner');
  bike.ignition('KEY ON');
  assert.equal(bike.scan('codes').noEcm, true);
  bike.components.carb.condition = 'healthy';
  assert.equal(bike.fuel(), 2);
});
