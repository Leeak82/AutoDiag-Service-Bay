// Phase 0 screenshot pass: garage, work order, bay, scanner, meter, results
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
 const p=await ctx.newPage();p.setDefaultTimeout(process.env.JOB?45000:15000);
 p.on('pageerror',e=>problems.push(`${tag} pageerror ${e.message}`));
 p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))problems.push(`${tag} console ${m.text()}`);});
 const shot=async(name)=>{await p.waitForTimeout(900);await p.screenshot({path:`${dir}/${tag}-${name}.png`,timeout:60000});};
 const click=async(s)=>{const l=p.locator(s).first();await l.evaluate(e=>e.scrollIntoView({block:'nearest'})).catch(async e=>{throw Error(tag+' click '+s+' :: '+String(e.message).replace(/\s+/g,' ').slice(0,400)+' :: '+await p.evaluate(s=>{let a=document.querySelector(s),h=[];if(!a)return 'missing';while(a){const c=getComputedStyle(a);if(a.hidden||c.display=='none'||c.visibility=='hidden')h.push(a.tagName+'#'+a.id+'.'+a.className);a=a.parentElement;}return h.join(' < ')+' view='+document.body.className+' tool='+(document.querySelector('[data-tool].active')?.dataset.tool)+' nav='+(document.querySelector('.instrument-nav')?.textContent||'none')+' v='+JSON.stringify({k:window.__v.key,ver:window.__v.verified,cl:window.__v.cleared});},s));});await (mobile?l.tap({force:true}):l.click({force:true}));};
 const tool=async id=>{await p.locator(`[data-tool="${id}"]`).first().evaluate(e=>e.scrollIntoView({block:'nearest',inline:'center'}));await p.waitForTimeout(120);try{await click(`[data-tool="${id}"]`);}catch(e){if(!/outside of the viewport/.test(e.message))throw e;await p.locator(`[data-tool="${id}"]`).first().evaluate(e=>e.click());}}, view=id=>click(`[data-view="${id}"]`);  // tool(): clipped in the scrolling toolbar falls back to a DOM click
 // When the 3D stage owns the view, tap the projected 3D part/pin, which proves the 3D targets line up.
 const tap3d=async(kind,id)=>{await p.waitForFunction(()=>window.__stage&&!window.__stage.busy);await p.waitForTimeout(220);let pt=await p.evaluate(([k,i])=>window.__stage.screenPoint(k,i),[kind,id]);if(pt&&pt.visible&&await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName!=='CANVAS',[pt.x,pt.y])){await p.evaluate(()=>{document.querySelector('#bay3d').scrollIntoView({block:'end'});});await p.waitForTimeout(300);pt=await p.evaluate(([k,i])=>window.__stage.screenPoint(k,i),[kind,id]);}if(!pt||!pt.visible)throw Error(`3D ${kind} ${id} not on screen`);const hit=await p.evaluate(([x,y])=>window.__stage.pick(x,y),[pt.x,pt.y]);if(hit?.id!==id)problems.push(`${tag} 3D ${kind} ${id} occluded by ${hit?.kind}:${hit?.id}`);if(mobile)await p.touchscreen.tap(pt.x,pt.y);else await p.mouse.click(pt.x,pt.y);};
 // Torque setting: the select must be visible (phones hide the instrument's last child), then pick the value.
 const setTorque=async n=>{const st=await p.evaluate(n=>{const e=document.querySelector('#torqueSet');if(!e)return 'missing tool='+document.querySelector('[data-tool].active')?.dataset.tool+' hidden='+document.querySelector('#instrument')?.hidden;const r=e.getBoundingClientRect();return r.width&&r.height?'ok':'not visible (display none?)';},n);if(st==='ok')await p.selectOption('#torqueSet',n);else throw Error(tag+' torque panel '+st);const got=await p.evaluate(()=>window.__v.torqueSetting);if(String(got)!==n)throw Error(tag+' torque setting '+got+' wanted '+n+' ('+st+')');};
 const is3d=()=>p.evaluate(()=>document.body.classList.contains('stage3d'));
 const part=async id=>{if(await is3d())return tap3d('part',id);await click(`[data-part="${id}"] .outline`);};
 const lead1=async(c,id)=>{await click(`[data-lead="${c}"]`);if(await is3d())return tap3d('pin',id);const sel=`[data-pin="${id}"] .tip`;const top=await p.locator(sel).first().evaluate(e=>{e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return h&&(e.contains(h)||h.closest('[data-pin]'))?'':(h?h.tagName+'.'+h.className:'none');});if(top)throw new Error(`pin ${id} occluded by ${top}`);await click(sel);};
 // Retry once if the tap landed while the camera was still settling (lead still unplaced).
 const lead=async(c,id)=>{const before=await p.locator(`#${c}Where`).innerText().catch(()=>'');await lead1(c,id);await p.waitForTimeout(250);const after=await p.locator(`#${c}Where`).innerText().catch(()=>'');if(/Not connected/.test(after)||(after===before&&before)){problems.length&&console.log('lead retry',c,id,problems.at(-1));await p.waitForTimeout(800);await lead1(c,id);}};
 const waitText=async(s,text)=>{try{await p.waitForFunction(({s,text})=>document.querySelector(s)?.textContent.includes(text),{s,text});}catch(e){throw Error(tag+' '+s+' wanted '+text+' got '+(await p.locator(s).innerText()).slice(0,80)+' red='+(await p.locator('#redWhere').innerText().catch(()=>''))+' black='+(await p.locator('#blackWhere').innerText().catch(()=>''))+' problems='+problems.join(' | ')+' sim='+(await p.evaluate(()=>{const v=window.__v;return JSON.stringify({gaps:v.proofGaps(),ev:Object.keys(v.evidence),rt:Math.round(v.runTime),cr:Math.round(v.clearRun),cl:v.cleared,dtc:v.dtc,key:v.key})}).catch(()=>'')));}};
 const crank=async(ms,want='CRANKING')=>{await p.locator('#crank').evaluate(e=>e.scrollIntoView({block:'nearest'}));const b=await p.locator('#crank').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();const deadline=Date.now()+Math.max(ms,4200);while(Date.now()<deadline){const st=await p.evaluate(()=>({k:window.__v.key,ct:window.__v.crankTime,run:window.__v.canRun()}));if(want==='RUNNING'&&st.k==='RUNNING')break;if(want!=='RUNNING'&&st.ct>=ms*0.7)break;await p.waitForTimeout(200);}await p.mouse.up();await p.waitForTimeout(200);};
 await p.goto(url);await p.evaluate(()=>localStorage.clear());await p.goto(url);
 await p.waitForFunction(()=>window.__stage,{timeout:20000}).catch(()=>{});
 await p.evaluate(async()=>{if(window.__stage?.awaitCad)await window.__stage.awaitCad();});
 if(process.env.JOB){await p.evaluate(j=>window.__startJob(j),process.env.JOB);await p.waitForTimeout(1500);await p.evaluate(async()=>{await window.__stage?.awaitCad?.();});}
 await p.waitForTimeout(800);
 await click('#garageButton');await shot('01-garage');
 await p.keyboard.press('Escape');await p.evaluate(()=>{const g=document.querySelector('#garage');if(g)g.hidden=true;});
 await click('#orderButton');await shot('02-work-order');await click('#closeDrawer');
 await part('hood');await p.waitForFunction(()=>!window.__stage.busy);if(!/^c300-ckp/.test(process.env.JOB||''))await part('cover');await p.waitForFunction(()=>!window.__stage.busy);await p.evaluate(()=>scrollTo(0,0));await shot('03-bay');
 await tool('dvom');await lead('black','bat-');await lead('red','bat+');await waitText('#reading','12.');await p.evaluate(()=>scrollTo(0,0));await shot('03b-meter-battery');
 await tool('scanner');await view('interior');await part('obd');await click('#keyOn');await click('[data-page="codes"]');await waitText('#scannerScreen','P0335');
 await shot('04-scanner');
 // rpm proof: live data while cranking with the failed CKP (0 RPM)
 await click('[data-page="live"]');await crank(900);await click('#keyOff');await click('#keyOn');
 if(/^c300-ckp/.test(process.env.JOB||'')){await click('[data-page="freeze"]');await waitText('#scannerScreen','FREEZE FRAME');await p.waitForFunction(()=>window.__v.evidence.freeze);}
 const c3=/^c300-ckp/.test(process.env.JOB||'');const V=k=>p.evaluate(k=>window.__v[k],k);
 const must=async(cond,msg)=>{if(!await cond())throw Error(tag+' 300 CKP: '+msg+' :: '+await p.evaluate(()=>window.__v.history?.slice?.(-2)?.map?.(h=>h.text||h).join(' | ')));};
 const lift=async()=>{await tool('lift');await click('#useLift');await p.waitForTimeout(600);};
 if(c3){  // factory 3.6 access from underneath (CKP_REFERENCE.md)
  await click('#keyOff');await lift();await must(()=>V('lifted'),'lift did not raise');await view('under');await tool('hand');await shot('u1-lifted-pan');
  for(let i=0;i<4;i++)await part('panRetainer');await must(async()=>await V('panRetainers')===0,'retainers not all out');
  await part('bellyPan');await must(async()=>await V('bellyPan')===false,'pan still on');await shot('u2-pan-off');
  await part('heatShield');await must(async()=>await V('heatShield')===false,'shield not back');await shot('u3-shield-back');
  await click('#keyOn');
 }
 await tool('dvom');await view('under');await lead('black','ground');await lead('red','ref');await waitText('#reading','5.0');
 await shot('05-meter');
 if(c3){  // evidence gate: an early repair is refused, then ground (ohms) + signal (cranking) complete the six proofs
  const gate=async open=>{await p.evaluate(o=>{const g=document.querySelector('#evidenceGate');if(g&&g.classList.contains('open')!==o)g.click();},open);};
  const done=()=>p.evaluate(()=>window.__v.evidenceGate().filter(x=>x.done).map(x=>x.id).join(','));
  await click('#keyOff');await tool('socket10');await part('bolt');await must(async()=>/Repair locked/.test(await p.locator('#toast').innerText())&&await V('bolt')===3,'early repair was not blocked');
  await p.evaluate(()=>document.querySelector('#evidenceGate')?.scrollIntoView({block:'nearest'}));await gate(true);await shot('g1-repair-blocked');await gate(false);
  await p.locator('#toolTray').evaluate(e=>{const t=e.querySelector('[data-tool="torque"]');if(t)e.scrollLeft=t.offsetLeft-e.clientWidth/2;});await p.waitForTimeout(300);await p.locator('#toolTray').screenshot({path:`${dir}/${tag}-g0-toolbar.png`});
  await tool('dvom');await p.selectOption('#mode','ohm');await lead('black','ground');await lead('red','gnd');await waitText('#reading','0.3');await p.selectOption('#mode','dc');
  await tool('scope');await lead('black','ground');await lead('red','sig');await click('#keyOn');await crank(900);await click('#keyOff');
  await must(async()=>(await done()).split(',').length===6&&!(await p.evaluate(()=>window.__v.gateBlock())),'gate still locked: have '+await done());
  await p.evaluate(()=>document.querySelector('#evidenceGate')?.scrollIntoView({block:'nearest'}));await gate(true);await shot('g2-evidence-checklist');await gate(false);
  await click('#keyOn');await tool('dvom');await lead('black','ground');
 }
 // finish the job so the results screen is real (QUICK=1 skips)
 if(!process.env.QUICK){
 await lead('red','gnd');await waitText('#reading','0.0');
 // signal proof: scope on C101/2 during crank (flat with the failed sensor)
 await tool('scope');await lead('black','ground');await lead('red','sig');await crank(900);
 await click('#keyOff');
 if(c3){await tool('wrench10');await view('bay');await part('jumpNeg');await must(async()=>await V('batteryConnected')===false,'jump post negative still on');await view('under');await tool('hand');await part('harnessClip');await must(async()=>await V('harnessClip')===false,'harness retainer still latched');}
 await tool('hand');await part('connector');
 // continuity proof: C101/2 to C200/21 with both connectors open
 await view('wiring');await part('pcmConnector');await tool('dvom');await p.selectOption('#mode','ohm');await lead('red','sig');await lead('black','pcm');await waitText('#reading','0.');
 await tool('hand');await part('pcmConnector');await view('under');
 const sock=c3?'socket10':'socket8';
 await tool(sock);await part('bolt');await part('bolt');await part('bolt');
 await tool('hand');await part('sensor');
 if(c3){await tool('sandpaper');await part('sensor');await tool('oil');await part('sensor');await must(async()=>await V('boreClean')&&await V('oringOiled'),'bore/O-ring prep missing');}
 await tool('replacement');await part('sensor');
 if(c3){await shot('u4-sensor-started');await tool(sock);await part('bolt');await must(async()=>await V('badSeat')>=1&&await V('bolt')===0,'bad seat was not flagged');await tool('hand');await part('sensor');await must(async()=>await V('ckpSeat')==='flush','sensor not flush');}
 await tool(sock);await part('bolt');await part('bolt');await part('bolt');
 // 300 final torque: an over-spec setting must not complete the step; 12 Nm (9 ft-lb) does
 if(c3){await tool('torque');await setTorque('18');await part('bolt');await must(async()=>!(await V('ckpTorqued'))&&await V('badTorque')>=1,'over-torque gave no feedback or completed the step');await setTorque('12');await part('bolt');await must(()=>V('ckpTorqued'),'12 Nm torque not recorded');await shot('u6-torque');}
 await tool('hand');await part('connector');
 if(c3){await must(async()=>await V('bolt')===3,'bolt not snug');await part('harnessClip');await part('heatShield');await part('bellyPan');for(let i=0;i<4;i++)await part('panRetainer');
  await must(()=>p.evaluate(()=>{const v=window.__v;return v.heatShield&&v.harnessClip&&v.bellyPan&&v.panRetainers===4;}),'reassembly incomplete');await shot('u5-reassembled');
  await lift();await must(async()=>!(await V('lifted')),'lift still up');await tool('wrench10');await view('bay');await part('jumpNeg');await must(()=>V('batteryConnected'),'battery not reconnected');}
 // 300: scan tool Cam/Crank Variation Relearn, key ON engine OFF, before start + clear + rescan
 if(c3){await tool('scanner');await click('#keyOn');await click('[data-page="functions"]');await click('#relearn');await waitText('#scannerScreen','Relearn complete');await must(()=>V('relearned'),'relearn not recorded');await shot('08-relearn');}
 await tool('scanner');await click('[data-page="live"]');await crank(1900,'RUNNING');await p.waitForFunction(()=>window.__v.key==='RUNNING'||document.querySelector('#engineState')?.textContent.includes('RUNNING'),null,{timeout:90000});  // sim state, not only the label (the label can lag under software GL)
 
 await click('[data-page="live"]');await p.waitForTimeout(400);await click('#clearCodes');
 // Rescan codes until the 5 s post-clear run completes (sim time can lag wall time under software GL).
 for(let i=0;i<12&&!(await p.evaluate(()=>window.__v.verified));i++){await p.waitForTimeout(1500);await click('[data-page="codes"]');}
 console.log('VERIFY',await p.evaluate(()=>{const v=window.__v;return JSON.stringify({ok:v.verified,gaps:v.proofGaps(),rt:Math.round(v.runTime),cr:Math.round(v.clearRun),cl:v.cleared,dtc:v.dtc,key:v.key,rr:!!v.evidence.rpmRestored})}));
 await waitText('#scannerScreen','Repair verified');
 await click('#orderButton');await click('#finish');await waitText('#drawerContent','JOB COMPLETE');
 await shot('06-results');if(process.env.JOB){const st=await p.evaluate(()=>({id:window.__v.scenarioId,veh:window.__v.spec?.id,ok:window.__v.verified,done:window.__v.complete}));if(st.id!==process.env.JOB||!st.ok||!st.done)throw Error(tag+' job not verified on '+process.env.JOB+': '+JSON.stringify(st));console.log(tag,'JOB OK',JSON.stringify(st));}
 {const bad=[...new Set(problems.filter(x=>x.startsWith(tag)&&/occluded|console|pageerror/.test(x)))];if(bad.length)throw Error('problems:\n'+bad.join('\n'));}
 await p.evaluate(()=>document.querySelectorAll('dialog[open],.drawer.open').forEach(d=>d.close?.())).catch(()=>{});await view('fuses').catch(()=>{});await shot('07-fuse-box');
 }
 await ctx.close();
}
await browser.close();
if(problems.length){console.log(problems.join('\n'));process.exitCode=1;}else console.log('shots ok ->',dir);
