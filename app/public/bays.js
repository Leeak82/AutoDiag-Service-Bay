// Original shaded bay illustrations. Hit boxes stay on the parts the bay already tests.
import {batteryCase, bolt, cop, hose, loom, radiator} from './materials.js';

const hit = (id, label, body) => `<g class="hit" data-part="${id}" tabindex="0" role="button" aria-label="${label}">${body}</g>`;
const text = (x, y, s, size = 12) => `<text x="${x}" y="${y}" class="part-label" font-size="${size}">${s}</text>`;
const PART_NAMES = {
  fuelFilter: 'Fuel filter', groundStrap: 'Ground strap', map: 'MAP sensor', glowRelay: 'Glow relay',
  frp: 'Rail sensor', rings: 'Rings', interlock: 'Interlock', resolver: 'Resolver', ect: 'Coolant sensor',
  carb: 'Carburetor', killSwitch: 'Kill switch', pickup: 'Pickup coil', airFilter: 'Air filter', clutchSwitch: 'Clutch switch'
};
const DEDICATED = {duramax: ['glowRelay'], dr650: ['carb'], prius: ['isolation']};

function partsShelf(v) {
  if (!v.hood) return '';
  const skip = new Set(DEDICATED[v.spec?.id] || []);
  const ids = Object.keys(PART_NAMES).filter(id => v.components?.[id] && !skip.has(id));
  return ids.map((id, i) => {
    const x = 140 + (i % 5) * 150;
    const y = 548 + Math.floor(i / 5) * 34;
    return hit(id, PART_NAMES[id], `<rect class="outline" x="${x}" y="${y}" width="140" height="28" rx="6" fill="url(#plastic)" stroke="#8aa0a0"/>${bolt(x + 16, y + 14, 4)}${text(x + 28, y + 18, PART_NAMES[id], 11)}`);
  }).join('');
}

const intakeAt = (x, y, label = 'INTAKE') => hit('intake', 'Air intake', `<path class="outline" d="M${x} ${y + 8} H${x + 90} Q${x + 130} ${y + 8} ${x + 140} ${y + 36} H${x + 18} Q${x} ${y + 36} ${x} ${y + 16} Z" fill="url(#plastic)" stroke="#9ab"/>${text(x + 16, y + 28, label, 11)}`);

const camSensor = (x, y) => hit('cmp', 'Camshaft position sensor', `<rect class="outline" x="${x}" y="${y}" width="52" height="26" rx="5" fill="#1c2428" stroke="#d7e6c8" stroke-width="2"/><rect x="${x + 34}" y="${y + 6}" width="22" height="14" rx="3" fill="#14181c" stroke="#c3ee89"/><circle cx="${x + 44}" cy="${y + 13}" r="3" fill="#c3ee89"/>${text(x, y - 6, 'CAM', 10)}`);

function fenders() {
  return `<g class="decor">
    <path d="M40 180 C80 120 160 90 220 150 L200 520 C120 500 40 420 40 180Z" fill="#12181c" stroke="#3a4a50"/>
    <path d="M960 180 C920 120 840 90 780 150 L800 520 C880 500 960 420 960 180Z" fill="#12181c" stroke="#3a4a50"/>
    <path d="M70 470 H180" stroke="#2a241c" stroke-width="10" stroke-linecap="round"/>
    <path d="M820 470 H930" stroke="#2a241c" stroke-width="10" stroke-linecap="round"/>
  </g>`;
}

function headlamps() {
  return `<g class="decor">
    <path d="M70 300 H150 L140 360 H80 Z" fill="#1c2830" stroke="#9ab"/>
    <ellipse cx="110" cy="328" rx="28" ry="16" fill="url(#glass)"/>
    <path d="M850 300 H930 L920 360 H860 Z" fill="#1c2830" stroke="#9ab"/>
    <ellipse cx="890" cy="328" rx="28" ry="16" fill="url(#glass)"/>
  </g>`;
}

function cavity() {
  return `<g class="decor">
    <path d="M150 150 H850 L820 520 H180 Z" fill="#0c1216"/>
    <path d="M180 170 H820 L800 230 H200 Z" fill="#1a2428" stroke="#3a4a50"/>
    <path d="M170 240 Q190 480 230 530 H770 Q810 480 830 240" fill="#101618" stroke="#2a3840"/>
    <path d="M200 250 Q220 200 280 210" fill="none" stroke="#3a4a50" stroke-width="18" stroke-linecap="round"/>
    <path d="M800 250 Q780 200 720 210" fill="none" stroke="#3a4a50" stroke-width="18" stroke-linecap="round"/>
  </g>`;
}
function shell(paint, hood, closed, open) {
  return `${fenders()}${headlamps()}<g filter="url(#shadow)" data-rig="unique">${cavity()}${hood ? open : closed}</g>`;
}

export function drawBay(v) {
  const id = v.spec?.id || 'f150';
  const paint = v.spec?.theme === 'silver' ? 'url(#silver)' : v.spec?.theme === 'green' ? 'url(#green)' : v.spec?.theme === 'teal' ? 'url(#teal)' : v.spec?.theme === 'orange' ? 'url(#orange)' : 'url(#blue)';
  if (id === 'civic') return civic(v, paint);
  if (id === 'duramax') return duramax(v, paint);
  if (id === 'prius') return prius(v, paint);
  if (id === 'dr650') return dr650(v, paint);
  return f150(v, paint);
}

function f150(v, paint) {
  const up = v.hood;
  const banks = [0, 1, 2].map(i => `
    <path d="M${418 + i * 22} 268 L${448 + i * 16} 390" stroke="url(#aluminum)" stroke-width="11" stroke-linecap="round"/>
    <path d="M${572 - i * 16} 268 L${548 - i * 12} 390" stroke="url(#aluminum)" stroke-width="11" stroke-linecap="round"/>
    ${bolt(424 + i * 22, 280, 4)}${bolt(566 - i * 16, 280, 4)}`).join('');
  const engine = `<g data-engine="v6" class="${v.rotating() ? 'moving-engine' : ''}">
    ${radiator(250, 175, 500, 52)}
    <path d="M330 250 H690 L720 470 H300 Z" fill="#1c282c" stroke="#5a6c72"/>
    <path d="M360 268 H470 L490 420 H350 Z" fill="url(#aluminum)" stroke="#243036"/>
    <path d="M530 268 H650 L660 420 H510 Z" fill="url(#aluminum)" stroke="#243036"/>
    ${banks}
    <path d="M455 300 H555 Q575 340 555 390 H455 Q435 340 455 300Z" fill="url(#plastic)" stroke="#6a7c80"/>
    <ellipse cx="505" cy="250" rx="78" ry="14" fill="none" stroke="#c5d0d4" stroke-width="7"/>
    ${text(468, 348, '3.5 V6', 16)}
    ${text(390, 450, 'BANK 1', 11)}${text(560, 450, 'BANK 2', 11)}
    ${[0, 1, 2].map(i => hose(`M${340 + i * 18} 400 C${300 + i * 10} 460 ${260} ${480 + i * 8} 200 ${500}`, '#2a2018', 7)).join('')}
    ${[0, 1, 2].map(i => hose(`M${640 - i * 16} 400 C${700} ${440 + i * 12} 760 ${470} 820 500`, '#2a2018', 7)).join('')}
    ${hose('M250 210 C300 240 340 230 360 270', '#1a4038', 12)}
    ${loom('M690 300 C760 280 800 320 820 380')}
    <ellipse class="decor" cx="250" cy="200" rx="28" ry="36" fill="url(#coolant)" stroke="#6a8a78"/>
    ${up ? camSensor(500, 392) : ''}
    ${v.rotating() ? '<g class="spark-flash"><circle cx="432" cy="320" r="8" fill="#f8e7a8"/></g>' : ''}
  </g>
  ${hit('coilBody', 'Cylinder 1 ignition coil', `<g transform="${v.coilOut ? 'translate(-50,-24)' : ''}">${cop(408, 286, false)}<rect class="outline" x="408" y="300" width="48" height="28" rx="4" fill="#241c18" fill-opacity=".15" stroke="#e7c8a4"/>${text(400, 292, v.coilOut ? 'COIL LIFTED' : 'COIL 1', 11)}</g>`)}
  ${v.coilOut ? hit('plug', 'Cylinder 1 spark plug', `<circle class="outline" cx="430" cy="340" r="12" fill="${v.plugOut ? '#071016' : '#d9d4c4'}" stroke="#8a8070"/>${text(448, 346, 'PLUG', 11)}`) : ''}
  ${hit('battery', 'Battery negative clamp', `${batteryCase(180, 240, 110, 70)}<rect class="outline" x="180" y="240" width="110" height="70" rx="6" fill="transparent" stroke="#9ab"/><text x="200" y="278" fill="#d5e4c8" font-size="13">12V</text>${text(180, 230, 'BATTERY', 12)}`)}
  ${hose('M230 310 C200 340 190 380 210 410', '#14181c', 8)}
  ${hit('goFuses', 'Open the fuse panel', `<rect class="outline" x="190" y="360" width="90" height="48" rx="4" fill="url(#plastic)" stroke="#9ab"/>${text(198, 388, 'FUSES', 11)}${text(190, 428, 'FUSE BOX', 11)}`)}
  ${hit('cover', 'Lower engine access cover', `<path class="outline" d="M400 460 H580 Q590 478 570 496 H410 Q390 478 400 460Z" fill="${v.cover ? 'url(#steel)' : '#071217'}" stroke="#9ab"/>${text(430, 484, v.cover ? 'ACCESS COVER' : 'ACCESS OPEN', 11)}`)}
  ${up ? hit('fuelPort', 'Fuel rail service connection', `<circle class="outline" cx="590" cy="360" r="16" fill="#3a4444" stroke="#c7dba6" stroke-width="3"/><circle cx="590" cy="360" r="6" fill="#c5b779"/>${text(612, 366, 'RAIL TAP', 11)}`) : ''}
  ${up ? intakeAt(150, 150) : ''}${partsShelf(v)}`;
  const closed = hit('hood', 'Open hood latch', `<path class="outline" d="M253 218Q501 184 753 218L808 480Q502 557 191 480Z" fill="${paint}" stroke="#70959f" stroke-width="3"/>
    <path d="M300 250 Q500 220 700 250" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="8"/>
    <path d="M280 320 H720 M300 380 H700" stroke="#163844" stroke-opacity=".35" stroke-width="2"/>
    ${text(430, 400, 'PULL HOOD LATCH', 14)}
    <path d="M70 340 H160 V500 H70Z M840 340 H930 V500 H840Z" fill="#1b2a32" stroke="#d5dde0" stroke-width="3"/>
    ${text(430, 530, 'F-150', 22)}`);
  const open = hit('hood', 'Lower hood', `<path class="outline" d="M261 215L249 125Q494 62 750 125L739 215Z" fill="${paint}" stroke="#73939b" stroke-width="2"/>
    <path d="M300 150 Q500 110 700 150" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="6"/>
    ${text(430, 160, 'HOOD RAISED', 14)}`) + engine;
  return `<g data-silhouette="truck" data-engine="v6">${shell(paint, up, closed, open)}</g>`;
}

function civic(v, paint) {
  const up = v.hood;
  const pots = [0, 1, 2, 3].map(i => `<g class="decor"><path d="M${292 + i * 78} 310 Q${318 + i * 78} 286 ${344 + i * 78} 310 V400 Q${318 + i * 78} 424 ${292 + i * 78} 400 Z" fill="url(#aluminum)" stroke="#243036"/>${bolt(304 + i * 78, 318, 3.5)}${bolt(332 + i * 78, 318, 3.5)}<text x="${306 + i * 78}" y="360" class="part-label" font-size="16">${i + 1}</text></g>`).join('');
  const engine = `<g data-engine="i4" class="${v.rotating() ? 'moving-engine' : ''}">
    ${radiator(220, 168, 360, 46)}
    <path d="M230 270 H700 Q740 270 740 310 V420 Q740 470 680 470 H270 Q230 470 230 420 Z" fill="#1c2830" stroke="#8aa"/>
    ${pots}
    <path d="M280 250 H620 Q660 250 640 278 H300 Q270 278 280 250Z" fill="url(#plastic)" stroke="#6a7c80"/>
    ${[0, 1, 2, 3].map(i => hose(`M${320 + i * 70} 278 C${340 + i * 40} 230 500 210 620 240`, '#1a2428', 6)).join('')}
    ${hose('M640 250 C720 220 790 260 760 330', '#c5d0d4', 14)}
    ${text(300, 450, '1.5T I4 TRANSVERSE', 14)}
    ${up ? camSensor(250, 430) : ''}
    ${v.rotating() ? '<g class="spark-flash"><circle cx="324" cy="300" r="7" fill="#f8e7a8"/></g>' : ''}
  </g>
  ${hit('coilBody', 'Cylinder 1 coil-on-plug', `<g transform="${v.coilOut ? 'translate(0,-30)' : ''}">${cop(300, 252, false)}<rect class="outline" x="300" y="268" width="48" height="26" rx="4" fill="#241c18" fill-opacity=".2" stroke="#e7c8a4"/>${text(300, 258, v.coilOut ? 'COIL LIFTED' : 'COP 1', 11)}</g>`)}
  ${v.coilOut ? hit('plug', 'Cylinder 1 spark plug', `<circle class="outline" cx="324" cy="310" r="11" fill="${v.plugOut ? '#071016' : '#ddd'}" stroke="#8a8070"/>`) : ''}
  ${hit('battery', 'Battery negative clamp', `${batteryCase(700, 240, 100, 64)}<rect class="outline" x="700" y="240" width="100" height="64" rx="6" fill="transparent" stroke="#9ab"/>${text(724, 276, '12V', 14)}`)}
  ${hit('goFuses', 'Open the fuse panel', `<rect class="outline" x="160" y="360" width="80" height="44" rx="5" fill="url(#plastic)" stroke="#9ab"/>${text(172, 386, 'FUSES', 11)}${text(160, 424, 'FUSES', 11)}`)}
  ${hit('cover', 'Lower engine access cover', `<rect class="outline" x="300" y="470" width="200" height="32" rx="6" fill="${v.cover ? 'url(#steel)' : '#071217'}" stroke="#9ab"/>${text(330, 492, v.cover ? 'TIMING COVER' : 'COVER OFF', 11)}`)}
  ${up ? hit('fuelPort', 'Fuel rail service connection', `<rect class="outline" x="520" y="286" width="70" height="18" rx="6" fill="#3a4444" stroke="#c7dba6"/>${text(536, 300, 'RAIL', 11)}${text(520, 280, 'RAIL', 11)}`) : ''}`;
  const closed = hit('hood', 'Open hood latch', `<path class="outline" d="M190 268 Q500 214 810 268 L790 470 Q500 520 210 470Z" fill="${paint}" stroke="#9ab" stroke-width="3"/>
    <path d="M260 300 Q500 250 740 300" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="10"/>
    <ellipse cx="230" cy="380" rx="46" ry="26" fill="#f4fbff" stroke="#1c2c34" stroke-width="4"/>
    <ellipse cx="770" cy="380" rx="46" ry="26" fill="#f4fbff" stroke="#1c2c34" stroke-width="4"/>
    ${text(430, 400, 'CIVIC', 28)}`);
  const open = hit('hood', 'Lower hood', `<path class="outline" d="M220 230 L210 120 Q500 70 790 120 L780 230Z" fill="${paint}" stroke="#9ab"/>
    <path d="M280 160 Q500 110 720 160" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="6"/>
    ${text(400, 160, 'HOOD RAISED', 14)}`) + engine + (up ? intakeAt(640, 180) : '') + partsShelf(v);
  return `<g data-silhouette="sedan" data-engine="i4">${shell(paint, up, closed, open)}</g>`;
}

function duramax(v, paint) {
  const up = v.hood;
  const injectors = [0, 1, 2, 3].map(i => `<g class="decor">
    <rect x="${348 + i * 78}" y="292" width="16" height="70" rx="3" fill="#1a140c" stroke="#e1b15a"/>
    <rect x="${344 + i * 78}" y="286" width="24" height="14" rx="2" fill="#3a2a14" stroke="#e1b15a"/>
    <path d="M${356 + i * 78} 286 V250" stroke="#c5b48a" stroke-width="3"/>
  </g>`).join('');
  const engine = `<g data-engine="diesel-v8" class="${v.rotating() ? 'moving-engine' : ''}">
    ${radiator(220, 150, 520, 48)}
    <path d="M280 230 H760 L800 470 H250 Z" fill="#1c2820" stroke="#7ea36a" stroke-width="3"/>
    <rect x="340" y="300" width="380" height="36" rx="8" fill="#111" stroke="#e1b15a" stroke-width="4"/>
    <rect x="348" y="308" width="364" height="10" rx="4" fill="#3a2a14"/>
    ${injectors}
    ${text(470, 324, 'HP RAIL', 12)}
    ${text(330, 500, '6.6 V8 DIESEL', 16)}
    ${hose('M200 200 H320', '#c46a32', 12)}
    <rect x="860" y="80" width="28" height="200" rx="8" fill="#1a140c" stroke="#e1b15a" stroke-width="3"/>
    <ellipse cx="874" cy="78" rx="18" ry="8" fill="#2a2116" stroke="#e1b15a"/>
    ${up ? camSensor(700, 250) : ''}
    ${hit('glowRelay', 'Glow relay', `<rect class="outline" x="214" y="208" width="78" height="40" rx="6" fill="#2a2014" stroke="#e1b15a" stroke-width="2"/><rect x="226" y="218" width="28" height="16" rx="2" fill="#1a140c" stroke="#c5b48a"/>${text(228, 233, 'GLOW RELAY', 11)}`)}
  </g>
  ${hit('coilBody', 'Cylinder 1 injector', `<g transform="${v.coilOut ? 'translate(0,-40)' : ''}"><rect class="outline" x="340" y="292" width="28" height="48" rx="3" fill="#2a2014" stroke="#e1b15a"/>${text(300, 280, v.coilOut ? 'INJ LIFTED' : 'INJ 1', 11)}</g>`)}
  ${v.coilOut ? hit('plug', 'Cylinder 1 bore', `<circle class="outline" cx="354" cy="360" r="12" fill="${v.plugOut ? '#071016' : '#c7c3a4'}" stroke="#e1b15a"/>${text(372, 366, 'BORE', 11)}`) : ''}
  ${hit('battery', 'Battery negative clamp', `${batteryCase(140, 300, 120, 80)}<rect class="outline" x="140" y="300" width="120" height="80" rx="6" fill="transparent" stroke="#c5b48a"/>${text(168, 348, '12V', 16)}`)}
  ${hit('goFuses', 'Open the fuse panel', `<rect class="outline" x="150" y="420" width="100" height="40" rx="4" fill="url(#plastic)" stroke="#c5b48a"/>${text(168, 444, 'ECM', 11)}${text(150, 480, 'ECM FUSES', 11)}`)}
  ${hit('cover', 'Lower engine access cover', `<rect class="outline" x="400" y="470" width="220" height="34" rx="4" fill="${v.cover ? 'url(#steel)' : '#071217'}" stroke="#c5b48a"/>${text(440, 492, v.cover ? 'VALLEY COVER' : 'VALLEY OPEN', 11)}`)}
  ${up ? hit('fuelPort', 'High-pressure rail gauge port', `<circle class="outline" cx="640" cy="341" r="14" fill="#3a2a14" stroke="#e1b15a" stroke-width="3"/><circle cx="640" cy="341" r="5" fill="#e1b15a"/>${text(600, 380, 'RAIL GAUGE', 11)}`) : ''}
  ${up ? hit('injectorBank', 'Injector line', `<rect class="outline" x="400" y="300" width="20" height="30" fill="transparent" stroke="transparent"/>`) : ''}
  ${up ? intakeAt(80, 360, 'INTAKE') : ''}`;
  const closed = hit('hood', 'Open hood latch', `<path class="outline" d="M160 200 H840 L860 490 H140 Z" fill="${paint}" stroke="#9ab" stroke-width="4"/>
    <path d="M220 250 H780" stroke="#fff" stroke-opacity=".2" stroke-width="8"/>
    <rect x="470" y="240" width="80" height="40" rx="4" fill="#1c2a22" stroke="#d7e6c8"/>
    ${text(360, 430, '6.6 DIESEL', 28)}`);
  const open = hit('hood', 'Lower hood', `<path class="outline" d="M200 200 H800 L820 120 H180 Z" fill="${paint}" stroke="#9ab"/>
    <path d="M240 160 H760" stroke="#fff" stroke-opacity=".22" stroke-width="6"/>
    ${text(400, 160, 'HOOD RAISED', 14)}`) + engine + partsShelf(v);
  return `<g data-silhouette="diesel" data-engine="diesel-v8">${shell(paint, up, closed, open)}</g>`;
}

function prius(v, paint) {
  const up = v.hood;
  const locked = !v.ppe || !v.lockedOut;
  const edge = locked ? '#e07040' : '#9fe';
  const engine = `<g data-engine="hybrid">
    ${radiator(160, 160, 280, 40)}
    <rect x="170" y="290" width="280" height="130" rx="18" fill="url(#aluminum)" stroke="#d9fff0"/>
    <rect x="190" y="308" width="240" height="22" rx="6" fill="url(#plastic)"/>
    ${text(200, 390, '1.8 I4', 16)}
    ${up ? camSensor(360, 390) : ''}
    ${hit('isolation', 'HV insulation service point', `<rect class="outline" x="500" y="380" width="150" height="28" rx="6" fill="#102018" stroke="#e07040" stroke-width="2"/>${text(520, 398, 'HV SERVICE', 11)}`)}
    ${hit('inverter', 'Inverter assembly', `<rect class="outline" x="480" y="250" width="200" height="110" rx="12" fill="#102e32" stroke="${edge}" stroke-width="4"/><g class="decor">${[0, 1, 2, 3, 4].map(i => `<path d="M500 ${268 + i * 14} H660" stroke="#1a4a48" stroke-width="6"/>`).join('')}</g>${text(520, 310, 'INVERTER', 16)}`)}
    ${hit('hvPack', 'HV battery service plug area', `<rect class="outline" x="700" y="400" width="160" height="70" rx="10" fill="#102018" stroke="${edge}" stroke-width="4"/>${text(730, 440, 'HV PACK', 14)}`)}
    ${hose('M580 360 H760 V400', 'url(#hv)', 12)}
    ${hit('hvCable', 'Orange HV cable', `<rect class="outline" x="540" y="328" width="230" height="36" rx="8"/><path class="outline" d="M560 350 H760" stroke="#e07040" stroke-width="16" fill="none" stroke-linecap="round"/>${text(580, 340, v.lockedOut ? 'HV LOCKED' : 'LOCKOUT OPEN', 12)}`)}
    ${hit('ppe', 'HV gloves and face shield', `<rect class="outline" x="160" y="460" width="120" height="40" rx="8" fill="${v.ppe ? '#245c40' : '#3a2418'}" stroke="#f0d7a4"/>${text(178, 486, v.ppe ? 'PPE ON' : 'PUT PPE ON', 12)}`)}
    ${hit('lockout', 'Service plug lockout', `<rect class="outline" x="300" y="460" width="140" height="40" rx="8" fill="${v.lockedOut ? '#245c40' : '#3a2418'}" stroke="#f0d7a4"/>${text(318, 486, v.lockedOut ? 'LOCKED OUT' : 'SERVICE PLUG', 12)}`)}
    ${text(700, 250, 'NO 12V IN BAY', 10)}
    ${hit('coilBody', 'Cylinder 1 coil', `<g transform="${v.coilOut ? 'translate(0,-28)' : ''}">${cop(198, 286, false)}<rect class="outline" x="200" y="300" width="40" height="22" rx="3" fill="#241c18" fill-opacity=".2" stroke="#e7c8a4"/>${text(200, 292, v.coilOut ? 'COIL LIFTED' : 'COP', 10)}</g>`)}
    ${v.coilOut ? hit('plug', 'Cylinder 1 spark plug', `<circle class="outline" cx="220" cy="336" r="11" fill="${v.plugOut ? '#071016' : '#ddd'}"/>${text(236, 340, 'PLUG', 10)}`) : ''}
    ${hit('goFuses', 'Open the fuse panel', `<rect class="outline" x="160" y="240" width="70" height="36" rx="4" fill="url(#plastic)" stroke="#9ab"/>`)}
    ${hit('cover', 'Lower engine access cover', `<rect class="outline" x="200" y="430" width="140" height="24" rx="4" fill="${v.cover ? 'url(#steel)' : '#071217'}" stroke="#9ab"/>`)}
    ${up ? hit('fuelPort', 'Fuel rail service connection', `<circle class="outline" cx="400" cy="340" r="12" fill="#3a4444" stroke="#c7dba6"/>${text(416, 344, 'FUEL', 10)}`) : ''}
    ${up ? intakeAt(150, 200) : ''}
    ${text(160, 530, 'ORANGE = HV. PPE AND LOCKOUT BEFORE YOU TOUCH IT.', 11)}
  </g>`;
  const trunk = hit('battery', '12V auxiliary battery in the trunk', `${batteryCase(640, 430, 130, 64)}<rect class="outline" x="640" y="430" width="130" height="64" rx="8" fill="transparent" stroke="#9fe" stroke-width="3"/>${text(656, 454, 'TRUNK', 11)}${text(656, 474, '12V AUX', 13)}`);
  const closed = hit('hood', 'Open hood latch', `<path class="outline" d="M230 240 Q500 170 770 240 L800 460 Q500 510 200 460Z" fill="${paint}" stroke="#9fe" stroke-width="3"/>
    <path d="M280 280 Q500 220 720 280" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="8"/>
    <circle cx="500" cy="360" r="36" fill="none" stroke="#d9fff0" stroke-width="5"/>
    ${text(400, 430, 'HYBRID', 28)}`) + trunk;
  const open = hit('hood', 'Lower hood', `<path class="outline" d="M240 220 L220 110 Q500 60 780 110 L760 220Z" fill="${paint}" stroke="#9fe"/>
    <path d="M280 150 Q500 100 720 150" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="6"/>
    ${text(400, 150, 'HOOD RAISED', 14)}`) + (up ? engine : '') + trunk + partsShelf(v);
  return `<g data-silhouette="hybrid" data-engine="hybrid">${shell(paint, up, closed, open)}</g>`;
}

function dr650(v, paint) {
  const up = v.hood;
  return `<g data-silhouette="motorcycle" data-engine="single">
    <ellipse cx="500" cy="520" rx="340" ry="22" fill="#05080a" opacity=".7"/>
    <g class="decor">
      <circle cx="210" cy="430" r="86" fill="#101618" stroke="#2a3338" stroke-width="10"/>
      <circle cx="210" cy="430" r="78" fill="url(#tire)" stroke="#1c2a30"/>
      <circle cx="210" cy="430" r="28" fill="url(#aluminum)" stroke="#24343a" stroke-width="4"/>
      <circle cx="790" cy="430" r="86" fill="#101618" stroke="#2a3338" stroke-width="10"/>
      <circle cx="790" cy="430" r="78" fill="url(#tire)" stroke="#1c2a30"/>
      <circle cx="790" cy="430" r="28" fill="url(#aluminum)" stroke="#24343a" stroke-width="4"/>
      <path d="M210 430 L360 250 H640 L790 430" fill="none" stroke="#1a120e" stroke-width="18" stroke-linejoin="round"/>
      <path d="M210 430 L360 250 H640 L790 430" fill="none" stroke="#3a2a22" stroke-width="6" stroke-linejoin="round"/>
      <path d="M400 250 L470 150 H610 L660 240" fill="none" stroke="#1a120e" stroke-width="12"/>
    </g>
    <path d="M430 175 Q520 120 620 175 L600 230 H450 Z" fill="${paint}" stroke="#2a1a12" stroke-width="3"/>
    <path d="M460 185 Q520 150 590 185" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="4"/>
    ${text(500, 200, 'DR650', 16)}
    <g class="decor">
      <ellipse cx="500" cy="340" rx="78" ry="96" fill="url(#steel)" stroke="#243036" stroke-width="3"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M440 ${300 + i * 14} H560" stroke="#3a4a50" stroke-width="4"/>`).join('')}
      <ellipse cx="500" cy="430" rx="34" ry="16" fill="#1a140c" stroke="#8a8070"/>
    </g>
    ${text(470, 345, 'SINGLE', 12)}
    ${hose('M640 390 C700 400 740 380 790 400', '#c46a32', 10)}
    ${hit('carb', 'Carburetor', `<rect class="outline" x="600" y="300" width="70" height="90" rx="10" fill="#5c5344" stroke="#e6d7a4" stroke-width="3"/><ellipse cx="635" cy="378" rx="22" ry="10" fill="#3a3428" stroke="#e6d7a4"/>${text(608, 348, 'CARB', 14)}`)}
    ${hit('cdi', 'CDI module', `<rect class="outline" x="300" y="300" width="70" height="50" rx="6" fill="#1a140c" stroke="#e1b15a"/><rect x="312" y="312" width="46" height="16" rx="2" fill="#14100c"/>${text(316, 340, 'CDI', 14)}`)}
    ${hit('stator', 'Stator cover', `<circle class="outline" cx="250" cy="360" r="36" fill="#243038" stroke="#d5dde0" stroke-width="3"/>${bolt(250, 360, 6)}${text(220, 420, 'STATOR', 11)}`)}
    ${up ? hit('hood', 'Lower the seat', `<path class="outline" d="M500 150 H700 L720 200 H520 Z" fill="${paint}" stroke="#f0d2a4" stroke-width="3"/>${text(540, 180, 'SEAT RAISED', 12)}`) : hit('hood', 'Lift the seat', `<path class="outline" d="M500 188 H710 L690 230 H530 Z" fill="#24180f" stroke="#e7c49a" stroke-width="3"/>${text(540, 214, 'LIFT SEAT', 12)}`)}
    ${hit('battery', 'Battery negative clamp', `${batteryCase(140, 250, 80, 50)}<rect class="outline" x="140" y="250" width="80" height="50" rx="4" fill="transparent" stroke="#9ab"/>${text(156, 280, '12V', 12)}`)}
    ${hit('coilBody', 'Spark plug cap', `<g><rect class="outline" x="500" y="250" width="36" height="24" rx="6" fill="#2a2018" stroke="#e7c8a4"/>${text(480, 246, v.coilOut ? 'CAP OFF' : 'PLUG CAP', 11)}</g>`)}
    ${v.coilOut ? hit('plug', 'Spark plug', `<circle class="outline" cx="518" cy="290" r="10" fill="${v.plugOut ? '#071016' : '#ddd'}" stroke="#8a8070"/>`) : ''}
    ${hit('goFuses', 'Open the fuse panel', `<rect class="outline" x="340" y="400" width="60" height="28" rx="4" fill="url(#plastic)" stroke="#9ab"/>${text(330, 448, 'MAIN FUSE', 11)}`)}
    ${hit('cover', 'Side cover', `<rect class="outline" x="400" y="400" width="70" height="28" rx="4" fill="${v.cover ? '#3a2418' : '#071217'}" stroke="#e7c49a"/>`)}
    ${up ? hit('fuelPort', 'Carburetor drain', `<circle class="outline" cx="635" cy="400" r="12" fill="#5c5344" stroke="#e6d7a4"/>${text(600, 430, 'DRAIN', 11)}`) : ''}
    ${up ? intakeAt(680, 250, 'AIRBOX') : ''}
    ${partsShelf(v)}
  </g>`;
}

export const bayPins = {
  f150: {'bat+': [230, 270], 'bat-': [200, 300], ground: [360, 500], cmp: [560, 420], injector: [640, 300], coil: [470, 360]},
  civic: {'bat+': [760, 250], 'bat-': [790, 300], ground: [140, 500], cmp: [250, 470], injector: [560, 248], coil: [360, 330]},
  duramax: {'bat+': [170, 320], 'bat-': [140, 380], ground: [220, 540], cmp: [760, 240], injector: [360, 248], coil: [354, 400], glow: [180, 198]},
  prius: {'bat+': [670, 458], 'bat-': [748, 478], ground: [140, 520], cmp: [420, 430], injector: [450, 380], coil: [250, 360], interlock: [520, 220], resolver: [640, 360]},
  dr650: {'bat+': [150, 248], 'bat-': [210, 310], ground: [280, 450], coil: [470, 220], pickup: [220, 360]}
};
