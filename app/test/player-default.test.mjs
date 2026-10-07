import test from 'node:test';import assert from 'node:assert';import {readFileSync} from 'node:fs';
import {PLAYER_DEFAULT_SCENARIO_ID,getScenario} from '../public/catalog.js';
test('new and migrated players land on the 300; old non-300 saves reset once',()=>{
  assert.match(PLAYER_DEFAULT_SCENARIO_ID,/^c300-/);assert.ok(getScenario(PLAYER_DEFAULT_SCENARIO_ID));
  const ui=readFileSync(new URL('../public/ui.js',import.meta.url),'utf8');
  assert.match(ui,/autodiag-save-ver'\)!=='2'/);assert.match(ui,/new Vehicle\(saved\?\.vehicle,saved\?\.vehicle\?\.scenarioId\?undefined:PLAYER_DEFAULT_SCENARIO_ID\)/);
});
test('300 bay view: hood closed frames front 3/4, hood open frames engine300',()=>{const s=readFileSync(new URL('../public/stage3d.js',import.meta.url),'utf8');assert.match(s,/'c300' \? \(state\.v\?\.hood \? 'engine300' : 'front34'\)/);});
