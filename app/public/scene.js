import {drawBay, bayPins} from './bays.js';
const defs=`<defs>
<linearGradient id="steel" x2=".8" y2="1"><stop stop-color="#788c93"/><stop offset=".45" stop-color="#485c66"/><stop offset="1" stop-color="#263940"/></linearGradient>
<linearGradient id="blue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#528390"/><stop offset=".5" stop-color="#2e5a69"/><stop offset="1" stop-color="#193d4b"/></linearGradient>
<linearGradient id="black" x2="0" y2="1"><stop stop-color="#34464d"/><stop offset="1" stop-color="#0d191e"/></linearGradient>
<linearGradient id="aluminum" x2="1" y2="1"><stop stop-color="#b7c3c4"/><stop offset=".3" stop-color="#6e868e"/><stop offset=".6" stop-color="#889c9f"/><stop offset="1" stop-color="#3a525b"/></linearGradient>
<radialGradient id="tire"><stop stop-color="#26343a"/><stop offset=".7" stop-color="#0a1418"/><stop offset="1" stop-color="#263139"/></radialGradient>
<pattern id="floor" width="85" height="85" patternUnits="userSpaceOnUse" patternTransform="skewX(-25)"><path d="M85 0H0V85" fill="none" stroke="#7b939a" stroke-opacity=".08"/></pattern>
<pattern id="mesh" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0H7V7" fill="none" stroke="#6b8389" stroke-opacity=".4"/></pattern>
<filter id="shadow" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="14" stdDeviation="15" flood-opacity=".45"/></filter>
<linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d5dee1"/><stop offset=".45" stop-color="#8b9ca2"/><stop offset="1" stop-color="#3c4e55"/></linearGradient>
<linearGradient id="green" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7ea36a"/><stop offset=".5" stop-color="#3e6240"/><stop offset="1" stop-color="#1a3324"/></linearGradient>
<linearGradient id="teal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#79c0b6"/><stop offset=".5" stop-color="#2f7574"/><stop offset="1" stop-color="#14383c"/></linearGradient>
<linearGradient id="orange" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e2a45a"/><stop offset=".5" stop-color="#a85b30"/><stop offset="1" stop-color="#3a2418"/></linearGradient></defs>`;
const paintOf=v=>v.spec?.theme==='silver'?'url(#silver)':v.spec?.theme==='green'?'url(#green)':v.spec?.theme==='teal'?'url(#teal)':v.spec?.theme==='orange'?'url(#orange)':'url(#blue)';
const lab=(v,key,fallback)=>v.spec?.labels?.[key]||fallback;
const bolt=(x,y,r=8)=>`<g transform="translate(${x} ${y})"><path d="M${-r} 0L${-r/2} ${-r*.86}H${r/2}L${r} 0 ${r/2} ${r*.86}H${-r/2}Z" fill="url(#aluminum)" stroke="#14272e" stroke-width="2"/><circle r="${r/3}" fill="#293d45"/></g>`;
const label=(x,y,s)=>`<text x="${x}" y="${y}" class="part-label">${s}</text>`;
const hit=(id,label,body)=>`<g class="hit" data-part="${id}" tabindex="0" role="button" aria-label="${label}">${body}</g>`;
export const coords={bay:{'bat+':[269,263],'bat-':[214,267],ground:[356,430],cmp:[584,240],injector:[571,321],coil:[432,320]},under:{ref:[430,343],sig:[490,343],gnd:[550,343],ground:[300,450]},fuses:{fuseIn:[390,313],fuseOut:[390,403],'bat-':[231,468]},wiring:{ref:[320,270],sig:[320,345],gnd:[320,420],pcm:[745,345],ground:[740,470]}};
function pin(id,x,y){return `<g class="pin-hit" data-pin="${id}" tabindex="0" role="button" aria-label="${id}"><circle class="halo" cx="${x}" cy="${y}" r="20"/><circle fill="transparent" cx="${x}" cy="${y}" r="27"/><circle class="tip" cx="${x}" cy="${y}" r="5"/></g>`;}
function bodyPath(id){
  if(id==='civic')return 'M168 246Q148 292 174 468L228 552 308 492 692 492 792 552 832 468Q858 292 802 246Z';
  if(id==='duramax')return 'M176 176H830L858 468L792 582H214L148 468Z';
  if(id==='prius')return 'M214 230Q156 304 188 468L248 540 328 498 682 498 762 540 822 468Q856 286 786 214Q500 168 214 230Z';
  return 'M204 211Q160 250 157 447L175 540 247 558 279 446 730 446 758 558 825 537 839 448Q833 250 791 211Z';
}
function glassPath(id){
  if(id==='civic')return 'M250 246L286 188 714 188 752 246';
  if(id==='duramax')return 'M230 196H770L748 248H252Z';
  if(id==='prius')return 'M280 214L320 150 680 150 720 214';
  return 'M260 216L280 156 711 156 742 216';
}
function hoodArt(v,paint){
  const id=v.spec?.id||'f150';
  if(id==='f150'||!['civic','duramax','prius'].includes(id)){
    return v.hood?hit('hood','Lower hood',`<path class="outline" d="M261 215L249 125Q494 62 750 125L739 215Z" fill="${paint}" stroke="#73939b" stroke-width="2"/><path d="M279 190L279 140Q501 98 720 140L720 190Z" fill="#183540" stroke="#375968" stroke-width="4"/><path d="M320 149L375 183H620L680 149" stroke="#4f7480" stroke-width="8" fill="none"/>${label(437,152,lab(v,'hoodOpen','HOOD RAISED'))}`):hit('hood','Open hood latch',`<path class="outline" d="M253 218Q501 184 753 218L808 480Q502 557 191 480Z" fill="${paint}" stroke="#70959f" stroke-width="3"/><path d="M315 245L282 465M686 245L717 465" stroke="#628996" stroke-width="3"/><path d="M344 237Q500 215 657 237" fill="none" stroke="#71949c" stroke-width="2"/>${label(425,396,lab(v,'hood','PULL HOOD LATCH'))}<path d="M476 462H526V476H476Z" fill="#132d36" stroke="#abd58a" stroke-width="2"/>`);
  }
  if(v.hood){
    const scoop=id==='duramax'?'<path d="M455 78H575V128H455Z" fill="#1c2a22" stroke="#d5e2c8" stroke-width="3"/>':'';
    const leaf=id==='prius'?'<circle cx="500" cy="150" r="16" fill="none" stroke="#b7f0cf" stroke-width="4"/><path d="M500 138 V166 M490 150 H510" stroke="#b7f0cf" stroke-width="3"/>':'';
    return hit('hood','Lower hood',`<path class="outline" d="M230 220 L210 90 Q500 40 790 90 L770 220Z" fill="${paint}" stroke="#73939b" stroke-width="2"/>${scoop}${leaf}${label(430,150,lab(v,'hoodOpen','HOOD RAISED'))}`);
  }
  if(id==='civic')return hit('hood','Open hood latch',`<path class="outline" d="M190 268 Q500 214 810 268 L790 470 Q500 520 210 470Z" fill="${paint}" stroke="#70959f" stroke-width="3"/><ellipse cx="250" cy="360" rx="42" ry="24" fill="#e7f2f6" stroke="#24343c"/><ellipse cx="750" cy="360" rx="42" ry="24" fill="#e7f2f6" stroke="#24343c"/>${label(430,400,lab(v,'hood','PULL HOOD LATCH'))}`);
  if(id==='duramax')return hit('hood','Open hood latch',`<path class="outline" d="M170 210 H830 L850 480 H150Z" fill="${paint}" stroke="#70959f" stroke-width="3"/><path d="M470 230 H560 V280 H470Z" fill="#24382c" stroke="#d7e6c8"/><rect x="220" y="330" width="54" height="28" fill="#e1b15a"/>${label(400,400,lab(v,'hood','PULL HOOD LATCH'))}`);
  return hit('hood','Open hood latch',`<path class="outline" d="M230 240 Q500 170 770 240 L800 460 Q500 510 200 460Z" fill="${paint}" stroke="#70959f" stroke-width="3"/><path d="M470 300 H530 L500 250Z" fill="none" stroke="#d9fff0" stroke-width="6"/><rect x="168" y="390" width="52" height="30" rx="8" fill="#102e32" stroke="#9fe"/>${label(430,390,lab(v,'hood','PULL HOOD LATCH'))}`);
}
function propArt(v){
  const id=v.spec?.id||'f150';
  if(id==='civic')return `<g class="deco" data-silhouette="sedan"><ellipse cx="210" cy="500" rx="48" ry="28" fill="#f4fbff" stroke="#1c2c34" stroke-width="4"/><ellipse cx="790" cy="500" rx="48" ry="28" fill="#f4fbff" stroke="#1c2c34" stroke-width="4"/><text x="390" y="545" fill="#e7eef0" font-size="28" font-family="monospace">CIVIC</text><path d="M688 292 C730 270 770 300 748 338" fill="none" stroke="#d5e2e6" stroke-width="7"/></g>`;
  if(id==='duramax')return `<g class="deco" data-silhouette="diesel"><rect x="860" y="40" width="36" height="250" rx="10" fill="#1a140c" stroke="#e1b15a" stroke-width="4"/><ellipse cx="878" cy="36" rx="22" ry="10" fill="#2a2116" stroke="#e1b15a"/><circle cx="250" cy="200" r="14" fill="#e1b15a"/><circle cx="500" cy="188" r="14" fill="#e1b15a"/><circle cx="740" cy="200" r="14" fill="#e1b15a"/><text x="360" y="545" fill="#e7eef0" font-size="28" font-family="monospace">6.6 DIESEL</text></g>`;
  if(id==='prius')return `<g class="deco" data-silhouette="hybrid"><circle cx="500" cy="520" r="34" fill="#123832" stroke="#b7f0cf" stroke-width="5"/><path d="M500 498 V542 M484 520 H516" stroke="#d9fff0" stroke-width="4"/><rect x="150" y="470" width="70" height="36" rx="10" fill="#0e2c30" stroke="#9fe" stroke-width="3"/><text x="620" y="500" fill="#e7eef0" font-size="28" font-family="monospace">HYBRID</text></g>`;
  return `<g class="deco" data-silhouette="truck"><path d="M70 300 H170 V520 H70Z M830 300 H940 V520 H830Z" fill="#1b2a32" stroke="#d5dde0" stroke-width="4"/><path d="M70 360 H170 M70 420 H170 M830 360 H940 M830 420 H940" stroke="#8aa0a6" stroke-width="6"/><text x="430" y="545" fill="#e7eef0" font-size="28" font-family="monospace">F-150</text></g>`;
}
function bay(v){const paint=paintOf(v);const id=v.spec?.id||'f150';return `
<ellipse cx="496" cy="430" rx="335" ry="172" fill="#081319" opacity=".6"/>
<g filter="url(#shadow)"><path d="${bodyPath(id)}" fill="${paint}" stroke="#62828a" stroke-width="2"/>
<path d="M237 225L759 225 800 461 729 501H270L197 461Z" fill="#101e25" stroke="#385460" stroke-width="12"/>
<path d="${glassPath(id)}" fill="url(#black)" stroke="#5a7680" stroke-width="4"/>
<path d="M298 177H698" stroke="#728b95" stroke-width="3"/><path d="M290 193H713" stroke="#728b95" stroke-width="2"/>
<path d="M265 237Q229 318 269 387L306 382Q278 286 316 240" fill="url(#steel)"/>
<path d="M720 238Q763 303 741 386L698 380Q733 296 690 240" fill="url(#steel)"/>
<g class="${v.rotating()?'moving-engine':''}"><path d="M385 260L516 217 623 268 617 407 510 455 378 409Z" fill="url(#steel)" stroke="#7e9297" stroke-width="2"/>
<path d="M395 268L470 243 477 387 393 411Z" fill="#253d46" stroke="#536d76" stroke-width="3"/>
<path d="M534 244L609 276 604 409 524 383Z" fill="#253d46" stroke="#536d76" stroke-width="3"/>
${[0,1,2].map(i=>`<path d="M403 ${280+i*37}L462 ${264+i*37}" stroke="#73898e" stroke-width="6"/><path d="M540 ${268+i*37}L593 ${290+i*37}" stroke="#73898e" stroke-width="6"/>${bolt(397,287+i*43)}${bolt(602,295+i*43)}`).join('')}
<path d="M485 249C487 283 463 287 465 320L486 372Q500 392 520 372L540 320C539 285 515 281 516 249" fill="url(#aluminum)" stroke="#172f3a" stroke-width="4"/>
${[0,1,2,3,4].map(i=>`<path d="M477 ${290+i*16}Q502 ${309+i*16} 530 ${290+i*16}" fill="none" stroke="#243c47" stroke-width="5"/>`).join('')}
<circle cx="502" cy="400" r="26" fill="url(#black)" stroke="#869a9f" stroke-width="4"/>
${v.rotating()?'<g class="spark-flash"><circle cx="438" cy="304" r="8" fill="#f8e7a8"/><circle cx="438" cy="304" r="16" fill="#f8e7a8" opacity=".35"/></g>':''}
<g transform="${v.coilOut?'translate(-60 -20)':''}">${hit('coilBody','Cylinder 1 ignition coil',`<path class="outline" d="M412 290L447 280 458 312 424 326Z" fill="#243239" stroke="#819294" stroke-width="2"/>${label(364,278,v.coilOut?'COIL LIFTED':lab(v,'coil','COIL 1'))}`)}</g>
${v.coilOut?hit('plug','Cylinder 1 spark plug',`<circle class="outline" cx="438" cy="311" r="15" fill="${v.plugOut?'#070e12':'#afb9ab'}" stroke="#789099"/>${label(378,345,'PLUG / BORE')}`):''}
</g>
${hit('battery','Battery negative clamp',`<path class="outline" d="M194 250L275 240 291 310 202 324Z" fill="url(#black)" stroke="#6e858d" stroke-width="2"/><path d="M207 277L274 266 280 299 213 309Z" fill="#4f6655"/><text x="222" y="293" fill="#c2d4b7" font-size="11" transform="rotate(-10 222 293)">12V AGM</text><path d="M215 267Q183 274 ${v.batteryConnected?'197 357':'162 289'}" fill="none" stroke="#0b1116" stroke-width="9"/>${label(184,233,'BATTERY')}`)}
<path d="M270 266Q326 251 319 371Q300 430 357 430" fill="none" stroke="#513d34" stroke-width="9"/>
<path d="M594 355Q660 350 660 285L699 286" fill="none" stroke="#101b20" stroke-width="37"/>
${[0,1,2,3,4,5].map(i=>`<path d="M640 ${289+i*8}L676 ${289+i*8}" stroke="#415159" stroke-width="3"/>`).join('')}
<path d="M682 240L749 256 764 327 687 319Z" fill="url(#black)" stroke="#62767f" stroke-width="2"/><path d="M696 260L737 269 745 300 700 297Z" fill="url(#mesh)"/>
${label(679,231,'AIR BOX')}
${hit('goFuses','Focus fuse box',`<path class="outline" d="M211 352L288 337 298 394 219 412Z" fill="#283943" stroke="#64777d" stroke-width="2"/><path d="M228 359L271 351 278 380 234 390Z" fill="none" stroke="#506b70"/>${label(188,435,'FUSE BOX')}`)}
<path d="M716 375L758 377 771 435 719 439Z" fill="#819b9477" stroke="#a6bcb5" stroke-width="2"/><ellipse cx="739" cy="374" rx="14" ry="6" fill="#bfbd73"/>
<path d="M308 448Q340 414 389 437L431 464 663 451" fill="none" stroke="#151f25" stroke-width="19"/><path d="M310 444Q340 410 389 433L431 460 663 447" fill="none" stroke="#49616b" stroke-width="3"/>
${hit('cover','Lower engine access cover',`<path class="outline" d="M423 462L584 455 604 491 413 498Z" fill="${v.cover?'url(#steel)':'#071217'}" stroke="#708990" stroke-width="2"/>${label(427,483,v.cover?lab(v,'access','ACCESS COVER'):lab(v,'accessOpen','ACCESS OPEN'))}`)}
<path d="M203 479L262 507 740 507 800 479 789 519 734 549H264L210 522Z" fill="url(#aluminum)" stroke="#8fa2a7" stroke-width="2"/>
<path d="M287 516H714V548H287Z" fill="#172a32" stroke="#597784" stroke-width="2"/><path d="M295 526H707M295 537H707" stroke="#9caaac" stroke-width="4"/>
<path d="M197 475L252 496 256 523 207 503Z M801 475L746 496 742 523 791 503Z" fill="#e1dcaf" opacity=".65"/>
${v.repair?.procedure==='service-part'&&v.hood?hit('servicePart',v.repair.part||'Service part',`<rect class="outline" x="600" y="392" width="108" height="42" rx="6" fill="#31443c" stroke="#d5e2c4" stroke-width="2"/>${label(612,418,'SERVICE PART')}`):''}
${hoodArt(v,paint)}
${propArt(v)}
</g>`;}
function under(v){const id=v.spec?.id||'f150';const title={f150:'F-150 BELLHOUSING',civic:'CIVIC TRANSAXLE END',duramax:'DURAMAX BELLHOUSING',prius:'PRIUS TRANSAXLE'}[id]||'LOWER ENGINE';const block={f150:'M223 215L366 155 672 170 786 293 715 526 309 538 201 393Z',civic:'M180 230 H820 L790 540 H210 Z',duramax:'M150 190 H860 L830 540 H180 Z',prius:'M210 210 Q500 150 800 210 L820 530 Q500 580 190 530 Z'}[id];const accent={f150:'#528390',civic:'#d5dee1',duramax:'#7ea36a',prius:'#79c0b6'}[id]||'#528390';return `<ellipse cx="497" cy="452" rx="306" ry="134" fill="#07131a" opacity=".6"/><g data-under="${id}" filter="url(#shadow)">
<text x="180" y="148" class="part-label">${title}</text>
<path d="${block}" fill="${id==='civic'?'url(#aluminum)':id==='duramax'?'#243028':id==='prius'?'#14383c':'url(#steel)'}" stroke="${accent}" stroke-width="4"/>
${id==='civic'?`<g data-assembly="transaxle"><rect x="720" y="250" width="120" height="200" rx="16" fill="#d5dee1" stroke="#1c2c34" stroke-width="3"/><ellipse cx="780" cy="340" rx="36" ry="50" fill="#2a3840" stroke="#9ab"/><path d="M740 470 H820" stroke="#c46a32" stroke-width="8"/>${label(730,240,'TRANSAXLE')}</g>`:''}
${id==='duramax'?`<g data-assembly="valley"><rect x="120" y="200" width="80" height="220" rx="6" fill="#1a140c" stroke="#e1b15a" stroke-width="3"/><path d="M160 200 V160 H240" stroke="#e1b15a" stroke-width="6"/><rect x="800" y="280" width="70" height="140" fill="#243028" stroke="#7ea36a"/>${label(118,190,'OIL COOLER')}</g>`:''}
${id==='prius'?`<g data-assembly="mg"><circle cx="780" cy="360" r="58" fill="#102e32" stroke="#9fe" stroke-width="6"/><circle cx="780" cy="360" r="22" fill="#071612" stroke="#d9fff0"/><path d="M780 300 V250 H700" stroke="#e07040" stroke-width="8"/>${label(740,250,'MOTOR')}</g>`:''}
${id==='f150'?`<g data-assembly="radiator"><path d="M160 240 H300 V500 H160 Z" fill="#1a2830" stroke="#8ea0a4" stroke-width="3"/><path d="M180 270 H280 M180 300 H280 M180 330 H280 M180 360 H280 M180 390 H280" stroke="#3e5862" stroke-width="6"/>${label(168,230,'RADIATOR')}</g>`:''}
<path d="M283 212L367 187 651 198 733 284 683 482 346 494 247 381Z" fill="url(#black)" stroke="#344e5a" stroke-width="4"/>
<path d="M273 250L328 232 346 463 287 439Z" fill="url(#aluminum)"/><path d="M627 235L681 255 663 456 614 469Z" fill="url(#aluminum)"/>
${[0,1,2,3,4,5].map(i=>`<path d="M350 ${220+i*43}L609 ${233+i*42}" stroke="#47616b" stroke-width="10"/>${bolt(292,260+i*30)}${bolt(657,274+i*29)}`).join('')}
<path d="M195 475Q440 555 784 473L794 508Q450 590 185 513Z" fill="url(#steel)" stroke="#6f8792" stroke-width="3"/>
<path d="M346 184L335 134 640 134 669 199" fill="none" stroke="#12222b" stroke-width="30"/>
<path d="M490 280Q490 224 583 238L744 211" fill="none" stroke="#14202a" stroke-width="23"/>
<path d="M488 279Q488 222 583 236L744 209" fill="none" stroke="#697269" stroke-width="3" stroke-dasharray="3 5"/>
${v.cover?'':hit('sensor','Crankshaft position sensor body',v.components.ckp.installed?`<path class="outline" d="M474 371L528 371 541 407 519 454 482 454 463 413Z" fill="url(#black)" stroke="#869798" stroke-width="3"/><path d="M487 443V468H514V443" fill="#777e6c" stroke="#a5ac94"/><path d="M513 401H567V426H525" fill="url(#steel)"/>${label(394,506,lab(v,'sensor','CRANKSHAFT POSITION SENSOR'))}`:`<ellipse class="outline" cx="500" cy="431" rx="30" ry="24" fill="#060c10" stroke="#86908a" stroke-width="4"/>${label(399,506,lab(v,'sensorEmpty','SENSOR BORE · EMPTY'))}`)}
${v.cover?'':hit('bolt','CKP retaining bolt',`<circle class="outline" cx="554" cy="414" r="23" fill="#445964" stroke="#536e76"/>${v.bolt>0?bolt(554,414,13):'<circle cx="554" cy="414" r="8" fill="#0a1922"/>'}<text x="583" y="420" class="part-label">${v.bolt===0?'BOLT OUT':v.bolt===3?'8 mm':`${v.bolt}/3`}</text>`)}
${v.cover?'':hit('connector','C101 connector latch',`<path class="outline" d="M397 283H582L589 ${v.connectors.ckp.connected?'369':'333'}H390Z" fill="url(#black)" stroke="#82958e" stroke-width="3"/><path d="M453 285V271H522V285" fill="#bf996d" stroke="#e0bd83" stroke-width="2"/><path d="M401 308H578" stroke="#687e78" stroke-width="3"/>${label(398,258,`${lab(v,'connector','C101')} · ${v.connectors.ckp.connected?'CONNECTED / BACKPROBE':'UNPLUGGED / HARNESS'}`)}`)}
${v.cover?'':['1 REF','2 SIG','3 GND'].map((s,i)=>`<text x="${410+i*60}" y="389" class="small-label">${s}</text>`).join('')}
${v.cover?'':`${bolt(300,450,13)}${label(227,492,'G101 GROUND')}`}
${v.cover?hit('cover','Remove lower access cover',`<path class="outline" d="M245 205L671 215 731 466 299 500 232 385Z" fill="url(#steel)" stroke="#8b9d9e" stroke-width="3"/>${[0,1,2,3,4].map(i=>`<path d="M308 ${265+i*34}L644 ${278+i*32}" stroke="#263e47" stroke-width="11"/>`).join('')}${label(353,439,'LIFT OFF ACCESS COVER')}`):''}
${!v.hood?`<rect x="205" y="170" width="580" height="360" rx="25" fill="#15262beb"/>${label(306,353,'OPEN HOOD FROM THE ENGINE BAY FIRST')}`:''}</g>`;}
function cabinCluster(v,id){
  if(id==='civic')return `<g data-dash="civic"><rect x="220" y="250" width="520" height="150" rx="18" fill="#101820" stroke="#d5dee1" stroke-width="3"/><rect x="250" y="270" width="200" height="110" rx="8" fill="#0b1b22" stroke="#9ab"/><text x="270" y="330" fill="#d5dee1" font-family="monospace" font-size="18">CIVIC</text><rect x="480" y="270" width="220" height="110" rx="10" fill="#0b1b22" stroke="#d5dee1"/>${label(500,330,'CENTER STACK')}<circle cx="700" cy="320" r="28" fill="#172e38" stroke="#d5dee1"/></g>`;
  if(id==='duramax')return `<g data-dash="duramax"><rect x="180" y="220" width="640" height="180" rx="8" fill="#142018" stroke="#7ea36a" stroke-width="4"/>${[0,1,2,3].map(i=>`<circle cx="${280+i*140}" cy="310" r="48" fill="#0b1b22" stroke="#e1b15a" stroke-width="4"/><path d="M${280+i*140} 310 l${v.rotating()?20:-16} -22" stroke="#e1b15a" stroke-width="3"/>`).join('')}${label(250,430,'DIESEL CLUSTER')}</g>`;
  if(id==='prius')return `<g data-dash="prius"><path d="M200 240 H800 L760 420 H240 Z" fill="#071612" stroke="#79c0b6" stroke-width="4"/><rect x="360" y="260" width="280" height="120" rx="16" fill="#0c2420" stroke="#9fe" stroke-width="3"/><text x="430" y="330" fill="#c3ee89" font-family="monospace" font-size="28">${v.key==='RUNNING'?'READY':'— —'}</text>${label(430,400,'CENTER DISPLAY')}</g>`;
  return `<g data-dash="f150"><path d="M214 263Q337 226 456 264L483 347 204 347Z" fill="#07161d" stroke="#516b76" stroke-width="5"/>${[282,390].map(x=>`<circle cx="${x}" cy="296" r="31" fill="#172e38" stroke="#6e8490" stroke-width="2"/><path d="M${x-23} 300A24 24 0 1 1 ${x+23} 300" fill="none" stroke="#d2dcd4" stroke-width="2"/><path d="M${x} 296l${v.rotating()?18:-17} -15" stroke="#e9ac71" stroke-width="3"/>`).join('')}<circle cx="337" cy="360" r="105" fill="none" stroke="#081319" stroke-width="32"/><circle cx="337" cy="360" r="106" fill="none" stroke="#53616a" stroke-width="2"/><path d="M246 339L315 344 318 367 257 386M426 339L359 344 353 367 418 386M323 456L324 373H349L354 456" fill="#384d59" stroke="#6b7b7f" stroke-width="3"/><ellipse cx="337" cy="357" rx="42" ry="31" fill="url(#black)" stroke="#718387" stroke-width="3"/><rect x="500" y="280" width="36" height="110" rx="8" fill="#243038" stroke="#9ab"/>${label(480,420,'COLUMN')}</g>`;
}
function interior(v){const id=v.spec?.id||'f150';const dash={f150:'M120 210 H880 L840 430 H160 Z',civic:'M160 250 Q500 180 840 250 L800 420 H200 Z',duramax:'M100 180 H900 L860 450 H140 Z',prius:'M180 230 Q500 160 820 230 L790 430 H210 Z'}[id];return `<g data-cabin="${id}" filter="url(#shadow)"><path d="${dash}" fill="${id==='duramax'?'#1a241c':id==='prius'?'#10241f':id==='civic'?'#1c2830':'url(#black)'}" stroke="${id==='civic'?'#d5dee1':id==='duramax'?'#7ea36a':id==='prius'?'#79c0b6':'#5d747e'}" stroke-width="4"/><rect x="180" y="168" width="240" height="22" rx="6" fill="${paintOf(v)}"/><text x="192" y="184" class="part-label">${v.spec?.badge||''}</text><path d="M171 193Q500 100 829 193L813 248H190Z" fill="#0c2028" stroke="#3b626d" stroke-width="4"/>
${cabinCluster(v,id)}
<path d="M180 430 L820 430 L800 560 H200 Z" fill="${id==='prius'?'#0c2420':id==='duramax'?'#142018':'#182931'}" stroke="#3c535d" stroke-width="3"/>
${hit('obd','OBD-II diagnostic port',`<path class="outline" d="M283 472H410L399 520H294Z" fill="${v.obd?'#536965':'#080f15'}" stroke="${v.obd?'#bddf99':'#a8b6a3'}" stroke-width="4"/>${Array.from({length:16},(_,i)=>`<rect x="${299+(i%8)*12}" y="${483+Math.floor(i/8)*16}" width="5" height="7" fill="#bdc090"/>`).join('')}${v.obd?'<path d="M346 517Q323 558 449 603" fill="none" stroke="#0a141a" stroke-width="16"/><path d="M346 517Q323 558 449 603" fill="none" stroke="#425961" stroke-width="3"/>':''}${label(286,552,v.obd?lab(v,'obdOn','OBD-II · CONNECTED'):lab(v,'obd','OBD-II · 16 PIN'))}`)}
</g>`;}
function fuseGrid(id){
  if(id==='civic')return Array.from({length:10},(_,i)=>`<rect x="${250}" y="${200+i*28}" width="54" height="18" rx="3" fill="${['#a37949','#55799c','#748651'][i%3]}" stroke="#d5dee1"/>`).join('');
  if(id==='duramax')return Array.from({length:8},(_,i)=>`<rect x="${200+(i%2)*70}" y="${200+Math.floor(i/2)*70}" width="48" height="48" rx="4" fill="#1a140c" stroke="#e1b15a" stroke-width="3"/>`).join('');
  if(id==='prius')return Array.from({length:8},(_,i)=>`<rect x="${520+(i%4)*40}" y="${210+Math.floor(i/4)*50}" width="28" height="36" rx="8" fill="#10241f" stroke="#79c0b6"/>`).join('');
  return Array.from({length:12},(_,i)=>{const x=320+i%4*57,y=235+Math.floor(i/4)*66;return `<rect x="${x}" y="${y}" width="30" height="40" rx="4" fill="${['#a37949','#785d72','#55799c','#748651'][i%4]}" stroke="#9aab9b"/><text x="${x+7}" y="${y+25}" font-size="10" fill="#ddd9b6">${[10,15,20][i%3]}</text>`;}).join('');
}
function fuses(v){const id=v.spec?.id||'f150';const box={f150:'M261 167H731L764 491 246 509Z',civic:'M220 150 H780 L760 520 H200 Z',duramax:'M140 150 H860 L840 530 H160 Z',prius:'M200 170 Q500 120 800 170 L780 520 H220 Z'}[id];const title={f150:'F-150 POWER CENTER',civic:'CIVIC UNDER-DASH BOX',duramax:'DURAMAX UNDER-HOOD BOX',prius:'PRIUS CABIN FUSE PANEL'}[id];return `<g data-fusebox="${id}" filter="url(#shadow)"><text x="180" y="130" class="part-label">${title}</text><path d="${box}" fill="${id==='duramax'?'#1c2a22':id==='prius'?'#10241f':id==='civic'?'#1a242c':'url(#black)'}" stroke="${id==='civic'?'#d5dee1':id==='duramax'?'#7ea36a':id==='prius'?'#79c0b6':'#7b8d91'}" stroke-width="4"/>
${fuseGrid(id)}
${hit('fuse','F27 engine management fuse',`<rect class="outline" x="364" y="336" width="53" height="46" rx="5" fill="${v.components.fuse.installed?'#be9560':'#050e13'}" stroke="#c7c2a1" stroke-width="2"/><text x="374" y="365" font-size="14" fill="#f5e5ae">${v.components.fuse.installed?'15A':'OUT'}</text>${label(355,437,lab(v,'fuse','F27 / PCM'))}`)}
${hit('relay','Fuel pump relay',`<rect class="outline" x="573" y="310" width="113" height="100" rx="8" fill="${v.components.relay.installed?'url(#steel)':'#050e13'}" stroke="#a5b3a5" stroke-width="2"/><path d="M599 332H658V375H599Z" fill="none" stroke="#a1b0a4"/><text x="611" y="360" fill="#bdcbb7" font-size="13">${v.components.relay.installed?'R07':'OUT'}</text>${label(566,437,lab(v,'relay','FUEL PUMP'))}`)}
<path d="M390 313V330M390 389V403" stroke="#d2c18a" stroke-width="5"/>
${hit('fuseCover','Fuse box lid',v.fuseCover?`<path class="outline" d="${box}" fill="${id==='duramax'?'#1c2a22':id==='prius'?'#10241f':id==='civic'?'#1a242c':'#152026'}" stroke="#96a5a5" stroke-width="3"/>${label(360,340,'RELEASE COVER')}`:`<path class="outline" d="M800 180 H860 V480 H800 Z" fill="url(#black)" stroke="#869894" stroke-width="2"/>${label(800,500,'LID')}`)}
${bolt(231,468,12)}${label(159,501,'GROUND')}
</g>`;}
function bikeFuses(v){return `<g data-panel="motorcycle" data-fusebox="dr650" filter="url(#shadow)">
<path d="M220 180 H780 L760 520 H240 Z" fill="#24180f" stroke="#e7c49a" stroke-width="4"/>
<text x="250" y="160" class="part-label">FUSE AND RELAY PANEL · UNDER THE SEAT</text>
<rect x="280" y="220" width="180" height="90" rx="8" fill="#1a140c" stroke="#e1b15a"/>
${label(300,250,'STARTER RELAY')}
<rect x="500" y="220" width="180" height="90" rx="8" fill="#1a140c" stroke="#c46a32"/>
${label(520,250,'FAN RELAY')}
${hit('fuse','Main fuse',`<rect class="outline" x="360" y="340" width="70" height="50" rx="6" fill="${v.components.fuse.installed?'#be9560':'#050e13'}" stroke="#e6d7a4"/><text x="372" y="370" font-size="14" fill="#f5e5ae">${v.components.fuse.installed?'30A':'OUT'}</text>${label(350,420,lab(v,'fuse','MAIN FUSE'))}`)}
${hit('relay','Starter relay',`<rect class="outline" x="520" y="340" width="120" height="70" rx="8" fill="${v.components.relay.installed?'url(#steel)':'#050e13'}" stroke="#e7c49a"/>${label(540,380,v.components.relay.installed?'RELAY':'OUT')}`)}
${hit('fuseCover','Seat panel lid',v.fuseCover?`<path class="outline" d="M220 180 H780 L760 520 H240 Z" fill="#3a2418" stroke="#e7c49a" stroke-width="3"/>${label(360,360,'LIFT THE SEAT LID')}`:`<rect class="outline" x="800" y="200" width="40" height="200" fill="#3a2418" stroke="#e7c49a"/>${label(790,430,'LID')}`)}
${label(250,500,'NO CAR FUSE BOX')}
</g>`;}
function wiring(v){const id=v.spec?.id||'f150';return `<g data-schematic="${id}"><text x="211" y="166" fill="#a9b8b7" font-family="monospace" font-size="13">${lab(v,'schematic','ENGINE MANAGEMENT / CKP CIRCUIT')}</text><text x="211" y="189" class="small-label">SIMULATED SERVICE SCHEMATIC · CONNECTOR HARNESS SIDE</text>
<rect x="217" y="228" width="82" height="227" rx="9" fill="url(#black)" stroke="#749192" stroke-width="2"/>
${hit('connector','C101 connector latch',`<path class="outline" d="M239 238H276V444H239Z" fill="#526569" stroke="#b8c6b8"/><text x="231" y="214" class="part-label">${lab(v,'connector','C101')}</text><text x="226" y="479" class="small-label">${v.connectors.ckp.connected?'CONNECTED':'UNPLUGGED'}</text>`)}
<rect x="768" y="229" width="87" height="226" rx="10" fill="url(#steel)" stroke="#748d90" stroke-width="2"/>
${hit('pcmConnector','C200 PCM connector latch',`<path class="outline" d="M780 245H834V442H780Z" fill="#2d454c" stroke="#b8c6b8"/><text x="777" y="214" class="part-label">C200</text><text x="772" y="481" class="small-label">${v.connectors.pcm.connected?'CONNECTED':'UNPLUGGED'}</text>`)}
<path class="wire" data-wire="reference" d="M300 270H768" stroke="#d6b671" stroke-width="6"/>
<path class="wire" data-wire="signal" d="M300 345H768" stroke="#90bfae" stroke-width="6"/>
<path class="wire" data-wire="sensorGround" d="M300 420H740V470" stroke="#91a7bd" stroke-width="6"/>
${label(404,250,'1 · 5V REFERENCE')}${label(404,325,'2 · CKP SIGNAL → PCM 21')}${label(404,401,'3 · LOW REFERENCE')}
<path d="M719 482H761M725 491H755M732 499H748" stroke="#bdc8b9" stroke-width="3"/>
<text x="211" y="532" class="small-label">Trace a wire to select it. Place probes on the actual terminal circles.</text><text x="211" y="551" class="small-label">Resistance: KEY OFF, ${lab(v,'connector','C101')} and C200 disconnected. No automatic fault highlighting.</text>
${hit('wireRepair','Harness repair',`<rect class="outline" x="420" y="250" width="150" height="36" rx="6" fill="#6b442c" stroke="#efc7a0" stroke-width="2"/>${label(436,273,'HARNESS REPAIR')}`)}
</g>`;}
const bikeCoords={
  under:{pickup:[500,400],ground:[280,470],coil:[620,280]},
  interior:{},
  wiring:{pickup:[360,320],ground:[360,450],coil:[620,320],sig:[360,320]},
  fuses:{fuseIn:[390,313],fuseOut:[390,403],'bat-':[231,468]}
};
function bikeInterior(v){return `<g data-cockpit="motorcycle" filter="url(#shadow)">
<path d="M180 220 H820 L860 520 H140 Z" fill="#1a120e" stroke="#c9a27a" stroke-width="3"/>
<path d="M260 250 H740" stroke="#3a2a22" stroke-width="18" stroke-linecap="round"/>
<circle cx="300" cy="250" r="28" fill="#111" stroke="#d7c4a4"/><circle cx="700" cy="250" r="28" fill="#111" stroke="#d7c4a4"/>
<rect x="430" y="300" width="140" height="80" rx="10" fill="#0c1612" stroke="#d7e6c8"/>
<text x="452" y="348" fill="#c3ee89" font-family="monospace" font-size="18">${v.rpm()} </text>
<text x="470" y="368" fill="#9ab" font-family="monospace" font-size="11">TACH</text>
${hit('obd', lab(v,'obd','Tach test lead'), `<rect class="outline" x="455" y="400" width="90" height="36" rx="6" fill="${v.obd?'#536965':'#080f15'}" stroke="#e6d7a4"/>${label(448,456,v.obd?lab(v,'obdOn','TACH LEAD ON'):'TACH LEAD')}`)}
${label(360,500,'NO CAR DASH · BARS AND POD')}
</g>`;}
function bikeUnder(v){const open=!v.cover&&v.hood;return `<g data-underside="motorcycle" filter="url(#shadow)">
<ellipse cx="500" cy="430" rx="280" ry="120" fill="#24180f" stroke="#c9a27a" stroke-width="3"/>
<ellipse cx="500" cy="390" rx="70" ry="100" fill="url(#steel)" stroke="#eee"/>
${label(450,390,'SINGLE')}
${open?hit('sensor', lab(v,'sensor','Pickup coil'), `<circle class="outline" cx="500" cy="400" r="22" fill="#1a140c" stroke="#e1b15a"/>${label(430,450,'PICKUP')}`):''}
${open?hit('bolt','Pickup fastener', `<circle class="outline" cx="560" cy="360" r="16" fill="#445964"/>${label(580,366,'FASTENER')}`):''}
${open?`${bolt(280,470,12)}${label(200,490,'FRAME GROUND')}`:''}
${v.cover?hit('cover','Remove side cover', `<ellipse class="outline" cx="500" cy="400" rx="200" ry="90" fill="#3a2418" stroke="#e7c49a"/>${label(430,400,'SIDE COVER')}`):hit('cover','Fit side cover', `<rect class="outline" x="760" y="300" width="40" height="80" fill="#3a2418" stroke="#e7c49a"/>${label(740,420,'COVER OFF')}`)}
${!v.hood?`<rect x="180" y="200" width="640" height="320" rx="20" fill="#15262beb"/>${label(300,360,'LIFT THE SEAT FROM THE SIDE VIEW')}`:''}
</g>`;}
function bikeWiring(v){return `<g data-schematic="motorcycle">
<text x="180" y="160" class="part-label">${lab(v,'schematic','MAGNETO IGNITION / TRAINING SCHEMATIC')}</text>
<text x="180" y="184" class="small-label">Pickup, kill switch, and coil. No cam sensor and no injector driver.</text>
${hit('connector','Pickup plug', `<rect class="outline" x="240" y="280" width="50" height="90" fill="#526569" stroke="#e6d7a4"/>${label(220,260,'PICKUP PLUG')}`)}
<path class="wire" data-wire="pickup" d="M300 320 H700" stroke="#e1b15a" stroke-width="6"/>
<path class="wire" data-wire="kill" d="M300 400 H700" stroke="#c46a32" stroke-width="6"/>
${label(400,300,'PICKUP PULSE')}${label(400,380,'KILL SWITCH')}
${hit('wireRepair','Harness repair', `<rect class="outline" x="420" y="430" width="160" height="40" rx="6" fill="#6b442c" stroke="#efc7a0"/>${label(440,455,'HARNESS REPAIR')}`)}
${hit('cdi','CDI module', `<rect class="outline" x="700" y="290" width="80" height="70" fill="#1a140c" stroke="#e1b15a"/>${label(716,330,'CDI')}`)}
</g>`;}
const extraPins={
  bay:{glow:[252,268],pickup:[220,360],ect:[160,360],map:[760,470],interlock:[560,250],resolver:[700,400]},
  wiring:{ect:[320,510],map:[450,510],glow:[560,510],interlock:[320,510],resolver:[450,510],pickup:[560,510]},
  under:{ect:[300,230],map:[300,230]}
};
function bikeBay(v){
  const up=v.hood;
  return `<ellipse cx="480" cy="470" rx="340" ry="40" fill="#081319" opacity=".55"/>
<g class="deco" data-silhouette="motorcycle"><path d="M300 430 Q420 470 560 430" fill="none" stroke="#2a241c" stroke-width="8"/><path d="M640 360 H760 L790 400" fill="none" stroke="#c46a32" stroke-width="10" stroke-linecap="round"/><text x="500" y="200" class="part-label">DR650</text></g>
<g filter="url(#shadow)">
<circle cx="230" cy="400" r="78" fill="url(#tire)" stroke="#1c2a30"/><circle cx="230" cy="400" r="34" fill="#9aa7a4" stroke="#24343a" stroke-width="6"/>
<circle cx="760" cy="400" r="78" fill="url(#tire)" stroke="#1c2a30"/><circle cx="760" cy="400" r="34" fill="#9aa7a4" stroke="#24343a" stroke-width="6"/>
<path d="M230 400 L390 230 H620 L760 400" fill="none" stroke="#1a120e" stroke-width="16" stroke-linejoin="round"/>
<path d="M390 230 L470 150 H600 L640 220" fill="none" stroke="#1a120e" stroke-width="10"/>
<path d="M430 168 Q520 118 610 168 L590 214 H455 Z" fill="${paintOf(v)}" stroke="#2a1a12" stroke-width="3"/>
<path d="M470 250 H640 L700 340 H500 Z" fill="url(#steel)" stroke="#7d9094" stroke-width="3"/>
${up?hit('hood','Lower the seat',`<path class="outline" d="M500 150 H700 L720 200 H520 Z" fill="${paintOf(v)}" stroke="#f0d2a4" stroke-width="3"/>${label(560,186,lab(v,'hoodOpen','SEAT RAISED'))}`):hit('hood','Lift the seat',`<path class="outline" d="M500 188 H710 L690 230 H530 Z" fill="#24180f" stroke="#e7c49a" stroke-width="3"/>${label(560,214,lab(v,'hood','LIFT SEAT'))}`)}
${hit('battery','Battery negative clamp',`<rect class="outline" x="150" y="250" width="92" height="58" rx="6" fill="url(#black)" stroke="#8ea0a4"/><text x="168" y="284" fill="#d5e4c8" font-size="12">12V</text>${label(150,242,'BATTERY')}`)}
${hit('coilBody','Spark plug cap',`<g transform="${v.coilOut?'translate(-30 -24)':''}"><rect class="outline" x="530" y="268" width="46" height="28" rx="4" fill="#2a2018" stroke="#d9c2a4"/>${label(520,262,v.coilOut?'CAP OFF':lab(v,'coil','PLUG CAP'))}</g>`)}
${v.coilOut?hit('plug','Spark plug',`<circle class="outline" cx="552" cy="300" r="14" fill="${v.plugOut?'#070e12':'#c7c3a4'}" stroke="#eee"/>${label(570,306,'PLUG')}`):''}
${hit('goFuses','Focus fuse box',`<rect class="outline" x="300" y="300" width="70" height="40" rx="4" fill="#243038" stroke="#9ab"/>${label(292,356,lab(v,'fuse','MAIN FUSE'))}`)}
${up?hit('fuelPort',lab(v,'fuel','CARB DRAIN'),`<circle class="outline" cx="470" cy="330" r="16" fill="#5c5344" stroke="#e6d7a4" stroke-width="2"/>${label(430,360,lab(v,'fuel','CARB DRAIN'))}`):''}
${v.repair?.procedure==='service-part'&&up?hit('servicePart',v.repair.part||'Service part',`<rect class="outline" x="640" y="250" width="120" height="40" rx="6" fill="#31443c" stroke="#d7e6c8" stroke-width="2"/>${label(652,275,'SERVICE PART')}`):''}
</g>`;
}
function componentPins(v){
  const ids=[];
  if(v.components?.glowRelay) ids.push('glow');
  if(v.components?.map) ids.push('map');
  if(v.components?.ect) ids.push('ect');
  if(v.components?.interlock) ids.push('interlock');
  if(v.components?.resolver) ids.push('resolver');
  if(v.components?.pickup) ids.push('pickup');
  return ids;
}
export function drawScene(view,v){
  const bike=v.spec?.kind==='motorcycle';
  const body=view==='bay'?drawBay(v):bike&&view==='interior'?bikeInterior(v):bike&&view==='under'?bikeUnder(v):bike&&view==='wiring'?bikeWiring(v):bike&&view==='fuses'?bikeFuses(v):{under,interior,fuses,wiring}[view](v);
  let points=view==='bay'?(bayPins[v.spec?.id]||bayPins.f150):bike?(bikeCoords[view]||{}):(coords[view]||{});
  if(view==='bay'&&!v.hood||view==='under'&&(!v.hood||v.cover)||view==='fuses'&&v.fuseCover)points={};
  const hidden=view==='bay'&&!v.hood||view==='under'&&(!v.hood||v.cover)||view==='fuses'&&v.fuseCover;
  let extra='';
  if(!hidden){
    const table=extraPins[view]||{};
    for(const id of componentPins(v)) if(table[id]&&!points[id]) extra+=pin(id,...table[id]);
  }
  const fuel=view==='bay'&&v.hood&&!String(body).includes('data-part="fuelPort"')?hit('fuelPort','Fuel rail service connection',`<g transform="translate(565 384)"><circle class="outline" r="17" fill="#536666" stroke="#c7dba6" stroke-width="2"/><circle r="6" fill="#c5b779"/></g>${label(579,397,lab(v,'fuel','FUEL PORT'))}`):'';
  return defs+`<rect width="1000" height="650" fill="url(#floor)"/><path d="M121 574H831M146 588H859" stroke="#b5af7330" stroke-width="2"/><text x="170" y="601" font-size="10" letter-spacing="4" fill="#7e959b66" font-family="monospace">AUTO DIAG / SERVICE BAY 01</text>`+body+Object.entries(points).map(([id,p])=>pin(id,...p)).join('')+extra+fuel;
}
