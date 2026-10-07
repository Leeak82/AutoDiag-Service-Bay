import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';

test('phone: meter HUD never covers the stage or sits under the tray, page cannot scroll, toast clears the tray',{timeout:90000},async()=>{
  const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});
  try{
    const base=await new Promise((resolve,reject)=>{child.stdout.on('data',d=>{const m=String(d).match(/http:\/\/127\.0\.0\.1:\d+/);if(m)resolve(m[0]);});child.once('error',reject);});
    const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    try{
      const p=await (await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();
      await p.goto(base);await p.tap('[data-tool="dvom"]');await p.waitForTimeout(400);
      await p.evaluate(()=>{scrollTo(0,600);document.querySelector('#toast').classList.add('show');document.querySelector('#toast').textContent='Lower access area exposed';});
      await p.waitForTimeout(300);
      const r=await p.evaluate(()=>{const b=s=>document.querySelector(s).getBoundingClientRect();return {y:scrollY,inst:b('#instrument'),wrap:b('#sceneWrap'),bar:b('.control-bar'),tray:b('#toolTray'),toast:b('#toast'),probe:b('#instrument .probe-row')};});
      assert.equal(r.y,0,'document scrolled');
      assert.ok(r.inst.top>=r.wrap.bottom-1,'HUD overlaps 3D view');
      assert.ok(r.probe.bottom<=r.bar.top+1,'probe buttons under control bar');
      assert.ok(r.toast.bottom<=r.tray.top,'toast covers tool tray');
    }finally{await browser.close();}
  }finally{child.kill();}
});
