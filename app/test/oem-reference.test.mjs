import test from 'node:test';import assert from 'node:assert/strict';
import {Vehicle} from '../public/simulation.js';
import {IPM_FUSES,getFuseByCavity,fuseEffects,referenceNetworkFor,sharedReferenceLoads} from '../public/oemReference.js';
function fixed(){const v=new Vehicle();v.act('hood','hand');v.act('cover','hand');v.act('connector','hand');for(let i=0;i<3;i++)v.act('bolt','socket8');v.act('sensor','hand');v.act('sensor','replacement');for(let i=0;i<3;i++)v.act('bolt','socket8');v.act('connector','hand');return v;}
function crank(v){v.ignition('KEY ON');const r=v.ignition('CRANKING');for(let i=0;i<20;i++)v.tick(100);return r;}
test('2012 Chrysler 300 IPM fuse table matches owner guide entries',()=>{
  assert.deepEqual(IPM_FUSES.map(f=>[f.cavity,f.amps,f.description]),[[4,30,'Starter'],[28,25,'Fuel Pump'],[31,25,'Engine Module']]);
  assert.equal(getFuseByCavity('28').amps,25);assert.equal(getFuseByCavity(7),null);
  assert.deepEqual(fuseEffects([]),{noCrank:false,noRun:false,fuelPumpPowered:true,pcmPowered:true});});
test('healthy repaired vehicle starts; open starter fuse = no crank; open fuel pump fuse = cranks no run',()=>{
  const ok=fixed();crank(ok);assert.equal(ok.key,'RUNNING');
  const s=fixed();s.setIpmFuse(4);assert.match(crank(s),/No crank/);assert.notEqual(s.key,'CRANKING');assert.notEqual(s.key,'RUNNING');
  const f=fixed();f.setIpmFuse(28);crank(f);assert.equal(f.key,'CRANKING');assert.equal(f.canRun(),false);
  f.setIpmFuse(28,false);assert.equal(f.canRun(),true);});
test('shared 5V reference networks F855/F856',()=>{
  assert.equal(referenceNetworkFor('ckp'),'F855');assert.equal(referenceNetworkFor('cmp'),'F856');assert.equal(referenceNetworkFor('map'),'F856');
  assert.deepEqual(sharedReferenceLoads('ckp'),['oilPressure','throttleBody','acPressure','app1']);assert.equal(referenceNetworkFor('coil'),null);});
