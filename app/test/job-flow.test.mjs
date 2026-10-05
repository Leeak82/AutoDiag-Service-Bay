import test from 'node:test';
import assert from 'node:assert/strict';
import {Vehicle} from '../public/simulation.js';

function access(v){v.act('hood','hand');v.act('cover','hand');}
function diagnose(v){
  access(v);v.act('obd','scanner');v.ignition('KEY ON');v.scan('codes');
  v.measure('dc','bat+','bat-');v.measure('dc','ref','ground');v.measure('dc','gnd','ground');
  v.ignition('CRANKING');v.tick(500);v.scan('live');v.waveform('sig','ground');v.release();
  v.ignition('KEY OFF');v.act('connector','hand');v.act('pcmConnector','hand');
  v.measure('ohm','sig','pcm');v.act('pcmConnector','hand');
}
function repair(v){
  for(let i=0;i<3;i++)v.act('bolt','socket8');
  v.act('sensor','hand');v.act('sensor','replacement');
  for(let i=0;i<3;i++)v.act('bolt','socket8');
  v.act('connector','hand');
}

test('F-150 CKP job plays confirm → test → repair → verify → results',()=>{
  const v=new Vehicle();
  assert.equal(v.scenarioId,'f150-ckp-01');
  diagnose(v);
  for(const k of ['complaint','dtc','battery','reference','ground','rpm','signal','continuity']) assert.ok(v.evidence[k],k);
  assert.deepEqual(v.proofGaps(),[]);
  repair(v);
  assert.equal(v.components.ckp.condition,'healthy');
  assert.equal(v.bolt,3);
  assert.equal(v.connectors.ckp.connected,true);
  v.ignition('KEY ON');
  assert.equal(v.sensorOK(),true);
  assert.equal(v.canRun(),true);
  v.ignition('CRANKING');v.tick(1500);
  assert.equal(v.key,'RUNNING');
  v.scan('live');
  assert.ok(v.evidence.rpmRestored);
  v.clearCodes();v.tick(5200);v.scan('codes');
  assert.equal(v.verified,true);
  assert.match(v.finish(),/Repair verified|Work order closed/i);
  assert.equal(v.complete,true);
});
