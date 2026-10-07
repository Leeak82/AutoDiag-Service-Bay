import test from 'node:test';
import assert from 'node:assert/strict';
import {MEASURE_IDS, Vehicle} from '../public/simulation.js';
import {drawScene} from '../public/scene.js';
import {SCENARIOS, getScenario} from '../public/catalog.js';
import {ENGINE_RECIPES, familyFor} from '../public/audio.js';
import {expressionFor, portraitSvg, talk} from '../public/customers.js';
import {bayPins} from '../public/bays.js';
import {
  UPGRADES, blankPlay, normalizePlay, buyUpgrade, pinchZoom, packProgress, unpackProgress, comebackLine,
  bankJob, spendable, localDateId, tutorialView, syncPlay, countedEvidence, customerCard,
  freshBoard, advanceBoard, abandonToBoard, offerFor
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
  const profile = civic.faultProfile('map');
  civic.tick(profile.period + profile.offset + 200);
  assert.ok(civic.mapKpa() < 50);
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

test('every job repair, test point, and required proof is reachable in a rendered view', () => {
  const proofMark = {
    reference: 'data-pin="ref"',
    ground: 'data-pin="gnd"',
    signal: 'data-pin="sig"',
    continuity: 'data-pin="pcm"',
    fuel: 'data-part="fuelPort"',
    spark: 'data-pin="coil"',
    glow: 'data-pin="glow"',
    map: 'data-pin="map"',
    ect: 'data-pin="ect"',
    interlock: 'data-pin="interlock"',
    resolver: 'data-pin="resolver"',
    pickup: 'data-pin="pickup"',
    battery: 'data-pin="bat+"',
    compression: 'data-part="plug"',
    insulation: 'data-part="hvCable"',
    cam: 'data-pin="cmp"',
    refMissing: 'data-pin="ref"'
  };
  assert.equal(SCENARIOS.length >= 25, true);
  for (const job of SCENARIOS) {
    const vehicle = new Vehicle(null, job.id);
    vehicle.act('hood', 'hand');
    if (vehicle.cover) vehicle.act('cover', 'hand');
    vehicle.fuseCover = false;
    if (vehicle.ckpUnder) Object.assign(vehicle, {lifted: true, bellyPan: false, panRetainers: 0, heatShield: false});  // 300: CKP reached from underneath
    vehicle.coilOut = true;
    const bay = drawScene('bay', vehicle);
    const under = drawScene('under', vehicle);
    const fuses = drawScene('fuses', vehicle);
    const wiring = drawScene('wiring', vehicle);
    const all = `${bay}${under}${fuses}${wiring}${drawScene('interior', vehicle)}`;
    if (job.repair.procedure === 'sensor-bolt') {
      assert.match(under, /data-part="sensor"/, job.id);
      assert.match(under, /data-part="bolt"/, job.id);
    } else if (job.repair.procedure === 'service-part') {
      assert.match(all, new RegExp(`data-part="${job.repair.component}"`), job.id);
    } else if (job.repair.procedure === 'fuse') assert.match(fuses, /data-part="fuse"/, job.id);
    else if (job.repair.procedure === 'coil') assert.match(bay, /data-part="coilBody"/, job.id);
    else if (job.repair.procedure === 'battery') assert.match(bay, /data-part="battery"/, job.id);
    else if (job.repair.procedure === 'circuit') assert.match(wiring, /data-part="wireRepair"/, job.id);
    else assert.fail(job.id);
    for (const key of job.proof.test) {
      if (['complaint', 'dtc', 'rpm'].includes(key)) continue;
      const mark = proofMark[key].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      assert.match(all, new RegExp(mark), `${job.id} ${key}`);
    }
  }
  const cam = new Vehicle(null, 'f150-cmp-04');
  cam.act('hood', 'hand');
  assert.match(drawScene('bay', cam), /data-part="cmp"/);
});

test('a pulled service plug blocks READY, and skipping HV PPE is penalized', () => {
  const prius = new Vehicle(null, 'prius-ect-05');
  prius.components.ect.condition = 'healthy';
  prius.act('ppe', 'hand');
  prius.ignition('CRANKING');
  prius.tick(2000);
  assert.equal(prius.key, 'RUNNING');
  assert.equal(prius.stateLabel(), 'READY');
  prius.ignition('KEY OFF');
  prius.act('lockout', 'hand');
  prius.ignition('CRANKING');
  prius.tick(2000);
  assert.notEqual(prius.stateLabel(), 'READY');
  assert.notEqual(prius.key, 'RUNNING');
  const hv = new Vehicle(null, 'prius-isolation-06');
  hv.act('hood', 'hand');
  const before = hv.penalties;
  assert.match(hv.act('isolation', 'hand'), /gloves/);
  assert.ok(hv.penalties > before);
  assert.equal(hv.components.isolation.installed, true);
  hv.act('ppe', 'hand');
  hv.act('lockout', 'hand');
  assert.match(hv.shopTool('hvTester'), /0\.2 MΩ/);
  hv.act('isolation', 'hand');
  hv.act('isolation', 'replacement');
  assert.equal(hv.components.isolation.condition, 'healthy');
  assert.equal(hv.canRun(), false);
  hv.act('lockout', 'hand');
  assert.equal(hv.lockedOut, false);
  hv.ignition('KEY ON');
  assert.equal(hv.canRun(), true);
  hv.ignition('CRANKING');
  hv.tick(2000);
  assert.equal(hv.stateLabel(), 'READY');
});

test('a correct carbureted repair does not demand a codes page or drop the streak', () => {
  const bike = new Vehicle(null, 'dr650-carb-02');
  bike.act('hood', 'hand');
  bike.ignition('CRANKING');
  bike.tick(300);
  bike.spark(true, 'ground');
  bike.pressure('fuel', true);
  bike.release();
  bike.ignition('KEY OFF');
  const before = bike.penalties;
  bike.act('servicePart', 'hand');
  bike.act('servicePart', 'replacement');
  assert.equal(bike.penalties, before);
  bike.act('obd', 'scanner');
  bike.ignition('KEY ON');
  bike.ignition('CRANKING');
  bike.tick(1800);
  assert.equal(bike.key, 'RUNNING');
  bike.scan('live');
  bike.tick(5200);
  assert.equal(bike.verified, true);
  assert.equal(bike.sequence.includes('scan'), false);
  const stepped = syncPlay(blankPlay(), {evidence: 4, measured: 2, penalties: bike.penalties, verified: false, hood: true, key: 'RUNNING', obd: true});
  assert.equal(stepped.events.includes('wrong'), false);
});

test('each vehicle has an intermittent fault, and the board returns a missed job', () => {
  for (const id of ['f150-cmp-04', 'civic-map-04', 'duramax-glow-01', 'prius-ect-05', 'dr650-kill-01']) {
    assert.equal(getScenario(id).faults.some(fault => fault.condition === 'intermittent'), true, id);
  }
  const board = freshBoard(SCENARIOS, 0);
  assert.ok(board.queue.length >= 3);
  assert.ok(new Set(board.queue.map(card => card.tier)).size >= 1);
  const later = advanceBoard(board, SCENARIOS, 45000);
  assert.ok(later.queue.length > board.queue.length);
  const tired = advanceBoard(board, SCENARIOS, 1000);
  assert.ok(tired.queue[0].patience < board.queue[0].patience);
  let play = abandonToBoard({...blankPlay(), wallet: 100, board}, getScenario('f150-ckp-01'));
  assert.equal(play.wallet, 75);
  assert.equal(play.board.queue[0].comeback, true);
  assert.equal(play.board.queue[0].mood, 'angry');
  assert.ok(play.board.queue[0].pay < offerFor(getScenario('f150-ckp-01')));
});

test('shop tools work on the vehicles they apply to and do not count as streak measurements', () => {
  assert.equal(MEASURE_IDS.has('smoke'), false);
  assert.equal(MEASURE_IDS.has('insulation'), false);
  assert.equal(UPGRADES.some(item => item.id === 'scope'), false);
  assert.ok(UPGRADES.some(item => item.id === 'hv-tester'));
  const prius = new Vehicle(null, 'prius-12v-01');
  prius.act('hood', 'hand');
  assert.match(drawScene('bay', prius), /data-part="intake"/);
  assert.match(prius.act('intake', 'smoke'), /Smoke/);
  prius.ignition('KEY ON');
  assert.match(prius.shopTool('transducer'), /PSI/);
  assert.match(prius.shopTool('railGauge'), /PSI/);
  assert.match(prius.shopTool('scanPro'), /Enhanced scan/);
  assert.match(prius.shopTool('lift'), /lift/i);
  const bike = new Vehicle(null, 'dr650-carb-02');
  bike.act('hood', 'hand');
  assert.match(bike.act('intake', 'smoke'), /Smoke/);
  const shelf = drawScene('bay', bike);
  const decoys = ['Kill switch', 'Pickup coil', 'Rings', 'Air filter', 'Clutch switch'].filter(name => shelf.includes(name));
  assert.ok(decoys.length >= 4);
  const stepped = syncPlay(blankPlay(), {evidence: 6, measured: 0, penalties: 0, verified: false, hood: true, key: 'KEY ON', obd: true});
  assert.equal(stepped.events.includes('good'), false);
});

test('service views are per vehicle, and the bike does not use car names', () => {
  const cabins = new Set();
  const boxes = new Set();
  const lowers = new Set();
  for (const id of ['f150-ckp-01', 'civic-ckp-01', 'duramax-glow-01', 'prius-12v-01']) {
    const vehicle = new Vehicle(null, id);
    vehicle.act('hood', 'hand');
    cabins.add((drawScene('interior', vehicle).match(/data-cabin="[^"]+"/) || [])[0]);
    boxes.add((drawScene('fuses', vehicle).match(/data-fusebox="[^"]+"/) || [])[0]);
    lowers.add((drawScene('under', vehicle).match(/data-under="[^"]+"/) || [])[0]);
  }
  assert.equal(cabins.size, 4);
  assert.equal(boxes.size, 4);
  assert.equal(lowers.size, 4);
  const bike = new Vehicle(null, 'dr650-kill-01');
  bike.act('hood', 'hand');
  const panel = drawScene('fuses', bike);
  assert.match(panel, /data-panel="motorcycle"/);
  assert.match(panel, /UNDER THE SEAT/);
  assert.equal(panel.includes('RELEASE COVER'), false);
  assert.match(bike.act('hood', 'hand'), /Seat lowered/);
  bike.act('hood', 'hand');
  bike.act('obd', 'scanner');
  assert.match(bike.history.at(-1), /Tach lead seated/);
  const card = customerCard(getScenario('f150-cmp-04'));
  assert.equal(card.lines.join(' ').toLowerCase().includes('sensor or the circuit'), false);
  const rich = talk(getScenario('prius-ect-05'), ['crank']);
  assert.equal(/Sometimes it turns/i.test(rich.lines.join(' ')), false);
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

test('insulation retest, cam proof, and a one-time HV skip', () => {
  const hv = new Vehicle(null, 'prius-isolation-06');
  assert.equal(hv.worked(), false);
  hv.act('hood', 'hand');
  hv.act('obd', 'scanner');
  hv.ignition('KEY ON');
  hv.scan('codes');
  hv.ignition('KEY OFF');
  hv.act('ppe', 'hand');
  hv.act('lockout', 'hand');
  assert.match(hv.shopTool('hvTester'), /0\.2 MΩ/);
  const before = hv.penalties;
  hv.act('isolation', 'hand');
  hv.act('isolation', 'replacement');
  assert.equal(hv.penalties, before);
  assert.match(hv.shopTool('hvTester'), /450 MΩ/);
  assert.match(hv.evidence.insulation, /450 MΩ/);
  const skipped = new Vehicle(null, 'prius-isolation-06');
  skipped.act('hood', 'hand');
  assert.match(skipped.act('isolation', 'hand'), /gloves/);
  assert.equal(skipped.penalties, 15);
  assert.match(skipped.act('isolation', 'hand'), /already on this job/);
  assert.equal(skipped.penalties, 15);
  const restored = new Vehicle(JSON.parse(JSON.stringify(skipped)));
  assert.match(restored.act('isolation', 'hand'), /already on this job/);
  assert.equal(restored.penalties, 15);
  const early = new Vehicle(null, 'f150-cmp-04');
  early.act('hood', 'hand');
  early.act('obd', 'scanner');
  early.ignition('KEY ON');
  early.scan('codes');
  early.ignition('KEY OFF');
  early.act('cmp', 'hand');
  early.act('cmp', 'replacement');
  assert.equal(early.penalties, 12);
  const metered = new Vehicle(null, 'f150-cmp-04');
  metered.act('hood', 'hand');
  metered.act('obd', 'scanner');
  metered.ignition('KEY ON');
  metered.scan('codes');
  metered.measure('dc', 'cmp', 'ground');
  metered.ignition('KEY OFF');
  metered.act('cmp', 'hand');
  metered.act('cmp', 'replacement');
  assert.equal(metered.penalties, 0);
  assert.match(getScenario('f150-cmp-04').complaint, /stalls/);
  assert.equal(/never fires/i.test(getScenario('f150-cmp-04').complaint), false);
  const livePrius = new Vehicle(null, 'prius-isolation-06');
  livePrius.act('hood', 'hand');
  const live = drawScene('bay', livePrius);
  assert.match(live, /LOCKOUT OPEN/);
  assert.equal(live.includes('HV LOCKED'), false);
  const locked = new Vehicle(null, 'prius-isolation-06');
  locked.act('hood', 'hand');
  locked.act('ppe', 'hand');
  locked.act('lockout', 'hand');
  assert.match(drawScene('bay', locked), /HV LOCKED/);
  const board = freshBoard(SCENARIOS, 0);
  assert.ok(board.queue[0].patience >= 600000);
  assert.ok(board.queue[0].maxPatience >= board.queue[0].patience);
  const offer = offerFor(getScenario('f150-filter-03'));
  const paid = bankJob({...blankPlay(), jobOffer: Math.round(offer * 0.6), jobComeback: true, elapsedMs: 0}, 100);
  assert.equal(paid.lastPayout.comeback, true);
  assert.ok(paid.lastPayout.paid < offer);
  assert.equal(paid.wallet, paid.lastPayout.paid);
  const angry = portraitSvg('D. Okonkwo', 'angry');
  assert.match(angry, /data-mood="angry"/);
  assert.match(drawScene('bay', new Vehicle(null, 'dr650-kill-01')), /Open the fuse panel/);
  assert.equal(drawScene('fuses', new Vehicle(null, 'dr650-carb-02')).includes('Focus fuse box'), false);
});
