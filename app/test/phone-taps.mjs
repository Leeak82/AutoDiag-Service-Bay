import {chromium} from 'playwright';
const b=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();
await p.goto('http://127.0.0.1:34575');await p.waitForTimeout(2500);
await p.locator('[data-tool="dvom"]').first().tap().catch(()=>{});await p.waitForTimeout(800);
const r=await p.evaluate(()=>[...document.querySelectorAll('button,a,[data-tool],[data-lead],select,input')].filter(e=>{const s=getComputedStyle(e);const q=e.getBoundingClientRect();return q.width&&q.height&&s.visibility!=='hidden'&&(q.width<44||q.height<44)}).map(e=>`${e.tagName}#${e.id}.${(e.className+'').slice(0,20)}[${e.dataset.tool||e.dataset.lead||e.dataset.view||''}] ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
console.log(r.join('\n'));await b.close();
