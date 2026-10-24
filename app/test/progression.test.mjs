import test from 'node:test';
import assert from 'node:assert/strict';
import {getVehicle, scenariosFor} from '../public/catalog.js';
import {blankCareer, levelInfo, normalizeCareer, recordResult, scenarioUnlocked, vehicleUnlocked} from '../public/progression.js';

test('xp curve and titles follow the garage ladder', () => {
  assert.equal(levelInfo(0).level, 1);
  assert.equal(levelInfo(0).title, 'Lot Porter');
  assert.equal(levelInfo(149).level, 1);
  assert.equal(levelInfo(150).level, 2);
  assert.equal(levelInfo(150).title, 'Apprentice');
  assert.equal(levelInfo(150 + 250).level, 3);
  const info = levelInfo(40);
  assert.equal(info.toNext, 110);
  assert.equal(info.pct, 27);
});

test('self-study locks vehicles and jobs until the level, instructor does not', () => {
  const career = blankCareer();
  const truck = getVehicle('f150');
  const bike = getVehicle('dr650');
  const hybrid = getVehicle('prius');
  assert.equal(vehicleUnlocked(career, truck), true);
  assert.equal(vehicleUnlocked(career, bike), false);
  assert.equal(vehicleUnlocked(career, hybrid), false);
  const firstTruck = scenariosFor('f150').find(job => job.minLevel === 1);
  const laterTruck = scenariosFor('f150').find(job => job.minLevel > 1);
  assert.equal(scenarioUnlocked(career, firstTruck, truck), true);
  assert.equal(scenarioUnlocked(career, laterTruck, truck), false);
  const instructor = {...career, mode: 'instructor'};
  assert.equal(vehicleUnlocked(instructor, hybrid), true);
  assert.equal(scenarioUnlocked(instructor, scenariosFor('prius')[4], hybrid), true);
});

test('the first verified pass awards xp once and keeps history', () => {
  let career = blankCareer();
  career = recordResult(career, {scenarioId: 'f150-ckp-01', title: 'Cranks', vehicleName: 'F-150', score: 92, verified: true, xp: 140});
  assert.equal(career.xp, 140);
  assert.equal(career.completed['f150-ckp-01'], 92);
  career = recordResult(career, {scenarioId: 'f150-ckp-01', title: 'Cranks', vehicleName: 'F-150', score: 70, verified: true, xp: 140});
  assert.equal(career.xp, 140);
  assert.equal(career.completed['f150-ckp-01'], 92);
  career = recordResult(career, {scenarioId: 'f150-fuse-02', title: 'Fuse', vehicleName: 'F-150', score: 40, verified: false, xp: 120});
  assert.equal(career.xp, 140);
  assert.equal(career.completed['f150-fuse-02'], undefined);
  assert.equal(career.history.length, 3);
  assert.equal(normalizeCareer(null).mode, 'self');
  assert.equal(levelInfo(career.xp).level, 1);
});
