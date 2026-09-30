// Original engine-bay art. Each rig is drawn for that vehicle.
// The F-150 stays the 3.5L V6 from the original lesson, shown as a two-bank six.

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
    return hit(id, PART_NAMES[id], `<rect class="outline" x="${x}" y="${y}" width="140" height="28" rx="5" fill="#243038" stroke="#d7e6c8"/>${text(x + 8, y + 18, PART_NAMES[id], 11)}`);
  }).join('');
}
const intakeAt = (x, y, label = 'INTAKE') => hit('intake', 'Air intake', `<path class="outline" d="M${x} ${y} H${x + 120} L${x + 140} ${y + 40} H${x + 10} Z" fill="#243038" stroke="#9ab"/>${text(x + 8, y + 28, label, 11)}`);
const camSensor = (x, y) => hit('cmp', 'Camshaft position sensor', `<rect class="outline" x="${x}" y="${y}" width="46" height="24" rx="4" fill="#1c2428" stroke="#d7e6c8" stroke-width="2"/><circle cx="${x + 34}" cy="${y + 12}" r="5" fill="#c3ee89"/>${text(x, y - 6, 'CAM', 10)}`);
const bolts = (pts) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#1a140c" stroke="#c5b48a" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="1.4" fill="#e7e2c8"/>`).join('');
const fins = (x, y, w, h, n, color) => Array.from({length: n}, (_, i) => `<path d="M${x} ${y + i * (h / n)} H${x + w}" stroke="${color}" stroke-width="2"/>`).join('');
const bayDetail = (kind) => {
  const wrap = body => `<g class="decor">${body}</g>`;
  if (kind === 'v6') return wrap(`${fins(250, 300, 140, 120, 8, '#3e5862')}<rect x="250" y="300" width="140" height="130" fill="none" stroke="#6d868e" stroke-width="3"/>
    <ellipse cx="510" cy="250" rx="70" ry="16" fill="none" stroke="#c5d0d4" stroke-width="6"/>
    <circle cx="455" cy="268" r="8" fill="#2a2018" stroke="#e7c8a4"/>
    <rect x="180" y="188" width="140" height="58" rx="6" fill="#243038" stroke="#7f949c"/>
    ${fins(188, 198, 124, 40, 6, '#4c646c')}
    <path d="M200 430 C240 478 300 478 340 430" fill="none" stroke="#1a140c" stroke-width="8"/>
    <path d="M390 280 C430 236 470 236 500 270" fill="none" stroke="#c46a32" stroke-width="7"/>
    <rect x="620" y="250" width="36" height="70" rx="4" fill="#243038" stroke="#9ab"/>
    <path d="M638 250 V214 H710" stroke="#1a140c" stroke-width="6"/>
    <path d="M430 400 H600" stroke="#243038" stroke-width="5"/>
    ${bolts([[420, 270], [600, 270], [410, 410], [630, 410], [320, 210]])}
    <path d="M700 300 C760 280 800 320 780 370" fill="none" stroke="#8ea0a4" stroke-width="5"/>`);
  if (kind === 'i4') return wrap(`<rect x="150" y="240" width="100" height="190" rx="6" fill="#1c2a30" stroke="#9ab"/>
    ${fins(160, 252, 80, 160, 10, '#5c7278')}
    <path d="M640 250 C720 226 770 280 736 336" fill="none" stroke="#d5e2e6" stroke-width="10"/>
    <circle cx="680" cy="300" r="16" fill="#2a3840" stroke="#d5e2e6"/>
    <path d="M250 470 H640" stroke="#1a140c" stroke-width="8"/>
    <rect x="250" y="188" width="110" height="46" rx="6" fill="#2a3840" stroke="#d5e2e6"/>
    <path d="M360 210 H540" stroke="#8ea0a4" stroke-width="5"/>
    <circle cx="560" cy="360" r="10" fill="#1a140c" stroke="#c46a32"/>
    <path d="M300 250 H420" stroke="#c46a32" stroke-width="6"/>
    ${bolts([[270, 206], [340, 206], [180, 260], [180, 400]])}`);
  if (kind === 'diesel') return wrap(`<rect x="112" y="168" width="78" height="180" rx="8" fill="#1a2830" stroke="#c5b48a"/>
    ${fins(122, 180, 58, 150, 9, '#6a5a3a')}
    <path d="M190 220 H300" stroke="#c46a32" stroke-width="8"/>
    <path d="M300 470 H780" stroke="#1a140c" stroke-width="10"/>
    <circle cx="760" cy="250" r="18" fill="#243028" stroke="#e1b15a" stroke-width="3"/>
    <path d="M760 268 V430" stroke="#e1b15a" stroke-width="4"/>
    <rect x="800" y="300" width="44" height="90" rx="4" fill="#1a140c" stroke="#c5b48a"/>
    <path d="M200 400 H280" stroke="#3a2a14" stroke-width="8"/>
    <path d="M420 300 H700" stroke="#3a2a14" stroke-width="4"/>
    ${bolts([[360, 300], [520, 300], [680, 300], [140, 190]])}`);
  if (kind === 'hybrid') return wrap(`<rect x="140" y="230" width="54" height="120" rx="6" fill="#102018" stroke="#9fe"/>
    ${fins(148, 240, 38, 100, 7, '#2a6a58')}
    <path d="M194 280 H250" stroke="#9fe" stroke-width="6"/>
    <circle cx="430" cy="250" r="14" fill="#102e32" stroke="#9fe"/>
    <rect x="420" y="190" width="96" height="32" rx="6" fill="#102018" stroke="#9fe"/>
    <path d="M250 320 H360" stroke="#9fe" stroke-width="5"/>
    <path d="M210 360 H340" stroke="#d9fff0" stroke-width="3" stroke-dasharray="6 5"/>
    ${bolts([[160, 250], [160, 330], [450, 206]])}`);
  return wrap(`<path d="M360 250 H430" stroke="#c46a32" stroke-width="8"/>
    <circle cx="360" cy="250" r="10" fill="#5c5344" stroke="#e6d7a4"/>
    <path d="M430 250 C470 214 530 226 548 274" fill="none" stroke="#1a120e" stroke-width="6"/>
    <rect x="700" y="270" width="58" height="42" rx="4" fill="#24180f" stroke="#e7c49a"/>
    <path d="M250 300 C300 260 340 280 360 320" fill="none" stroke="#c5b48a" stroke-width="4"/>
    ${bolts([[220, 250], [790, 360], [520, 300]])}`);
};

function shell(paint, hood, closed, open, extra = '') {
  return `<g filter="url(#shadow)" data-rig="unique">${hood ? open : closed}${extra}</g>`;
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
  const banks = [0, 1, 2].map(i => `<path d="M${430 + i * 28} 250 L${455 + i * 22} 390" stroke="#8ea0a4" stroke-width="8"/><path d="M${560 - i * 22} 250 L${545 - i * 18} 390" stroke="#8ea0a4" stroke-width="8"/>`).join('');
  const engine = `<g data-engine="v6" class="${v.rotating() ? 'moving-engine' : ''}">
    <path d="M400 250 H620 L640 430 H380 Z" fill="url(#steel)" stroke="#d5dde0" stroke-width="3"/>
    ${banks}
    <path d="M470 270 H560 V330 H470 Z" fill="#1c2a30" stroke="#9ab"/>
    ${text(478, 305, '3.5 V6', 16)}
    ${text(410, 450, 'BANK 1', 11)}${text(560, 450, 'BANK 2', 11)}
    ${bayDetail('v6')}
    ${up ? camSensor(500, 392) : ''}
    ${v.rotating() ? '<g class="spark-flash"><circle cx="432" cy="320" r="8" fill="#f8e7a8"/></g>' : ''}
  </g>
  ${hit('coilBody', 'Cylinder 1 ignition coil', `<g transform="${v.coilOut ? 'translate(-50,-24)' : ''}"><rect class="outline" x="408" y="300" width="48" height="28" rx="3" fill="#241c18" stroke="#e7c8a4"/>${text(400, 292, v.coilOut ? 'COIL LIFTED' : 'COIL 1', 11)}</g>`)}
  ${v.coilOut ? hit('plug', 'Cylinder 1 spark plug', `<circle class="outline" cx="430" cy="340" r="12" fill="${v.plugOut ? '#071016' : '#c7c3a4'}"/>${text(448, 346, 'PLUG', 11)}`) : ''}
  ${hit('battery', 'Battery negative clamp', `<rect class="outline" x="180" y="240" width="110" height="70" rx="6" fill="url(#black)" stroke="#9ab"/><text x="196" y="280" fill="#d5e4c8" font-size="14">12V</text>${text(180, 230, 'BATTERY', 12)}`)}
  ${hit('goFuses', 'Focus fuse box', `<rect class="outline" x="190" y="360" width="90" height="48" rx="4" fill="#243038" stroke="#9ab"/>${text(190, 428, 'FUSE BOX', 11)}`)}
  ${hit('cover', 'Lower engine access cover', `<rect class="outline" x="400" y="460" width="180" height="36" rx="4" fill="${v.cover ? 'url(#steel)' : '#071217'}" stroke="#9ab"/>${text(420, 484, v.cover ? 'ACCESS COVER' : 'ACCESS OPEN', 11)}`)}
  ${up ? hit('fuelPort', 'Fuel rail service connection', `<circle class="outline" cx="590" cy="360" r="16" fill="#536666" stroke="#c7dba6" stroke-width="3"/>${text(612, 366, 'RAIL TAP', 11)}`) : ''}
  ${up ? intakeAt(150, 150) : ''}${partsShelf(v)}`;
  const closed = hit('hood', 'Open hood latch', `<path class="outline" d="M253 218Q501 184 753 218L808 480Q502 557 191 480Z" fill="${paint}" stroke="#70959f" stroke-width="3"/>${text(430, 400, 'PULL HOOD LATCH', 14)}<path d="M70 340 H160 V500 H70Z M840 340 H930 V500 H840Z" fill="#1b2a32" stroke="#d5dde0" stroke-width="3"/>${text(430, 530, 'F-150', 22)}`);
  const open = hit('hood', 'Lower hood', `<path class="outline" d="M261 215L249 125Q494 62 750 125L739 215Z" fill="${paint}" stroke="#73939b" stroke-width="2"/>${text(430, 160, 'HOOD RAISED', 14)}`) + engine;
  return `<g data-silhouette="truck" data-engine="v6">${shell(paint, up, closed, open)}</g>`;
}

function civic(v, paint) {
  const up = v.hood;
  const pots = [0, 1, 2, 3].map(i => `<rect x="${300 + i * 70}" y="300" width="48" height="90" rx="6" fill="#2a3840" stroke="#c5d0d4" stroke-width="3"/>${text(308 + i * 70, 352, String(i + 1), 16)}`).join('');
  const engine = `<g data-engine="i4" class="${v.rotating() ? 'moving-engine' : ''}">
    <rect x="270" y="270" width="360" height="150" rx="16" fill="url(#aluminum)" stroke="#e7eef0" stroke-width="3"/>
    ${pots}
    <path d="M640 250 C720 230 760 280 730 330" fill="none" stroke="#d5e2e6" stroke-width="10"/>
    ${text(300, 450, '1.5T I4 TRANSVERSE', 14)}
    ${bayDetail('i4')}
    ${up ? camSensor(250, 430) : ''}
    ${v.rotating() ? '<g class="spark-flash"><circle cx="324" cy="300" r="7" fill="#f8e7a8"/></g>' : ''}
  </g>
  ${hit('coilBody', 'Cylinder 1 coil-on-plug', `<g transform="${v.coilOut ? 'translate(0,-30)' : ''}"><rect class="outline" x="300" y="268" width="48" height="26" rx="3" fill="#241c18" stroke="#e7c8a4"/>${text(300, 258, v.coilOut ? 'COIL LIFTED' : 'COP 1', 11)}</g>`)}
  ${v.coilOut ? hit('plug', 'Cylinder 1 spark plug', `<circle class="outline" cx="324" cy="310" r="11" fill="${v.plugOut ? '#071016' : '#ddd'}"/>`) : ''}
  ${hit('battery', 'Battery negative clamp', `<rect class="outline" x="700" y="240" width="100" height="64" rx="6" fill="url(#black)" stroke="#9ab"/>${text(710, 278, '12V', 14)}`)}
  ${hit('goFuses', 'Focus fuse box', `<rect class="outline" x="160" y="360" width="80" height="44" rx="4" fill="#243038" stroke="#9ab"/>${text(160, 424, 'FUSES', 11)}`)}
  ${hit('cover', 'Lower engine access cover', `<rect class="outline" x="300" y="470" width="200" height="32" rx="4" fill="${v.cover ? 'url(#steel)' : '#071217'}" stroke="#9ab"/>${text(320, 492, v.cover ? 'TIMING COVER' : 'COVER OFF', 11)}`)}
  ${up ? hit('fuelPort', 'Fuel rail service connection', `<rect class="outline" x="520" y="286" width="70" height="18" rx="4" fill="#536666" stroke="#c7dba6"/>${text(520, 280, 'RAIL', 11)}`) : ''}`;
  const closed = hit('hood', 'Open hood latch', `<path class="outline" d="M190 268 Q500 214 810 268 L790 470 Q500 520 210 470Z" fill="${paint}" stroke="#9ab" stroke-width="3"/><ellipse cx="230" cy="380" rx="46" ry="26" fill="#f4fbff" stroke="#1c2c34" stroke-width="4"/><ellipse cx="770" cy="380" rx="46" ry="26" fill="#f4fbff" stroke="#1c2c34" stroke-width="4"/>${text(430, 400, 'CIVIC', 28)}`);
  const open = hit('hood', 'Lower hood', `<path class="outline" d="M220 230 L210 120 Q500 70 790 120 L780 230Z" fill="${paint}" stroke="#9ab"/>${text(400, 160, 'HOOD RAISED', 14)}`) + engine + (up ? intakeAt(640, 180) : '') + partsShelf(v);
  return `<g data-silhouette="sedan" data-engine="i4">${shell(paint, up, closed, open)}</g>`;
}

function duramax(v, paint) {
  const up = v.hood;
  const injectors = [0, 1, 2, 3].map(i => `<rect x="${340 + i * 80}" y="300" width="18" height="36" fill="#1a140c" stroke="#e1b15a" stroke-width="2"/><rect x="${360 + i * 80}" y="360" width="18" height="36" fill="#1a140c" stroke="#e1b15a" stroke-width="2"/>`).join('');
  const engine = `<g data-engine="diesel-v8" class="${v.rotating() ? 'moving-engine' : ''}">
    <path d="M300 250 H760 L790 460 H270 Z" fill="#243028" stroke="#d5e2c8" stroke-width="4"/>
    <rect x="360" y="330" width="340" height="22" rx="6" fill="#111" stroke="#e1b15a" stroke-width="3"/>
    ${injectors}
    ${text(430, 348, 'HP RAIL', 12)}
    ${text(330, 500, '6.6 V8 DIESEL', 16)}
    ${bayDetail('diesel')}
    ${up ? camSensor(700, 250) : ''}
    <rect x="860" y="80" width="34" height="220" rx="8" fill="#1a140c" stroke="#e1b15a" stroke-width="4"/>
    ${[430, 610].map(x => `<circle cx="${x}" cy="230" r="12" fill="#e1b15a"/>`).join('')}
    ${hit('glowRelay', 'Glow relay', `<rect class="outline" x="214" y="208" width="78" height="40" rx="5" fill="#3a2a14" stroke="#e1b15a" stroke-width="2"/>${text(228, 233, 'GLOW RELAY', 11)}`)}
  </g>
  ${hit('coilBody', 'Cylinder 1 injector', `<g transform="${v.coilOut ? 'translate(0,-40)' : ''}"><rect class="outline" x="340" y="292" width="28" height="48" fill="#2a2014" stroke="#e1b15a"/>${text(300, 280, v.coilOut ? 'INJ LIFTED' : 'INJ 1', 11)}</g>`)}
  ${v.coilOut ? hit('plug', 'Cylinder 1 bore', `<circle class="outline" cx="354" cy="360" r="12" fill="${v.plugOut ? '#071016' : '#c7c3a4'}"/>${text(372, 366, 'BORE', 11)}`) : ''}
  ${hit('battery', 'Battery negative clamp', `<rect class="outline" x="140" y="300" width="120" height="80" rx="6" fill="url(#black)" stroke="#c5b48a"/>${text(160, 348, '12V', 16)}`)}
  ${hit('goFuses', 'Focus fuse box', `<rect class="outline" x="150" y="420" width="100" height="40" rx="4" fill="#243038" stroke="#c5b48a"/>${text(150, 480, 'ECM FUSES', 11)}`)}
  ${hit('cover', 'Lower engine access cover', `<rect class="outline" x="400" y="470" width="220" height="34" fill="${v.cover ? 'url(#steel)' : '#071217'}" stroke="#c5b48a"/>${text(430, 492, v.cover ? 'VALLEY COVER' : 'VALLEY OPEN', 11)}`)}
  ${up ? hit('fuelPort', 'High-pressure rail gauge port', `<circle class="outline" cx="640" cy="341" r="14" fill="#3a2a14" stroke="#e1b15a" stroke-width="3"/>${text(600, 380, 'RAIL GAUGE', 11)}`) : ''}
  ${up ? hit('injectorBank', 'Injector line', `<rect class="outline" x="400" y="300" width="20" height="30" fill="transparent" stroke="transparent"/>`) : ''}`;
  const closed = hit('hood', 'Open hood latch', `<path class="outline" d="M160 200 H840 L860 490 H140 Z" fill="${paint}" stroke="#9ab" stroke-width="4"/><rect x="470" y="240" width="80" height="40" fill="#1c2a22" stroke="#d7e6c8"/>${text(360, 430, '6.6 DIESEL', 28)}`);
  const open = hit('hood', 'Lower hood', `<path class="outline" d="M200 200 H800 L820 120 H180 Z" fill="${paint}" stroke="#9ab"/>${text(400, 160, 'HOOD RAISED', 14)}`) + engine + (up ? intakeAt(80, 360, 'INTAKE') : '') + partsShelf(v);
  return `<g data-silhouette="diesel" data-engine="diesel-v8">${shell(paint, up, closed, open)}</g>`;
}

function prius(v, paint) {
  const up = v.hood;
  const locked = !v.ppe || !v.lockedOut;
  const engine = `<g data-engine="hybrid">
    <rect x="180" y="300" width="280" height="120" rx="14" fill="url(#aluminum)" stroke="#d9fff0"/>
    ${text(200, 390, '1.8 I4', 16)}
    ${bayDetail('hybrid')}
    ${up ? camSensor(360, 390) : ''}
    ${hit('isolation', 'HV insulation service point', `<rect class="outline" x="500" y="380" width="150" height="28" rx="6" fill="#102018" stroke="#e07040" stroke-width="2"/>${text(512, 398, 'HV SERVICE', 11)}`)}
    ${hit('inverter', 'Inverter assembly', `<rect class="outline" x="480" y="250" width="200" height="110" rx="10" fill="#102e32" stroke="${locked ? '#e07040' : '#9fe'}" stroke-width="4"/>${text(510, 310, 'INVERTER', 16)}`)}
    ${hit('hvPack', 'HV battery service plug area', `<rect class="outline" x="700" y="400" width="160" height="70" rx="8" fill="#102018" stroke="${locked ? '#e07040' : '#9fe'}" stroke-width="4"/>${text(720, 440, 'HV PACK', 14)}`)}
    <path d="M580 360 H760 V400" fill="none" stroke="#e07040" stroke-width="8"/>
    ${hit('hvCable', 'Orange HV cable', `<path class="outline" d="M560 350 H760" stroke="#e07040" stroke-width="14" fill="none"/>${text(580, 340, locked ? 'HV LOCKED' : 'LOCKOUT OPEN', 12)}`)}
    ${hit('ppe', 'HV gloves and face shield', `<rect class="outline" x="160" y="460" width="120" height="40" rx="8" fill="${v.ppe ? '#245c40' : '#3a2418'}" stroke="#f0d7a4"/>${text(172, 486, v.ppe ? 'PPE ON' : 'PUT PPE ON', 12)}`)}
    ${hit('lockout', 'Service plug lockout', `<rect class="outline" x="300" y="460" width="140" height="40" rx="8" fill="${v.lockedOut ? '#245c40' : '#3a2418'}" stroke="#f0d7a4"/>${text(312, 486, v.lockedOut ? 'LOCKED OUT' : 'SERVICE PLUG', 12)}`)}
    ${text(700, 250, 'NO 12V IN BAY', 10)}
    ${hit('coilBody', 'Cylinder 1 coil', `<g transform="${v.coilOut ? 'translate(0,-28)' : ''}"><rect class="outline" x="200" y="300" width="40" height="22" fill="#241c18" stroke="#e7c8a4"/>${text(200, 292, v.coilOut ? 'COIL LIFTED' : 'COP', 10)}</g>`)}
    ${v.coilOut ? hit('plug', 'Cylinder 1 spark plug', `<circle class="outline" cx="220" cy="336" r="11" fill="${v.plugOut ? '#071016' : '#ddd'}"/>${text(236, 340, 'PLUG', 10)}`) : ''}
    ${hit('goFuses', 'Focus fuse box', `<rect class="outline" x="160" y="240" width="70" height="36" fill="#243038" stroke="#9ab"/>`)}
    ${hit('cover', 'Lower engine access cover', `<rect class="outline" x="200" y="430" width="140" height="24" fill="${v.cover ? 'url(#steel)' : '#071217'}" stroke="#9ab"/>`)}
    ${up ? hit('fuelPort', 'Fuel rail service connection', `<circle class="outline" cx="400" cy="340" r="12" fill="#536666" stroke="#c7dba6"/>${text(416, 344, 'FUEL', 10)}`) : ''}
    ${up ? intakeAt(150, 200) : ''}
    ${text(160, 530, 'ORANGE = HV. PPE AND LOCKOUT BEFORE YOU TOUCH IT.', 11)}
  </g>`;
  const trunk = hit('battery', '12V auxiliary battery in the trunk', `<rect class="outline" x="790" y="500" width="130" height="64" rx="8" fill="url(#black)" stroke="#9fe" stroke-width="3"/>${text(806, 524, 'TRUNK', 11)}${text(806, 544, '12V AUX', 13)}`);
  const closed = hit('hood', 'Open hood latch', `<path class="outline" d="M230 240 Q500 170 770 240 L800 460 Q500 510 200 460Z" fill="${paint}" stroke="#9fe" stroke-width="3"/><circle cx="500" cy="360" r="36" fill="none" stroke="#d9fff0" stroke-width="5"/>${text(400, 430, 'HYBRID', 28)}`) + trunk;
  const open = hit('hood', 'Lower hood', `<path class="outline" d="M240 220 L220 110 Q500 60 780 110 L760 220Z" fill="${paint}" stroke="#9fe"/>${text(400, 150, 'HOOD RAISED', 14)}`) + (up ? engine : '') + trunk + partsShelf(v);
  return `<g data-silhouette="hybrid" data-engine="hybrid">${shell(paint, up, closed, open)}</g>`;
}

function dr650(v, paint) {
  const up = v.hood;
  return `<g data-silhouette="motorcycle" data-engine="single">
    <ellipse cx="480" cy="500" rx="360" ry="28" fill="#081319"/>
    <circle cx="210" cy="430" r="78" fill="url(#tire)" stroke="#1c2a30"/><circle cx="210" cy="430" r="28" fill="#c5ccd0"/>
    <circle cx="790" cy="430" r="78" fill="url(#tire)" stroke="#1c2a30"/><circle cx="790" cy="430" r="28" fill="#c5ccd0"/>
    <path d="M210 430 L360 250 H620 L790 430" fill="none" stroke="#1a120e" stroke-width="16"/>
    <path d="M400 250 L470 160 H600 L650 240" fill="none" stroke="#1a120e" stroke-width="10"/>
    <path d="M430 190 Q520 130 610 190 L590 230 H450 Z" fill="${paint}" stroke="#2a1a12" stroke-width="3"/>
    ${text(500, 200, 'DR650', 16)}
    <ellipse cx="520" cy="340" rx="70" ry="90" fill="url(#steel)" stroke="#e7eef0" stroke-width="3"/>
    ${text(490, 345, 'SINGLE', 12)}
    ${hit('carb', 'Carburetor', `<rect class="outline" x="600" y="300" width="70" height="90" rx="8" fill="#5c5344" stroke="#e6d7a4" stroke-width="3"/>${text(604, 350, 'CARB', 14)}`)}
    ${hit('cdi', 'CDI module', `<rect class="outline" x="300" y="300" width="70" height="50" rx="4" fill="#1a140c" stroke="#e1b15a"/>${text(312, 330, 'CDI', 14)}`)}
    ${hit('stator', 'Stator cover', `<circle class="outline" cx="250" cy="360" r="36" fill="#243038" stroke="#d5dde0" stroke-width="3"/>${text(220, 420, 'STATOR', 11)}`)}
    ${up ? hit('hood', 'Lower the seat', `<path class="outline" d="M500 150 H700 L720 200 H520 Z" fill="${paint}" stroke="#f0d2a4" stroke-width="3"/>${text(540, 180, 'SEAT RAISED', 12)}`) : hit('hood', 'Lift the seat', `<path class="outline" d="M500 188 H710 L690 230 H530 Z" fill="#24180f" stroke="#e7c49a" stroke-width="3"/>${text(540, 214, 'LIFT SEAT', 12)}`)}
    ${hit('battery', 'Battery negative clamp', `<rect class="outline" x="140" y="250" width="80" height="50" rx="4" fill="url(#black)" stroke="#9ab"/>${text(156, 280, '12V', 12)}`)}
    ${hit('coilBody', 'Spark plug cap', `<rect class="outline" x="500" y="250" width="36" height="24" fill="#2a2018" stroke="#e7c8a4"/>${text(480, 246, v.coilOut ? 'CAP OFF' : 'PLUG CAP', 11)}`)}
    ${v.coilOut ? hit('plug', 'Spark plug', `<circle class="outline" cx="518" cy="290" r="10" fill="${v.plugOut ? '#071016' : '#ddd'}"/>`) : ''}
    ${hit('goFuses', 'Focus fuse box', `<rect class="outline" x="340" y="400" width="60" height="28" fill="#243038" stroke="#9ab"/>${text(330, 448, 'MAIN FUSE', 11)}`)}
    ${hit('cover', 'Side cover', `<rect class="outline" x="400" y="400" width="70" height="28" fill="${v.cover ? '#3a2418' : '#071217'}" stroke="#e7c49a"/>`)}
    ${up ? hit('fuelPort', 'Carburetor drain', `<circle class="outline" cx="635" cy="400" r="12" fill="#5c5344" stroke="#e6d7a4"/>${text(600, 430, 'DRAIN', 11)}`) : ''}
    ${up ? intakeAt(680, 250, 'AIRBOX') : ''}
    ${bayDetail('single')}
    ${partsShelf(v)}
    <path d="M640 390 H790" stroke="#c46a32" stroke-width="8"/>
  </g>`;
}

export const bayPins = {
  f150: {'bat+': [230, 270], 'bat-': [200, 300], ground: [360, 500], cmp: [560, 420], injector: [640, 300], coil: [470, 360]},
  civic: {'bat+': [760, 250], 'bat-': [790, 300], ground: [140, 500], cmp: [250, 470], injector: [560, 248], coil: [360, 330]},
  duramax: {'bat+': [170, 320], 'bat-': [140, 380], ground: [220, 540], cmp: [760, 240], injector: [360, 248], coil: [354, 400], glow: [180, 198]},
  prius: {'bat+': [820, 530], 'bat-': [900, 560], ground: [140, 520], cmp: [420, 430], injector: [450, 380], coil: [250, 360], interlock: [520, 220], resolver: [640, 360]},
  dr650: {'bat+': [150, 248], 'bat-': [210, 310], ground: [280, 450], coil: [470, 220], pickup: [220, 360]}
};
