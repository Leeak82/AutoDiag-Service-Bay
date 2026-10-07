// Next-pass shots: fuse box, phone meter ground, Chrysler 300 bay. ONLY=desktop|phone, STEPS=fuse,meter,c300
// at desktop and phone sizes. Usage: SHOT_DIR=... TEST_URL=... node test/phase0-shots.mjs
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const dir=process.env.SHOT_DIR||'test-results/phase0';
const url=process.env.TEST_URL||'http://127.0.0.1:34575';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const problems=[];
for(const [tag,vp,mobile] of [['desktop',{width:1280,height:800},false],['phone',{width:390,height:844},true]].filter(([t])=>!process.env.ONLY||process.env.ONLY===t)){
 const ctx=await browser.newContext({viewport:vp,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});
 const p=await ctx.newPage();p.setDefaultTimeout(15000);
 p.on('pageerror',e=>problems.push(`${tag} pageerror ${e.message}`));
 p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))problems.push(`${tag} console ${m.text()}`);});
 const shot=async(name)=>{await p.waitForTimeout(900);await p.screenshot({path:`${dir}/${tag}-${name}.png`,timeout:60000});};
 const click=async(s)=>{const l=p.locator(s).first();await l.scrollIntoViewIfNeeded();await (mobile?l.tap():l.click());};
 const tool=id=>click(`[data-tool="${id}"]`), view=id=>click(`[data-view="${id}"]`);
 // When the 3D stage owns the view, tap the projected 3D part/pin, which proves the 3D targets line up.
 const tap3d=async(kind,id)=>{await p.waitForFunction(()=>window.__stage&&!window.__stage.busy);await p.waitForTimeout(220);let pt=await p.evaluate(([k,i])=>window.__stage.screenPoint(k,i),[kind,id]);if(pt&&pt.visible&&await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName!=='CANVAS',[pt.x,pt.y])){await p.evaluate(()=>{document.querySelector('#bay3d').scrollIntoView({block:'end'});});await p.waitForTimeout(300);pt=await p.evaluate(([k,i])=>window.__stage.screenPoint(k,i),[kind,id]);}if(!pt||!pt.visible)throw Error(`3D ${kind} ${id} not on screen`);const hit=await p.evaluate(([x,y])=>window.__stage.pick(x,y),[pt.x,pt.y]);if(hit?.id!==id)problems.push(`${tag} 3D ${kind} ${id} occluded by ${hit?.kind}:${hit?.id}`);if(mobile)await p.touchscreen.tap(pt.x,pt.y);else await p.mouse.click(pt.x,pt.y);};
 const is3d=()=>p.evaluate(()=>document.body.classList.contains('stage3d'));
 const part=async id=>{if(await is3d())return tap3d('part',id);await click(`[data-part="${id}"] .outline`);};
 const lead1=async(c,id)=>{await click(`[data-lead="${c}"]`);if(await is3d())return tap3d('pin',id);await click(`[data-pin="${id}"] .tip`);};
 // Retry once if the tap landed while the camera was still settling (lead still unplaced).
 const lead=async(c,id)=>{const before=await p.locator(`#${c}Where`).innerText().catch(()=>'');await lead1(c,id);await p.waitForTimeout(250);const after=await p.locator(`#${c}Where`).innerText().catch(()=>'');if(/Not connected/.test(after)||(after===before&&before)){problems.length&&console.log('lead retry',c,id,problems.at(-1));await p.waitForTimeout(800);await lead1(c,id);}};
 const waitText=async(s,text)=>{try{await p.waitForFunction(({s,text})=>document.querySelector(s)?.textContent.includes(text),{s,text});}catch(e){throw Error(tag+' '+s+' wanted '+text+' got '+(await p.locator(s).innerText()).slice(0,80)+' red='+(await p.locator('#redWhere').innerText().catch(()=>''))+' black='+(await p.locator('#blackWhere').innerText().catch(()=>''))+' problems='+problems.join(' | ')+' sim='+(await p.evaluate(()=>{const v=window.__v;return JSON.stringify({gaps:v.proofGaps(),ev:Object.keys(v.evidence),rt:Math.round(v.runTime),cr:Math.round(v.clearRun),cl:v.cleared,dtc:v.dtc,key:v.key})}).catch(()=>'')));}};
 const steps=(process.env.STEPS||'fuse,meter,c300').split(',');
 const base=async()=>{await p.goto(url);await p.evaluate(()=>localStorage.clear());await p.goto(url);await p.waitForFunction(()=>window.__stage,{timeout:20000});await p.evaluate(async()=>{await window.__stage.awaitCad?.();});await p.waitForTimeout(600);};
 const out=n=>p.screenshot({path:`${dir}/${n}.png`,timeout:60000});
 if(steps.includes('fuse')&&tag==='desktop'){await base();await view('fuses');await p.waitForFunction(()=>!window.__stage.busy);
  if(!(await is3d()))problems.push('fuses view not 3D');
  await tool('hand');await part('fuseCover');await p.waitForTimeout(500);await tool('puller');await part('ipm28');await waitText('#toast','pulled');
  await tool('dvom');await lead('black','bat-');await lead('red','ipm28a');await waitText('#reading','12.');
  console.log('FUSE',await p.evaluate(()=>JSON.stringify({open:[...window.__v.ipmOpen()],reading:document.querySelector('#reading')?.textContent})));
  await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(900);await out('desktop-fusebox');}
 if(steps.includes('meter')&&tag==='phone'){await base();await part('hood');await p.waitForFunction(()=>!window.__stage.busy);
  await part('cover');await p.waitForFunction(()=>!window.__stage.busy);await click('#keyOn');
  await tool('dvom');await view('under');await lead('black','ground');await lead('red','ref');await waitText('#reading','5.0');console.log('PRE',await p.evaluate(()=>JSON.stringify({btn:(()=>{const b=document.querySelector('[data-lead=red]').getBoundingClientRect();const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return [b.y,e?.tagName,e?.getAttribute('class'),e?.parentElement?.id,e?.parentElement?.className,e?.closest('[id]')?.id].join(',')})(),gnd:window.__stage.screenPoint('pin','gnd'),y:scrollY,ih:innerHeight,hud:document.querySelector('#instrument').getBoundingClientRect().toJSON(),wrap:document.querySelector('#sceneWrap').getBoundingClientRect().toJSON(),at:(()=>{const q=window.__stage.screenPoint('pin','gnd');const e=document.elementFromPoint(q.x,q.y);return e?.id||e?.className})(),pick:(()=>{const q=window.__stage.screenPoint('pin','gnd');return window.__stage.pick(q.x,q.y)})(),ref:window.__stage.screenPoint('pin','ref')})));await lead('red','gnd');console.log('POST',await p.evaluate(()=>[JSON.stringify(window.__lastPick),document.querySelector('#toast').textContent,document.querySelector('#selection').textContent,scrollY,JSON.stringify(window.__stage.screenPoint('pin','gnd'))].join(' | ')));await waitText('#redWhere','LOW REF');
  const red=await p.evaluate(()=>({pt:window.__stage.screenPoint('pin','gnd'),y:scrollY,hud:document.querySelector('#instrument')?.getBoundingClientRect().toJSON(),toast:document.querySelector('#toast')?.getBoundingClientRect().toJSON(),tray:document.querySelector('#toolTray')?.getBoundingClientRect().toJSON(),wrap:document.querySelector('#sceneWrap').getBoundingClientRect().toJSON()}));console.log('REDWHERE',await p.locator('#redWhere').innerText(),JSON.stringify(red));
  await p.waitForTimeout(900);await out('phone-meter-ground');}
 if(steps.includes('c300')){await base();await p.evaluate(()=>window.__startJob('c300-ckp-01'));await p.waitForTimeout(1500);await p.waitForFunction(()=>window.__stage,{timeout:20000});await p.evaluate(async()=>{await window.__stage.awaitCad?.();});
  if(tag==='desktop'){if(await p.evaluate(()=>!!window.__v?.hood)){await part('hood');await p.waitForFunction(()=>!window.__stage.busy);}console.log('HOOD before front34',await p.evaluate(()=>!!window.__v?.hood));await p.mouse.move(5,5);await p.waitForFunction(()=>{const t=document.querySelector('#toast');return !t||!t.offsetParent||getComputedStyle(t).opacity==='0'||!/Hood/.test(t.textContent);},null,{timeout:8000}).catch(()=>console.log('toast still up'));await p.evaluate(()=>window.__stage.setPreset?.('front34'));await p.waitForTimeout(1200);await p.evaluate(()=>{const r=window.__stage.rig?window.__stage.rig:null;window.__stage.look([0,0.62,0.25],[2.7,1.25,3.7]);});await p.waitForTimeout(600);await p.evaluate(()=>scrollTo(0,0));await out(`pass3/${tag}-300-front34`);await p.evaluate(()=>window.__stage.setPreset?.('bay'));await p.waitForTimeout(900);}
  if(!(await p.evaluate(()=>!!window.__v?.hood)))await part('hood');await p.waitForFunction(()=>!window.__stage.busy);console.log('HOOD open',await p.evaluate(()=>!!window.__v?.hood));if(!mobile)await p.mouse.move(5,5);await p.waitForTimeout(800);await p.evaluate(m=>window.__stage.look([0,0.62,1.6],m?[1.05,1.75,2.85]:[1.25,1.6,3.05]),mobile);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(1200);await out(`pass3/${tag}-300-bay`);}
 await ctx.close();
}
await browser.close();
if(problems.length){console.log(problems.join('\n'));process.exitCode=1;}else console.log('shots ok ->',dir);
