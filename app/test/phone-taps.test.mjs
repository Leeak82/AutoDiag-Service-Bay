import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';

test('phone 390x844 tap targets are at least 44px',{timeout:60000},async()=>{
  const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});
  try{
    const base=await new Promise((resolve,reject)=>{child.stdout.on('data',d=>{const m=String(d).match(/http:\/\/127\.0\.0\.1:\d+/);if(m)resolve(m[0]);});child.once('error',reject);child.once('exit',c=>reject(Error('server exit '+c)));});
    const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    try{
      const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      const p=await ctx.newPage();
      await p.goto(base);await p.waitForTimeout(1800);
      await p.locator('[data-tool="dvom"]').first().tap().catch(()=>{});
      await p.waitForTimeout(500);
      const small=await p.evaluate(()=>[...document.querySelectorAll('button,a,[data-tool],[data-lead],select')].filter(e=>{
        const s=getComputedStyle(e);const q=e.getBoundingClientRect();
        if(!q.width||!q.height||s.visibility==='hidden'||s.display==='none'||e.closest('[hidden]'))return false;
        // stage overflow extras stay hidden until ⋯ opens
        if(['orbitToggle','qualityToggle','labelButton'].includes(e.id))return false;
        return q.width<44||q.height<44;
      }).map(e=>`${e.id||e.dataset.tool||e.dataset.lead||e.tagName} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
      assert.deepEqual(small,[],'undersized: '+small.join(', '));
    }finally{await browser.close();}
  }finally{child.kill();await once(child,'exit');}
});
