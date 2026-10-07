import test from 'node:test';import assert from 'node:assert';
import {Vehicle} from '../public/simulation.js';
const fresh=()=>{const v=new Vehicle(null,'c300-ckp-01');v.ignition('KEY OFF');return v;};
test('300 CKP is reached from underneath behind the pan, shield and harness retainer',()=>{
  const v=fresh();assert.ok(v.ckpUnder);
  assert.match(v.act('connector','hand'),/lift/i);v.act('lift','hand');
  assert.match(v.act('connector','hand'),/belly pan/i);assert.match(v.act('bellyPan','hand'),/retainer/i);
  for(let i=0;i<4;i++)v.act('panRetainer','hand');assert.equal(v.panRetainers,0);v.act('bellyPan','hand');assert.equal(v.bellyPan,false);
  assert.match(v.act('connector','hand'),/heat shield/i);v.act('heatShield','hand');
  assert.match(v.act('connector','hand'),/jump post/i);v.act('jumpNeg','wrench10');assert.equal(v.batteryConnected,false);
  assert.match(v.act('connector','hand'),/harness retainer/i);v.act('harnessClip','hand');
  v.act('connector','hand');assert.equal(v.connectors.ckp.connected,false);
  v.boltDirection='loosen';assert.match(v.act('bolt','socket8'),/10 mm/);for(let i=0;i<3;i++)v.act('bolt','socket10');assert.equal(v.bolt,0);
  v.act('sensor','hand');assert.equal(v.components.ckp.installed,false);
  assert.match(v.act('sensor','replacement'),/bore/);v.act('sensor','sandpaper');assert.match(v.act('sensor','replacement'),/O-ring/);v.act('sensor','oil');v.act('sensor','replacement');assert.equal(v.ckpSeat,'cocked');
});
test('300 CKP: a sensor that is not flush gets flagged and the bolt refuses',()=>{
  const v=fresh();v.act('jumpNeg','wrench10');v.act('lift','hand');for(let i=0;i<4;i++)v.act('panRetainer','hand');v.act('bellyPan','hand');v.act('heatShield','hand');v.act('harnessClip','hand');v.act('connector','hand');
  v.boltDirection='loosen';for(let i=0;i<3;i++)v.act('bolt','socket10');v.act('sensor','hand');v.act('sensor','sandpaper');v.act('sensor','oil');v.act('sensor','replacement');
  const p0=v.penalties;v.boltDirection='tighten';assert.match(v.act('bolt','socket10'),/NOT flush/);assert.equal(v.bolt,0);assert.ok(v.badSeat>=1);assert.ok(v.penalties>p0);
  v.act('sensor','hand');assert.equal(v.ckpSeat,'flush');for(let i=0;i<3;i++)v.act('bolt','socket10');assert.equal(v.bolt,3);
});
test('300 CKP: close-out requires reverse reassembly (shield, clip, pan + 4 pins, lift down, battery)',()=>{
  const v=fresh();v.act('jumpNeg','wrench10');v.act('lift','hand');for(let i=0;i<4;i++)v.act('panRetainer','hand');v.act('bellyPan','hand');
  assert.match(v.finish(),/Finish reassembly:.*belly pan.*lower the lift.*battery/);
  assert.match(v.act('bellyPan','hand'),/./);v.act('heatShield','hand');assert.match(v.act('heatShield','hand'),/./);
});
test('other vehicles keep the original hood-side CKP flow',()=>{const v=new Vehicle(null,'f150-ckp-01');assert.ok(!v.ckpUnder);v.ignition('KEY OFF');assert.match(v.act('connector','hand'),/hood/i);});
test('300 CKP access parts are modelled in 3D so the stage keeps the bay/underbody views',async()=>{
  const {stageCovers,idsInMarkup}=await import('../public/stageConfig.js');const {drawScene}=await import('../public/scene.js');
  const v=fresh();v.hood=true;for(const w of ['bay','under'])assert.ok(stageCovers(w,v,idsInMarkup(drawScene(w,v))),w);
  v.lifted=true;for(let i=0;i<4;i++)v.act('panRetainer','hand');v.act('bellyPan','hand');v.act('heatShield','hand');assert.ok(stageCovers('under',v,idsInMarkup(drawScene('under',v))),'under open');
});
