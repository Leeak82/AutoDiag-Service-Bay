import test from 'node:test';
import assert from 'node:assert/strict';
import {deriveWorkflow} from '../public/workflow.js';

test('starts at complaint confirmation', () => {
  const state = deriveWorkflow({});
  assert.equal(state.current, 'confirm');
  assert.equal(state.completed, 0);
});

test('moves to testing after complaint is reproduced', () => {
  const state = deriveWorkflow({evidence:{complaint:'Starter turns engine normally'}});
  assert.equal(state.confirm, true);
  assert.equal(state.current, 'test');
});

test('requires diagnostic evidence before repair stage', () => {
  const evidence = {
    complaint:'Starter turns engine normally',
    dtc:'P0335',
    rpm:'0 RPM',
    reference:'5.02 V',
    ground:'0.04 V',
    signal:'flat',
    continuity:'0.3 ohm'
  };
  const state = deriveWorkflow({evidence});
  assert.equal(state.test, true);
  assert.equal(state.current, 'repair');
});

test('keeps repair active until replacement is fully reassembled', () => {
  const base = {
    evidence:{complaint:'x',dtc:'x',rpm:'x',reference:'x',ground:'x',signal:'x',continuity:'x'},
    replacements:1,
    components:{ckp:{installed:true,condition:'healthy'}},
    bolt:0,
    connectors:{ckp:{connected:false}}
  };
  const incomplete = deriveWorkflow(base);
  assert.equal(incomplete.repair, false);
  assert.equal(incomplete.current, 'repair');

  const complete = deriveWorkflow({...base,bolt:3,connectors:{ckp:{connected:true}}});
  assert.equal(complete.repair, true);
  assert.equal(complete.current, 'verify');
});

test('completed repair order closes every workflow stage', () => {
  const state = deriveWorkflow({complete:true});
  assert.equal(state.current, 'complete');
  assert.equal(state.completed, 4);
});
