import {proveCkp} from './ckp-evidence.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {Vehicle} from '../public/simulation.js';
// New sensor in, bolt snug (ratchet), connector still off: the point where the factory close-out starts.
const snug=()=>{const v=new Vehicle(null,'c300-ckp-01');proveCkp(v);v.ignition('KEY OFF');v.act('jumpNeg','wrench10');v.act('lift','hand');for(let i=0;i<4;i++)v.act('panRetainer','hand');v.act('bellyPan','hand');v.act('heatShield','hand');v.act('harnessClip','hand');v.act('connector','hand');
  v.boltDirection='loosen';for(let i=0;i<3;i++)v.act('bolt','socket10');v.act('sensor','hand');v.act('sensor','sandpaper');v.act('sensor','oil');v.act('sensor','replacement');return v;};
const seated=()=>{const v=snug();v.act('sensor','hand');v.boltDirection='tighten';for(let i=0;i<3;i++)v.act('bolt','socket10');return v;};
test('flush-seat check comes before any tightening, including the torque wrench',()=>{
  const v=snug();assert.equal(v.ckpSeat,'cocked');v.torqueSetting=12;
  assert.match(v.act('bolt','torque'),/flush/i);assert.equal(v.ckpTorqued,false);
  v.boltDirection='tighten';assert.match(v.act('bolt','socket10'),/NOT flush/);assert.equal(v.bolt,0);
  v.act('sensor','hand');assert.equal(v.ckpSeat,'flush');assert.match(v.act('bolt','torque'),/snug/i);
});
test('torque wrench: only 12 Nm (9 ft-lb) completes; under and over give feedback',()=>{
  const v=seated();assert.equal(v.bolt,3);
  v.torqueSetting=8;assert.match(v.act('bolt','torque'),/under spec.*12 Nm \(9 ft-lb\)/);assert.equal(v.ckpTorqued,false);
  const p0=v.penalties;v.torqueSetting=18;assert.match(v.act('bolt','torque'),/Over spec.*crack/);assert.equal(v.ckpTorqued,false);assert.ok(v.penalties>p0);
  v.torqueSetting=12;assert.match(v.act('bolt','torque'),/12 Nm \(9 ft-lb\).*spec/);assert.equal(v.ckpTorqued,true);
  v.boltDirection='loosen';v.act('bolt','socket10');assert.equal(v.ckpTorqued,false,'loosening undoes the torque step');
});
test('heat shield and close-out wait for the torque step',()=>{
  const v=seated();v.act('connector','hand');assert.match(v.act('heatShield','hand'),/Torque.*12 Nm/);assert.equal(v.heatShield,false);
  assert.match(v.finish(),/torque the CKP bolt to 12 Nm/);
  v.act('connector','hand');v.torqueSetting=12;v.act('bolt','torque');v.act('connector','hand');v.act('heatShield','hand');assert.equal(v.heatShield,true);
});
test('Cam/Crank Variation Relearn: key ON engine OFF, scanner connected, then complete',()=>{
  const v=seated();v.torqueSetting=12;v.act('bolt','torque');v.act('connector','hand');v.act('jumpNeg','wrench10');
  assert.ok(v.relearnMissing());v.obd=true;v.ignition('KEY OFF');assert.match(v.relearn(),/scan tool|key/i);
  v.ignition('KEY ON');assert.equal(v.relearnCheck(),null);assert.match(v.relearn(),/Relearn complete/);assert.equal(v.relearned,true);assert.ok(!v.relearnMissing());
  v.key='RUNNING';assert.match(v.relearn(),/engine OFF/);
});
test('skipping the relearn: rescan shows P0315, verify fails, close-out says why',()=>{
  const v=seated();v.torqueSetting=12;v.act('bolt','torque');v.act('connector','hand');v.act('jumpNeg','wrench10');v.obd=true;
  v.ignition('KEY ON');v.clearCodes();v.key='RUNNING';v.runTime=v.clearRun+6000;v.evidence.rpmRestored='idle';
  const s=v.scan('codes');assert.equal(v.verified,false);assert.ok(v.p0315);assert.ok(s.codes.some(c=>c.code==='P0315'));
  assert.match(v.finish(),/Relearn|reassembly/i);
  assert.match(v.relearn(),/engine OFF/,'relearn refuses with the engine running');
  v.key='KEY ON';v.relearn();assert.ok(v.p0315,'P0315 stays stored until codes are cleared');
  v.clearCodes();assert.equal(v.p0315,false);
});
test('UI: torque wrench tool (300 only) with a setting select, FUNCS page with the relearn and a progress bar',()=>{
  const ui=readFileSync(new URL('../public/ui.js',import.meta.url),'utf8');
  assert.match(ui,/\['torque','Torque wrench'/);assert.match(ui,/id==='torque'\)&&!v\.ckpUnder\)return false/);
  assert.match(ui,/id=\\?"torqueSet\\?"/);assert.match(ui,/data-page=\\?"functions\\?"/);
  assert.match(ui,/Cam\/Crank Variation Relearn/);assert.match(ui,/relearn-bar/);assert.match(ui,/Relearn complete/);
  const st=readFileSync(new URL('../public/stage3d.js',import.meta.url),'utf8');
  assert.match(st,/'wrench10', 'torque'/);assert.match(st,/torque: \['bolt'\]/);assert.match(st,/\} else refs\.pan300\.rotation\.z = 0;/,'refitted pan must lie flat again (was swallowed by a comment)');assert.match(st,/redCable[\s\S]{0,40}o\.visible = !under/);
});
