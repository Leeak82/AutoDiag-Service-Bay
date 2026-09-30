import test from 'node:test';
import assert from 'node:assert/strict';
import {Vehicle} from '../public/simulation.js';
import {drawScene} from '../public/scene.js';
import {getScenario} from '../public/catalog.js';
import {ENGINE_RECIPES, familyFor} from '../public/audio.js';
import {expressionFor, portraitSvg, talk} from '../public/customers.js';
import {bayPins} from '../public/bays.js';
import {
  UPGRADES, blankPlay, normalizePlay, buyUpgrade, pinchZoom, packProgress, unpackProgress, comebackLine,
  bankJob, spendable, localDateId, tutorialView, syncPlay, countedEvidence
} from '../public/game.js';

test('each open bay is its own engine, and the truck stays a V6', () => {
  const checks = [
    ['f150-ckp-01', 'v6', '3.5 V6'],
    ['civic-ckp-01', 'i4', '1.5T I4'],
    ['duramax-frp-04', 'diesel-v8', 'HP RAIL'],
    ['prius-12v-01', 'hybrid', 'INVERTER'],
    ['dr650-carb-02', 'single', 'CARB']
  ];
  const seen = new Set();
  for (const [id, engine, mark] of checks) {
    const vehicle = new Vehicle(null, id);
    vehicle.act('hood', 'hand');
    const svg = drawScene('bay', vehicle);
    assert.match(svg, new RegExp(`data-engine="${engine}"`));
    assert.match(svg, new RegExp(mark));
    assert.equal(svg.includes('data-part="hood"'), true);
    seen.add(engine);
  }
  assert.equal(seen.size, 5);
  const truck = new Vehicle();
  assert.match(drawScene('bay', truck), /PULL HOOD LATCH/);
  assert.equal(truck.spec.engine.includes('V6'), true);
  assert.equal(truck.spec.engine.includes('V8'), false);
  const bike = new Vehicle(null, 'dr650-carb-02');
  bike.act('hood', 'hand');
  const bikeSvg = drawScene('bay', bike);
  assert.match(bikeSvg, /CDI/);
  assert.match(bikeSvg, /STATOR/);
});

test('diesel rail pressure is separate from lift-pump fuel', () => {
  const stuck = new Vehicle(null, 'duramax-frp-04');
  stuck.ignition('KEY ON');
  assert.equal(stuck.fuel(), 8);
  assert.equal(stuck.railPsi(), 24800);
  assert.equal(stuck.pressure('fuel', true), 24800);
  assert.match(stuck.evidence.fuel, /24800 PSI/);
  assert.ok(stuck.pids().some(row => row[0] === 'RAIL PRESSURE' && row[1].includes('24800')));
  assert.ok(stuck.pids().some(row => row[0] === 'RAIL SENSOR' && row[1] === 'IMPLAUSIBLE'));

  const glow = new Vehicle(null, 'duramax-glow-01');
  glow.ignition('KEY ON');
  assert.equal(glow.railPsi(), 5100);
  glow.ignition('CRANKING');
  assert.equal(glow.railPsi(), 6200);
  glow.components.glowRelay.condition = 'healthy';
  glow.tick(2000);
  assert.equal(glow.key, 'RUNNING');
  assert.equal(glow.railPsi(), 18200);

  const starved = new Vehicle(null, 'duramax-ckp-02');
  starved.components.ckp.condition = 'healthy';
  starved.components.fuelFilter.condition = 'failed';
  starved.ignition('KEY ON');
  assert.equal(starved.fuel(), 0);
  assert.equal(starved.railPsi(), 400);

  const gas = new Vehicle();
  gas.ignition('KEY ON');
  assert.equal(gas.railPsi(), null);
  assert.equal(gas.pressure('fuel', true), 42);
  assert.match(gas.evidence.fuel, /Fuel rail pressure: 42 PSI/);
});

test('hybrid orange parts stay locked until PPE and the service plug', () => {
  const prius = new Vehicle(null, 'prius-interlock-02');
  assert.match(prius.act('hvCable', 'hand'), /PPE/);
  assert.match(prius.act('ppe', 'hand'), /gloves/);
  assert.match(prius.act('inverter', 'hand'), /service plug/);
  prius.ignition('KEY ON');
  assert.match(prius.act('lockout', 'hand'), /Key OFF/);
  prius.ignition('KEY OFF');
  assert.match(prius.act('lockout', 'hand'), /locked out/);
  assert.match(prius.act('hvPack', 'hand'), /lockout/);
  assert.ok(prius.pids().some(row => row[0] === 'HV LOCKOUT' && row[1] === 'OPEN'));
  prius.act('hood', 'hand');
  assert.match(prius.act('servicePart', 'hand'), /removed/);
  assert.equal(prius.components.interlock.installed, false);
});

test('an intermittent MAP still has to be replaced, and the customer can say it comes back', () => {
  const job = getScenario('civic-map-04');
  assert.equal(job.comeback, true);
  const civic = new Vehicle(null, 'civic-map-04');
  civic.ignition('KEY ON');
  assert.equal(civic.mapKpa(), 102);
  civic.tick(4000);
  assert.equal(civic.mapKpa(), 34);
  assert.equal(civic.faultsCleared(), false);
  assert.equal(comebackLine(job, 8000), null);
  assert.match(comebackLine(job, 15000), /comes and goes/);
  assert.equal(comebackLine(job, 25000), null);
  assert.equal(comebackLine(getScenario('f150-ckp-01'), 15000), null);
});

test('follow-up questions add clues without naming the failed part', () => {
  const job = getScenario('civic-map-04');
  const closed = talk(job, []);
  assert.ok(closed.choices.some(choice => choice.id === 'again'));
  const open = talk(job, ['when', 'light', 'crank', 'again']);
  assert.equal(open.choices.length, 0);
  const blob = open.lines.join(' ').toLowerCase();
  assert.equal(blob.includes('map'), false);
  assert.match(blob, /comes and goes/);
  assert.match(blob, /light came on/);
  assert.equal(expressionFor(90), 'smile');
  assert.equal(expressionFor(10), 'angry');
  assert.match(portraitSvg('A. Shah', 'worried'), /data-mood="worried"/);
});

test('shop pay buys a smoke machine, and progress files round-trip', () => {
  assert.equal(UPGRADES.some(item => item.id === 'scope'), false);
  let play = blankPlay();
  play.purse = 40;
  assert.equal(buyUpgrade(play, 'smoke').ok, false);
  play.purse = 200;
  const bought = buyUpgrade(play, 'smoke');
  assert.equal(bought.ok, true);
  assert.ok(bought.play.owned.includes('smoke'));
  assert.equal(bought.play.purse, 80);
  assert.equal(buyUpgrade(bought.play, 'smoke').ok, false);
  const kept = normalizePlay({owned: ['smoke', 'nope'], purse: 3, comebackHeard: 'civic-map-04'});
  assert.deepEqual(kept.owned, ['smoke']);
  assert.equal(kept.comebackHeard, 'civic-map-04');
  assert.equal(pinchZoom(1, 4, 80), 1);
  assert.equal(pinchZoom(1, 100, 200), 2);
  assert.equal(pinchZoom(2, 100, 400), 2.6);
  const text = packProgress({at: '2026-09-30T00:00:00.000Z', career: {xp: 10}, play: bought.play, bay: {scenarioId: 'f150-ckp-01'}});
  const back = unpackProgress(text);
  assert.equal(back.bay.scenarioId, 'f150-ckp-01');
  assert.equal(back.play.owned[0], 'smoke');
  assert.throws(() => unpackProgress('{}'), /AutoDiag progress/);
});

test('service parts and test pins stay on the vehicle, not on the answer', () => {
  const filterJob = new Vehicle(null, 'civic-filter-03');
  const mapJob = new Vehicle(null, 'civic-map-04');
  filterJob.act('hood', 'hand');
  mapJob.act('hood', 'hand');
  const names = svg => ['Fuel filter', 'MAP sensor', 'Coolant sensor'].filter(name => svg.includes(name));
  assert.deepEqual(names(drawScene('bay', filterJob)), names(drawScene('bay', mapJob)));
  assert.equal(drawScene('bay', filterJob).includes('SERVICE PART'), false);
  assert.equal(drawScene('bay', mapJob).includes('SERVICE PART'), false);
  assert.match(drawScene('wiring', filterJob), /HARNESS REPAIR/);
  assert.match(drawScene('wiring', new Vehicle()), /HARNESS REPAIR/);
  const ckp = new Vehicle(null, 'civic-ckp-01');
  ckp.act('hood', 'hand');
  assert.match(drawScene('bay', ckp), /data-pin="map"/);
  const bike = new Vehicle(null, 'dr650-kill-01');
  bike.act('hood', 'hand');
  assert.match(drawScene('bay', bike), /data-pin="pickup"/);
  assert.equal(drawScene('bay', bike).includes('data-pin="cmp"'), false);
  assert.equal(drawScene('bay', bike).includes('data-pin="injector"'), false);
  const cockpit = drawScene('interior', bike);
  assert.match(cockpit, /data-cockpit="motorcycle"/);
  assert.equal(cockpit.includes('>AUTO DIAG<'), false);
  assert.match(cockpit, /NO CAR DASH/);
  bike.act('cover', 'hand');
  assert.match(drawScene('under', bike), /FRAME GROUND/);
  assert.equal(drawScene('under', bike).includes('G101'), false);
  assert.match(drawScene('wiring', bike), /MAGNETO/);
  const [x, y] = bayPins.dr650.coil;
  assert.ok(Math.hypot(x - 518, y - 262) > 40);
});

test('a correct running bike does not verify or pay without the spark test', () => {
  const bike = new Vehicle(null, 'dr650-kill-01');
  bike.act('hood', 'hand');
  bike.ignition('KEY OFF');
  bike.act('servicePart', 'hand');
  bike.act('servicePart', 'replacement');
  bike.act('obd', 'scanner');
  bike.ignition('KEY ON');
  bike.ignition('CRANKING');
  bike.tick(1800);
  assert.equal(bike.key, 'RUNNING');
  bike.scan('live');
  bike.tick(5200);
  bike.scan('codes');
  assert.equal(bike.verified, false);
  assert.match(bike.finish(), /Missing proof: spark/);
  assert.equal(bike.complete, false);
  bike.ignition('CRANKING');
  bike.spark(true, 'ground');
  bike.tick(200);
  bike.scan('codes');
  assert.equal(bike.verified, true);
});

test('replacing a decoy part is a wrong fit', () => {
  const civic = new Vehicle(null, 'civic-map-04');
  civic.act('hood', 'hand');
  civic.ignition('KEY OFF');
  civic.act('fuelFilter', 'hand');
  civic.act('fuelFilter', 'replacement');
  assert.ok(civic.wrongParts >= 1);
  assert.equal(civic.components.map.condition, 'intermittent');
  assert.equal(civic.faultsCleared(), false);
});

test('shop wallet keeps job pay, and streaks ignore codes', () => {
  let play = blankPlay();
  play.purse = 12;
  play = bankJob(play, 80);
  assert.equal(play.wallet, 160);
  assert.equal(spendable(play), 172);
  const spent = buyUpgrade({...play, purse: 0, wallet: 160}, 'smoke');
  assert.equal(spent.ok, true);
  assert.equal(spent.play.wallet, 40);
  const dated = new Date(2026, 8, 30, 0, 30);
  assert.equal(localDateId(dated), '2026-09-30');
  const step = tutorialView({done: ['hood', 'key', 'scan'], skipped: false}, {hood: true, key: 'KEY ON', obd: true, evidence: 4, measured: 0});
  assert.equal(step.step.id, 'measure');
  const streak = syncPlay(blankPlay(), {evidence: 3, measured: 0, penalties: 0, verified: false, hood: true, key: 'KEY ON', obd: true});
  assert.equal(streak.events.includes('good'), false);
  assert.equal(countedEvidence({measured: 2, evidence: 9}), 2);
});

test('engine recipes differ by family and stay synthetic descriptions', () => {
  assert.equal(familyFor({id: 'f150', engineFamily: 'v6'}), 'v6');
  assert.equal(familyFor({id: 'duramax'}), 'diesel');
  assert.equal(familyFor({id: 'civic'}), 'i4');
  assert.equal(familyFor({platform: 'hybrid'}), 'hybrid');
  assert.equal(familyFor({kind: 'motorcycle'}), 'single');
  assert.ok(ENGINE_RECIPES.diesel.clatter > ENGINE_RECIPES.v6.clatter);
  assert.ok(ENGINE_RECIPES.hybrid.whine > ENGINE_RECIPES.i4.whine);
  assert.ok(ENGINE_RECIPES.single.thump >= ENGINE_RECIPES.v6.thump);
  assert.ok(ENGINE_RECIPES.diesel.idleHz < ENGINE_RECIPES.i4.idleHz);
});
