// Pure configuration and state helpers for the 3D service stage.
// Nothing in here touches the DOM or WebGL, so it is covered by node tests.

export const STAGE_VIEWS = ['bay', 'interior', 'under', 'fuses'];

// Every interactive id the 3D stage models. The stage only takes over a view
// when every part and pin the simulator draws for that view is in this set,
// so no interaction is ever lost to the 3D layer.
export const MODELED_PARTS = new Set(['jumpNeg', 'panRetainer', 'bellyPan', 'heatShield', 'harnessClip', 
  'hood', 'cover', 'cmp', 'coilBody', 'plug', 'battery', 'goFuses', 'fuelPort', 'intake', 'fuelFilter',
  'groundStrap', 'map', 'ect', 'glowRelay', 'injectorBank', 'frp', 'rings', 'isolation', 'inverter',
  'hvPack', 'hvCable', 'ppe', 'lockout', 'interlock', 'resolver',
  'obd', 'sensor', 'bolt', 'connector', 'key',
  'fuseCover', 'fuse', 'relay', 'ipm4', 'ipm28', 'ipm31'
]);
export const MODELED_PINS = new Set([
  'bat+', 'bat-', 'ground', 'cmp', 'injector', 'coil', 'map', 'ect', 'glow', 'interlock', 'resolver',
  'ref', 'sig', 'gnd', 'fuseIn', 'fuseOut', 'ipm4a', 'ipm4b', 'ipm28a', 'ipm28b', 'ipm31a', 'ipm31b'
]);

export function idsInMarkup(markup) {
  const parts = new Set(), pins = new Set(), labels = {};
  const re = /data-(part|pin)="([^"]+)"[^>]*?aria-label="([^"]*)"/g;
  for (const m of String(markup || '').matchAll(re)) {
    (m[1] === 'part' ? parts : pins).add(m[2]);
    labels[`${m[1]}:${m[2]}`] = m[3];
  }
  // pins can be drawn without aria-label in the raw markup (added later in the DOM)
  for (const m of String(markup || '').matchAll(/data-pin="([^"]+)"/g)) pins.add(m[1]);
  for (const m of String(markup || '').matchAll(/data-part="([^"]+)"/g)) parts.add(m[1]);
  return {parts, pins, labels};
}

export function stageCovers(view, vehicle, ids) {
  if (!STAGE_VIEWS.includes(view)) return false;
  if (vehicle?.spec?.kind === 'motorcycle') return false;
  for (const id of ids.parts) if (!MODELED_PARTS.has(id)) return false;
  for (const id of ids.pins) if (!MODELED_PINS.has(id)) return false;
  return true;
}

// Body proportions per platform. Units are metres, +z is the front bumper.
export const BODY = {
  'gas-truck': {style: 'truck', length: 5.3, width: 2.02, ride: 0.3, wheel: 0.43, front: 1.62, rear: -1.95, hoodY: 1.3, beltY: 1.32, roofY: 1.95, cabFront: 0.62, cabRear: -1.05},
  'diesel-pickup': {style: 'truck', length: 5.6, width: 2.06, ride: 0.34, wheel: 0.45, front: 1.7, rear: -2.1, hoodY: 1.4, beltY: 1.4, roofY: 2.02, cabFront: 0.6, cabRear: -1.15},
  'gas-sedan': {style: 'sedan', length: 4.6, width: 1.8, ride: 0.18, wheel: 0.33, front: 1.38, rear: -1.32, hoodY: 0.98, beltY: 1.0, roofY: 1.42, cabFront: 0.45, cabRear: -1.1},
  // 2011-2014 full-size RWD sedan proportions: 5.04 m long, 1.90 m wide, 1.48 m tall, 3.05 m wheelbase, long hood.
  'fullsize-sedan': {style: 'sedan', length: 5.04, width: 1.9, ride: 0.17, wheel: 0.36, front: 1.52, rear: -1.53, hoodY: 1.02, beltY: 1.04, roofY: 1.48, cabFront: 0.75, cabRear: -1.2},
  hybrid: {style: 'hatch', length: 4.5, width: 1.76, ride: 0.17, wheel: 0.32, front: 1.36, rear: -1.34, hoodY: 0.96, beltY: 0.98, roofY: 1.48, cabFront: 0.5, cabRear: -1.5}
};
export function bodyFor(vehicle) {
  return BODY[vehicle?.spec?.platform] || BODY['gas-truck'];
}

export const PAINT = {c300: '#2c3036', f150: '#1f3e66', civic: '#7a1d22', duramax: '#4c4f52', prius: '#d9dfe2'};

// Camera presets. dir points from the target to the camera; radius is the
// sphere the framing must contain. view tells the simulator which work area
// the preset belongs to.
export const CAMERA_PRESETS = [
  {id: 'bay', label: 'Bay', view: 'bay', target: [0, 0.9, 0], dir: [0.55, 0.42, 0.72], radius: 3.0},
  {id: 'front34', label: 'Front 3/4', view: 'bay', target: [0, 0.9, 0.4], dir: [0.7, 0.3, 0.65], radius: 2.8},
  {id: 'rear34', label: 'Rear 3/4', view: 'bay', target: [0, 0.9, -0.4], dir: [-0.7, 0.3, -0.65], radius: 2.8},
  {id: 'left', label: 'Left side', view: 'bay', target: [0, 0.85, 0], dir: [-1, 0.16, 0.02], radius: 2.8},
  {id: 'right', label: 'Right side', view: 'bay', target: [0, 0.85, 0], dir: [1, 0.16, 0.02], radius: 2.8},
  {id: 'top', label: 'Top', view: 'bay', target: [0, 0.8, 0], dir: [0.02, 1, 0.08], radius: 2.9},
  {id: 'driver', label: 'Driver', view: 'interior', target: 'dash', dir: [-0.12, 0.34, -1], dist: 0.9},
  {id: 'interior', label: 'Interior', view: 'interior', target: 'dlc', dir: [0.5, 0.42, -0.75], dist: 0.46},
  {id: 'engine', label: 'Engine', view: 'bay', target: 'engine', dir: [0.22, 0.9, 0.75], radius: 1.15},
  // Chrysler 300 only: from above the cowl looking down and forward so plenum, belt drive, fans and radiator are in frame.
  // engine300: matches the straight-on front reference photo: centered at the bumper, looking down and back into the bay.
  {id: 'engine300', label: 'Engine', view: 'bay', target: [0.0, 0.6, 1.5], dir: [0, 0.62, 0.78], dist: 2.0, distPortrait: 2.9},
  {id: 'fusebox', label: 'Fuse box', view: 'fuses', target: 'ipm', dir: [0.08, 1, 0.38], dist: 0.36},
  {id: 'underbody', label: 'Underbody', view: 'under', target: 'ckp', dir: [-1, 0.12, 0.42], dist: 0.42},
  // 300: car on the lift, looking up at the passenger rear of the block from below (belly pan, heat shield, CKP).
  // Straight up from outboard: the car's length runs across the screen, the pan (then the sensor) fills a phone.
  {id: 'underbody300', label: 'Underbody', view: 'under', target: 'ckp', dir: [-0.45, -0.89, 0.02], dist: 0.95, distPortrait: 1.0},
  {id: 'underbody300near', label: 'Underbody', view: 'under', target: 'ckp', dir: [-0.45, -0.89, 0.02], dist: 0.5, distPortrait: 0.52}
];
export const VIEW_DEFAULT_PRESET = {bay: 'engine', interior: 'interior', under: 'underbody', fuses: 'fusebox'};
export function presetById(id) {
  return CAMERA_PRESETS.find(p => p.id === id) || CAMERA_PRESETS[0];
}
export function presetForView(view, current) {
  const now = presetById(current);
  if (current && now.view === view) return now.id;
  return VIEW_DEFAULT_PRESET[view] || 'bay';
}

// Camera distance that keeps a sphere of `radius` fully in frame for a
// vertical field of view (degrees) and aspect ratio.
export function fitDistance(radius, fovDeg, aspect) {
  const v = (fovDeg * Math.PI) / 180;
  const h = 2 * Math.atan(Math.tan(v / 2) * Math.max(aspect, 0.1));
  const limit = Math.min(v, h);
  return radius / Math.sin(limit / 2);
}

// Status chips shown over the stage. Every value comes from the simulator.
export function statusChips(v, extra = {}) {
  const bike = v?.spec?.kind === 'motorcycle';
  const chips = [];
  chips.push({id: 'dlc', label: v?.obd ? (bike ? 'Tach lead on' : 'Scan cable seated') : (bike ? 'Tach lead off' : 'DLC open'), on: Boolean(v?.obd)});
  const ckp = v?.connectors?.ckp;
  if (ckp) chips.push({id: 'ckp', label: ckp.connected ? 'Sensor connector seated' : 'Sensor connector unplugged', on: ckp.connected, warn: !ckp.connected});
  const sensor = v?.components?.ckp;
  if (sensor && !sensor.installed) chips.push({id: 'sensor', label: 'Crank sensor removed', warn: true});
  chips.push({id: 'shield', label: v?.cover ? 'Shield installed' : 'Shield removed', on: !v?.cover, warn: false});
  chips.push({id: 'hood', label: v?.hood ? (bike ? 'Seat raised' : 'Hood raised') : (bike ? 'Seat down' : 'Hood closed'), on: Boolean(v?.hood)});
  chips.push({id: 'lift', label: v?.lifted ? 'Lift raised' : 'Lift lowered', on: Boolean(v?.lifted)});
  if (v?.batteryConnected === false) chips.push({id: 'battery', label: 'Battery disconnected', warn: true});
  if (extra.leads) chips.push({id: 'leads', label: extra.leads, on: true});
  return chips;
}

// Tool dock copy. Category and one line of what the tool is for.
export const TOOL_DOCK = {
  hand: ['Hands', 'Access', 'Open latches, unplug connectors, pull parts.'],
  scanner: ['Scan Tool', 'Diagnostics', 'Read DTCs, freeze frame, live data. Clear codes after verification.'],
  scanPro: ['Scan Plus', 'Diagnostics', 'Extended PIDs on top of the basic scan tool.'],
  dvom: ['Digital Multimeter', 'Electrical testing', 'Measure voltage, resistance, continuity and current.'],
  scope: ['Lab Scope', 'Signal testing', 'Capture sensor and actuator waveforms while cranking.'],
  scopePro: ['Lab Scope Pro', 'Signal testing', 'Finer timebase for sync and dropout checks.'],
  light: ['Test Light', 'Electrical testing', 'Confirm basic power and ground under load.'],
  fuel: ['Fuel Pressure Gauge', 'Fuel system', 'Connect to the rail service port, key on.'],
  transducer: ['Pressure Transducer', 'Fuel system', 'Electronic pressure reading on the scope.'],
  railGauge: ['Rail Pressure Gauge', 'Fuel system', 'High-pressure rail reading.'],
  compression: ['Compression Tester', 'Mechanical', 'Plug out, fuel relay out, crank and read peak.'],
  spark: ['Spark Tester', 'Ignition', 'Inline tester on a lifted coil with a ground clip.'],
  socket8: ['8 mm Socket', 'Fasteners', 'Sensor retaining bolt. Each tap is one ratchet turn.'],
  wrench10: ['10 mm Wrench', 'Fasteners', 'Battery terminal clamp.'],
  torque: ['Torque Wrench', 'Fasteners', 'Click-type, 10 mm socket. 300 CKP bolt: 12 Nm (9 ft-lb).'],
  socket16: ['16 mm Plug Socket', 'Fasteners', 'Spark plug removal and install.'],
  replacement: ['Parts Tray', 'Repair', 'Fit the replacement part to an empty bore.'],
  smoke: ['Smoke Machine', 'Leak testing', 'Find intake and vacuum leaks.'],
  lift: ['Two-Post Lift', 'Shop', 'Raise the vehicle to reach the underbody.'],
  hvTester: ['HV Insulation Tester', 'High voltage', 'Megohm test on orange cables. PPE first.']
};
export function dockEntry(id, fallbackName = id, fallbackSub = '') {
  const e = TOOL_DOCK[id];
  return e ? {name: e[0], category: e[1], detail: e[2]} : {name: fallbackName, category: fallbackSub, detail: ''};
}

// Step-by-step connection guide for the active tool. Each step is checked
// against live simulator state, so it can never get ahead of the vehicle.
export function connectionSequence(tool, s) {
  const bike = s.kind === 'motorcycle';
  if (tool === 'scanner' || tool === 'scanPro') {
    if (s.noEcm) return {title: 'Tach-lead session', steps: [
      {text: 'Connect the tach lead in the cockpit', done: s.obd},
      {text: 'Crank or start the engine', done: s.rotating},
      {text: 'Read RPM on LIVE', done: s.page === 'live' && s.rotating}
    ]};
    const link = s.obd && s.powered;
    return {title: 'Scan-tool session', steps: [
      {text: bike ? 'Connect the tach lead' : 'Connect DLC cable · tool powers from pin 16', done: s.obd},
      {text: 'Ignition ON · engine off', done: s.powered},
      {text: 'Establish link with the PCM', done: link},
      {text: 'Read DTCs and freeze frame', done: link && s.scanned},
      {text: 'Watch LIVE data while cranking', done: link && s.page === 'live' && s.rotating}
    ]};
  }
  if (tool === 'dvom' || tool === 'light' || tool === 'scope' || tool === 'scopePro') {
    const name = tool === 'light' ? 'Test-light check' : tool === 'dvom' ? 'Meter check' : 'Scope capture';
    return {title: name, steps: [
      {text: tool === 'dvom' ? `Mode: ${s.modeLabel || 'DC volts'}` : 'Select channel scale', done: true},
      {text: 'Black lead on a known-good ground', done: Boolean(s.black)},
      {text: 'Red lead on the test point', done: Boolean(s.red)},
      {text: tool === 'scope' || tool === 'scopePro' ? 'Crank and read the trace' : 'Read the value · note it', done: Boolean(s.red && s.black)}
    ]};
  }
  if (tool === 'socket8') return {title: 'Sensor removal', steps: [
    {text: 'Key OFF', done: !s.powered},
    {text: 'Unplug the sensor connector', done: s.ckpConnected === false},
    {text: 'Loosen the retaining bolt (3 turns)', done: s.bolt === 0},
    {text: 'Pull the sensor by hand', done: s.sensorInstalled === false}
  ]};
  return null;
}

// Swappable vehicle asset slot. Local files under app/dev-assets/ are
// gitignored; the manifest is optional. Shipping builds use the code-built shell.
export const DEV_ASSET_MANIFEST = '/dev-assets/manifest.json';
export function normalizeAssetManifest(raw) {
  const out = {interior: null, exterior: null};
  if (!raw || typeof raw !== 'object') return out;
  for (const slot of ['interior', 'exterior']) {
    const item = raw[slot];
    if (!item || typeof item.url !== 'string') continue;
    if (!/^\/dev-assets\/[\w.\-/]+\.(glb|gltf)$/i.test(item.url) || item.url.includes('..')) continue;
    const num = (x, d) => (Number.isFinite(Number(x)) ? Number(x) : d);
    const vec = (a, d) => (Array.isArray(a) && a.length === 3 ? a.map((x, i) => num(x, d[i])) : d);
    out[slot] = {
      url: item.url,
      label: String(item.label || 'Development vehicle asset').slice(0, 60),
      license: String(item.license || 'unlicensed'),
      scale: num(item.scale, 1),
      position: vec(item.position, [0, 0, 0]),
      rotation: vec(item.rotation, [0, 0, 0])
    };
  }
  return out;
}
export function assetBadge(manifest) {
  const any = manifest?.interior || manifest?.exterior;
  if (!any) return null;
  return /^(cc0|cc-by|owned|original)/i.test(any.license) ? null : 'DEV VISUAL ASSET — NOT FOR RELEASE';
}
