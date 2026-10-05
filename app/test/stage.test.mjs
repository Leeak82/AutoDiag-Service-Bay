import test from 'node:test';
import assert from 'node:assert/strict';
import {drawScene} from '../public/scene.js';
import {Vehicle} from '../public/simulation.js';
import {idsInMarkup, stageCovers, bodyFor} from '../public/stageConfig.js';

test('3D stage models every F-150 tap target in bay, interior and under views', () => {
  const v = new Vehicle(null, 'f150-ckp-01'); v.hood = true; v.cover = false;
  for (const view of ['bay', 'interior', 'under']) {
    const ids = idsInMarkup(drawScene(view, v));
    assert.ok(ids.parts.size + ids.pins.size > 0, view);
    assert.equal(stageCovers(view, v, ids), true, view);
  }
  assert.equal(bodyFor(v).style, 'truck');
});

test('stage falls back to SVG when a view has an unmodeled target', () => {
  const ids = {parts: new Set(['hood', 'mysteryPart']), pins: new Set()};
  assert.equal(stageCovers('bay', {spec: {kind: 'car'}}, ids), false);
  assert.equal(stageCovers('bay', {spec: {kind: 'motorcycle'}}, {parts: new Set(), pins: new Set()}), false);
});
