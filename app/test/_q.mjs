import {chromium} from 'playwright';
const b=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
await p.goto('http://127.0.0.1:34575');await p.evaluate(()=>localStorage.clear());await p.goto('http://127.0.0.1:34575');await p.waitForTimeout(2000);
await p.evaluate(()=>{const v=window.__v;v.act('hood','hand');v.act('cover','hand');v.act('connector','hand');for(let i=0;i<3;i++)v.act('bolt','socket8');v.act('sensor','hand');v.act('sensor','replacement');for(let i=0;i<3;i++)v.act('bolt','socket8');v.act('connector','hand');});
const s=()=>p.evaluate(()=>{const v=window.__v;return JSON.stringify({k:v.key,ct:v.crankTime,run:v.canRun(),ok:v.sensorOK(),f:v.fuel(),c:v.compressionAvailable(),h:v.hybridLocked()})});
const bb=await p.locator('#crank').boundingBox();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();
for(let i=0;i<5;i++){await p.waitForTimeout(400);console.log(await s());}
await p.mouse.up();await p.waitForTimeout(300);console.log(await s());await b.close();
