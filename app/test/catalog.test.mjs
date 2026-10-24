import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPONENT_ROLES, SCENARIOS, VEHICLES, getScenario, publicCatalog, publicScenarioView, scenariosFor} from '../public/catalog.js';
import {Vehicle, scenario} from '../public/simulation.js';

const PLATFORMS = ['gas-sedan', 'diesel-pickup', 'hybrid', 'motorcycle'];

test('catalog ships three car platforms and a motorcycle', () => {
  assert.ok(VEHICLES.length >= 4);
  for (const platform of PLATFORMS) assert.ok(VEHICLES.some(v => v.platform === platform), platform);
  assert.equal(VEHICLES.find(v => v.platform === 'motorcycle').kind, 'motorcycle');
  assert.equal(scenario.vehicle, '2014 Ford F-150');
  assert.equal(scenario.complaint.includes('stalled once yesterday'), true);
});

test('each vehicle has specs, systems, and five mixed fault scenarios', () => {
  for (const vehicle of VEHICLES) {
    assert.ok(vehicle.systems.length >= 3, vehicle.id);
    assert.equal(typeof vehicle.restV, 'number');
    assert.equal(typeof vehicle.idleRpm, 'number');
    const jobs = scenariosFor(vehicle.id);
    assert.ok(jobs.length >= 5, vehicle.id);
    const categories = new Set(jobs.map(job => job.category));
    for (const category of ['electrical', 'mechanical', 'sensor']) assert.ok(categories.has(category), vehicle.id + ' ' + category);
    for (const job of jobs) {
      assert.ok(job.minLevel >= vehicle.minLevel, job.id);
      assert.ok(job.complaint && job.repair?.procedure && job.proof?.test?.length, job.id);
      for (const fault of job.faults) {
        if (fault.circuit) assert.ok(fault.condition, job.id);
        else {
          const id = fault.component || fault.target;
          assert.ok(id, job.id);
          const v = new Vehicle(null, job.id);
          assert.ok(v.components[id], job.id + ' missing ' + id);
        }
      }
    }
    for (const [, role] of vehicle.components || []) assert.ok(COMPONENT_ROLES.includes(role), role);
  }
});

test('public catalog hides the injected fault and the revealed cause', () => {
  const listed = publicCatalog();
  const blob = JSON.stringify(listed);
  assert.equal(blob.includes('faults'), false);
  assert.equal(blob.includes('cause'), false);
  assert.equal(blob.includes('repair'), false);
  const view = publicScenarioView('dr650-carb-02');
  assert.equal(view.platform, 'motorcycle');
  assert.equal(view.faults, undefined);
  assert.equal(view.cause, undefined);
  assert.equal(getScenario('missing-job'), null);
});
