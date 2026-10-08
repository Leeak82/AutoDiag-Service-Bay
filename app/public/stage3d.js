// AutoDiag 3D service stage. Procedural geometry with optional CAD GLB parts.
// The vehicle body and interior are a swappable slot (see stageConfig.js);
// every interactive part, connector, pin and probe point is modeled here and
// driven by the simulator state passed to sync(). CAD meshes under
// /assets/parts/ replace matching visuals when they load; procedural stays as fallback.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {bodyFor, PAINT, presetById, fitDistance, normalizeAssetManifest, DEV_ASSET_MANIFEST, assetBadge} from './stageConfig.js';

const ACCENT = new THREE.Color('#4fa3ff');
const FAMILY = {c300: 'v6', f150: 'v6', civic: 'i4', duramax: 'diesel', prius: 'hybrid'};

// Phone-friendly original CAD exports (mm). Scale 0.001 → stage meters.
const CAD_PARTS = {
  connector: {url: '/assets/parts/c101_connector.glb', scale: 0.001},
  sensor: {url: '/assets/parts/ckp_sensor.glb', scale: 0.001},
  battery: {url: '/assets/parts/battery.glb', scale: 0.001},
  goFuses: {url: '/assets/parts/fuse_box.glb', scale: 0.001},
  engineTop: {url: '/assets/parts/v6_engine_top.glb', scale: 0.001},
  pentastarTop: {url: '/assets/parts/pentastar_top.glb', scale: 0.001},
  strutTower: {url: '/assets/parts/strut_tower.glb', scale: 0.001},
  radSupport: {url: '/assets/parts/rad_support.glb', scale: 0.001},
  // Blender-modeled Chrysler 300 front end + bay shell (blender/c300_front.py). Nodes: shell300, hood300.
  c300Front: {url: '/assets/parts/c300_front.glb', scale: 1, only: 'c300'},
  // Blender-modeled 3.6 Pentastar-style bay dressing (blender/c300_bay.py). Node: bay300. Non-interactive.
  c300Bay: {url: '/assets/parts/c300_bay.glb', scale: 1, only: 'c300'},
  // Blender belly pan section under the 300 CKP (blender/c300_bellypan.py). Retainers stay procedural.
  c300Pan: {url: '/assets/parts/c300_bellypan.glb', scale: 1, only: 'c300'}
};
const cadCache = new Map();
function cadClone(key) {
  const proto = cadCache.get(key);
  if (!proto) return null;
  const g = proto.clone(true);
  g.traverse(n => {
    if (!n.isMesh) return;
    n.castShadow = true; n.receiveShadow = true;
    if (n.material) n.material = n.material.clone();
  });
  return g;
}

function std(color, roughness = 0.5, metalness = 0.1, extra = {}) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
}
function rbox(w, h, d, r, material, seg = 3) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.max(0.001, Math.min(r, w / 2, h / 2, d / 2))), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, material, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function tube(points, radius, material, seg = 32) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, radius, 10, false), material);
  m.castShadow = true;
  return m;
}
function at(obj, x, y, z, rx = 0, ry = 0, rz = 0) {
  obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz);
  return obj;
}
function labelTexture(lines, {w = 256, h = 128, bg = '#15191c', fg = '#e8eef0', size = 30} = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => { g.font = `${i ? 400 : 700} ${i ? size * 0.62 : size}px Inter, Arial, sans-serif`; g.fillText(t, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
function decal(tex, w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: tex, roughness: 0.6, metalness: 0}));
}
function sideProfile(b, top) {
  const s = new THREE.Shape();
  const L = b.length / 2, y0 = b.ride + 0.12, r = b.wheel + 0.06;
  s.moveTo(-L + 0.05, y0);
  for (const z of [b.rear, b.front]) {
    s.lineTo(z - r, y0);
    s.absarc(z, b.ride + b.wheel - 0.02, r, Math.PI, 0, true);
  }
  s.lineTo(L - 0.12, y0);
  s.quadraticCurveTo(L, y0, L, y0 + 0.15);
  s.lineTo(L, top - 0.1);
  s.quadraticCurveTo(L, top, L - 0.14, top);
  s.lineTo(-L + 0.1, top);
  s.quadraticCurveTo(-L, top, -L, top - 0.1);
  s.lineTo(-L, y0 + 0.1);
  s.quadraticCurveTo(-L, y0, -L + 0.05, y0);
  return s;
}
function extrudeSide(shape, depth, material) {
  const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 24});
  g.rotateY(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cabProfile(b) {
  const s = new THREE.Shape();
  const f = b.cabFront, r = b.cabRear, y0 = b.beltY - 0.02, y1 = b.roofY;
  const slope = b.style === 'truck' ? 0.56 : 0.62;
  s.moveTo(r, y0);
  s.lineTo(f, y0);
  s.lineTo(f - slope, y1 - 0.04);
  s.quadraticCurveTo(f - slope - 0.08, y1, f - slope - 0.18, y1);
  const back = b.style === 'truck' ? r + 0.04 : b.style === 'hatch' ? r + 0.28 : r + 0.5;
  s.lineTo(back + 0.12, y1);
  s.quadraticCurveTo(back, y1, back - 0.02, y1 - 0.06);
  s.lineTo(r, y0);
  return s;
}
function tire(radius, width) {
  const pts = [];
  const r0 = radius * 0.64;
  pts.push(new THREE.Vector2(r0, -width / 2));
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI / 2 + (i / 12) * Math.PI;
    pts.push(new THREE.Vector2(radius - 0.05 + Math.cos(a) * 0.05, Math.sin(a) * width / 2));
  }
  pts.push(new THREE.Vector2(r0, width / 2));
  const g = new THREE.LatheGeometry(pts, 40);
  g.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(g, std('#141617', 0.86, 0.02)); m.castShadow = true;
  const rub = std('#0b0c0d', 0.95, 0);
  for (const f of [-0.28, 0, 0.28]) { const gr = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.003, 0.007, 6, 64), rub); gr.rotation.y = Math.PI / 2; gr.position.x = f * width; m.add(gr); }
  for (let i = 0; i < 36; i++) { const lug = new THREE.Mesh(new THREE.BoxGeometry(width * 0.8, 0.012, 0.04), rub); const a = (i / 36) * Math.PI * 2; lug.position.set(0, Math.cos(a) * (radius + 0.002), Math.sin(a) * (radius + 0.002)); lug.rotation.x = -a; m.add(lug); }
  return m;
}
function wheel(b, side) {
  const g = new THREE.Group();
  const w = b.style === 'truck' ? 0.3 : 0.23;
  g.add(tire(b.wheel, w));
  const rimMat = std('#b9c0c4', 0.28, 0.9);
  const rim = cyl(b.wheel * 0.6, b.wheel * 0.6, w * 0.7, std('#2a2e31', 0.4, 0.7), 32);
  rim.rotation.z = Math.PI / 2; g.add(rim);
  for (let i = 0; i < 6; i++) {
    const spoke = rbox(0.02, b.wheel * 1.05, 0.06, 0.01, rimMat);
    spoke.position.x = side * w * 0.36; spoke.rotation.x = (i / 6) * Math.PI; g.add(spoke);
  }
  const hub = cyl(0.07, 0.07, 0.04, rimMat); hub.rotation.z = Math.PI / 2; hub.position.x = side * w * 0.37; g.add(hub);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(b.wheel * 0.6, 0.012, 8, 48), rimMat);
  lip.rotation.y = Math.PI / 2; lip.position.x = side * w * 0.35; g.add(lip);
  const nutMat = std('#d6dbde', 0.2, 1);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const n = cyl(0.012, 0.012, 0.03, nutMat, 6); n.rotation.z = Math.PI / 2; n.position.set(side * w * 0.38, Math.cos(a) * 0.1, Math.sin(a) * 0.1); g.add(n); }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), nutMat); cap.rotation.z = -side * Math.PI / 2; cap.position.x = side * w * 0.38; g.add(cap);
  return g;
}

export function mountStage(wrap, canvas, hooks = {}) {
  const mobile = window.innerWidth <= 800;
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: mobile ? 'low-power' : 'high-performance'});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1218');
  scene.fog = new THREE.Fog('#0c1218', 14, 30);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(42, 1, 0.02, 60);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.12;
  controls.minDistance = 0.12; controls.maxDistance = 12; controls.maxPolarAngle = Math.PI * 0.94;
  controls.zoomSpeed = 0.9; controls.rotateSpeed = 0.7; controls.panSpeed = 0.7; controls.screenSpacePanning = true;

  const hemi = new THREE.HemisphereLight('#cfe0ff', '#2a2a2a', 0.55); scene.add(hemi);
  // Lower engine view only: shop work-light fill from below so the underside reads instead of going to silhouettes.
  const underFill = new THREE.DirectionalLight('#eef2f6', 0.6); underFill.visible = false; scene.add(underFill); scene.add(underFill.target);
  const sun = new THREE.DirectionalLight('#fff3e0', 1.6); sun.position.set(4, 7, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {near: 1, far: 20, left: -5, right: 5, top: 5, bottom: -5});
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const rimLight = new THREE.DirectionalLight('#8fb8ff', 0.7); rimLight.position.set(-5, 3, -4); scene.add(rimLight);
  const work = new THREE.PointLight('#fff1d6', 3.2, 4.5, 1.4); scene.add(work);
  buildShop(scene);

  const state = {
    v: null, ui: {available: {parts: new Set(), pins: new Set()}, view: 'bay', guidance: true, red: null, black: null, attached: null, tool: 'hand'},
    preset: 'engine', hover: null, dirty: true, running: true, tween: null, inset: 0, asset: {interior: null, exterior: null}, badge: null, builtFor: null
  };
  const pickables = [];
  const anchors = new Map();
  const groups = new Map();
  let rig = new THREE.Group(); scene.add(rig);
  let refs = {};

  function register(obj, kind, id, view, anchor = obj) {
    const k = `${kind}:${id}`;
    obj.traverse(n => {
      if (!n.isMesh) return;
      if (n.material && n.material.visible !== false) n.material = n.material.clone();
      n.userData.pick = {kind, id, view};
      pickables.push(n);
    });
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(obj);
    if (!anchors.has(k)) anchors.set(k, []);
    anchors.get(k).push({obj: anchor, view});
    return obj;
  }
  function probePoint(parent, id, view, x, y, z, normal = [0, 1, 0], size = 1) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(size);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...normal).normalize());
    const term = cyl(0.008, 0.008, 0.018, std('#d8b56a', 0.25, 0.95), 12); term.position.y = 0.005; g.add(term);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0035, 8, 32), new THREE.MeshBasicMaterial({color: '#7fd1ff', transparent: true, opacity: 0.9, depthTest: false}));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.012; ring.renderOrder = 10; g.add(ring);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({visible: false}));
    hit.position.y = 0.01; g.add(hit);
    parent.add(g);
    register(g, 'pin', id, view, g);
    g.userData.ring = ring;
    return g;
  }


  // ---- IPM (fuse box) -------------------------------------------------
  const FUSE_COLORS = {5: '#c9a86a', 10: '#c8312a', 15: '#2f62c9', 20: '#e2c62c', 25: '#e9e6dc', 30: '#3f9b4a'};
  const CART_COLORS = {30: '#e46aa0', 40: '#3f9b4a', 50: '#c8312a', 20: '#2f62c9'};
  function miniFuse(amps, blown) {
    const g = new THREE.Group();
    const col = FUSE_COLORS[amps] || '#999';
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.0115, 0.012, 0.0042, 2, 0.0008), std(col, 0.25, 0.0, {transparent: true, opacity: 0.82}));
    body.position.y = 0.006; g.add(body);
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.0125, 0.0035, 0.0048, 2, 0.0009), std(col, 0.4, 0.0));
    cap.position.y = 0.0135; g.add(cap);
    const metal = std('#d9d4c6', 0.25, 0.95);
    for (const sx of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.01, 0.0007), metal); blade.position.set(sx * 0.0034, -0.002, 0); g.add(blade);
      const tp = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.0012, 0.0016), metal); tp.position.set(sx * 0.0034, 0.0155, 0); g.add(tp);
    }
    // fusible element, visible through the housing; a blown fuse has a gap
    const el = std('#e8e2cf', 0.3, 0.9);
    const lw = blown ? 0.0022 : 0.0068;
    for (const sx of blown ? [-1, 1] : [0]) { const e = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.0009, 0.0006), el); e.position.set(sx * 0.0024, 0.0075, 0); g.add(e); }
    if (blown) { const scorch = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.0045), std('#2a1a12', 0.9, 0)); scorch.position.y = 0.0075; g.add(scorch); }
    g.userData.amps = amps;
    return g;
  }
  function cartridgeFuse(amps) {
    const g = new THREE.Group();
    const col = CART_COLORS[amps] || '#999';
    const body = rbox(0.03, 0.017, 0.018, 0.0018, std(col, 0.45, 0.0)); body.position.y = 0.008; g.add(body);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.0008, 0.009), std('#f3efe6', 0.1, 0.0, {transparent: true, opacity: 0.6})); win.position.y = 0.0168; g.add(win);
    const lab = decal(labelTexture([`${amps}`], {w: 96, h: 64, bg: col, fg: '#16181a', size: 40}), 0.012, 0.008); lab.rotation.x = -Math.PI / 2; lab.position.set(-0.008, 0.0171, 0.005); lab.renderOrder = 2; g.add(lab);
    return g;
  }
  function relayCube(label) {
    const g = new THREE.Group();
    g.add(at(rbox(0.028, 0.026, 0.028, 0.002, std('#141618', 0.55, 0.05)), 0, 0.013, 0));
    const lab = decal(labelTexture([label, '12V DC'], {w: 128, h: 128, bg: '#141618', fg: '#c8ced2', size: 26}), 0.022, 0.022); lab.rotation.x = -Math.PI / 2; lab.position.y = 0.0262; g.add(lab);
    return g;
  }
  function fuseNumber(n) {
    const d = decal(labelTexture([String(n)], {w: 64, h: 48, bg: '#1d2023', fg: '#e8eef0', size: 34}), 0.009, 0.0065); d.rotation.x = -Math.PI / 2; return d;
  }
  function buildIpm() {
    const fb = new THREE.Group(); fb.name = 'ipm';
    const pl = std('#0f1011', 0.6, 0.03), plD = std('#08090a', 0.7, 0.02);
    const base = new THREE.Group();
    base.add(at(rbox(0.3, 0.07, 0.21, 0.006, pl), 0, -0.015, 0));
    for (const [w, d, x, z] of [[0.3, 0.008, 0, 0.101], [0.3, 0.008, 0, -0.101], [0.008, 0.21, 0.146, 0], [0.008, 0.21, -0.146, 0]]) base.add(at(rbox(w, 0.03, d, 0.002, pl), x, 0.035, z));
    base.add(at(rbox(0.284, 0.004, 0.194, 0.001, plD), 0, 0.029, 0));
    for (const x of [-0.16, 0.16]) base.add(at(rbox(0.024, 0.01, 0.04, 0.003, pl), x, -0.03, 0.06));
    for (const z of [-0.06, 0.01]) base.add(at(rbox(0.018, 0.05, 0.06, 0.003, std('#33383c', 0.55, 0.05)), 0.158, -0.02, z));
    fb.add(base);
    {  // black hinged lid, propped open behind the box so the fuses and hookups stay reachable (decor, not pickable)
      const lid = new THREE.Group(); lid.add(at(rbox(0.3, 0.012, 0.21, 0.004, pl), 0, 0.006, -0.105)); for (const x of [-0.08, 0, 0.08]) lid.add(at(rbox(0.05, 0.006, 0.17, 0.002, plD), x, 0.014, -0.105));
      lid.position.set(0, 0.05, -0.105); lid.rotation.x = -1.9; lid.name = 'ipmLid'; lid.traverse(o => { o.raycast = () => {}; }); fb.add(lid);
    }
    register(base, 'part', 'goFuses', 'bay');
    const deckY = 0.031;
    const v = state.v || {};
    const blownSet = v.openFuses instanceof Set ? v.openFuses : new Set();
    const job = {'1,2': {id: 'fuse', amps: 15, label: 'F27'}, '0,4': {id: 'ipm28', amps: 25, label: '28'}, '0,6': {id: 'ipm31', amps: 25, label: '31'}};
    const ampsCycle = [10, 15, 20, 5, 10, 25, 15, 20, 10, 30, 5, 15];
    refs.ipmFuses = {};
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
      const x = -0.115 + c * 0.022, z = -0.07 + r * 0.03;
      const spec = job[`${r},${c}`];
      const amps = spec ? spec.amps : ampsCycle[(r * 8 + c) % ampsCycle.length];
      const cav = spec?.id?.startsWith('ipm') ? Number(spec.id.slice(3)) : null;
      const f = miniFuse(amps, spec?.id === 'fuse' ? v.components?.fuse?.condition !== 'healthy' : cav ? blownSet.has(cav) : false);
      at(f, x, deckY + 0.002, z);
      if (spec) {
        fb.add(register(f, 'part', spec.id, 'fuses'));
        const pa = spec.id === 'fuse' ? 'fuseIn' : `${spec.id}a`, pb = spec.id === 'fuse' ? 'fuseOut' : `${spec.id}b`;
        probePoint(f, pa, 'fuses', -0.0034, 0.0162, 0, [0, 1, 0], 0.32);
        probePoint(f, pb, 'fuses', 0.0034, 0.0162, 0, [0, 1, 0], 0.32);
        refs.ipmFuses[spec.id] = {obj: f, home: f.position.clone()};
        const n = fuseNumber(spec.label); n.position.set(x, deckY + 0.0032, z + 0.0095); fb.add(n);
      } else fb.add(f);
    }
    const cartAmps = [30, 40, 50, 40];
    for (let c = 0; c < 4; c++) {
      const f = cartridgeFuse(cartAmps[c]); at(f, -0.1 + c * 0.05, deckY + 0.001, 0.025);
      if (c === 0) {
        fb.add(register(f, 'part', 'ipm4', 'fuses'));
        probePoint(f, 'ipm4a', 'fuses', -0.011, 0.0172, -0.004, [0, 1, 0], 0.32);
        probePoint(f, 'ipm4b', 'fuses', 0.011, 0.0172, -0.004, [0, 1, 0], 0.32);
        refs.ipmFuses.ipm4 = {obj: f, home: f.position.clone()};
        const n = fuseNumber(4); n.position.set(-0.1, deckY + 0.0032, 0.042); fb.add(n);
      } else fb.add(f);
    }
    const relays = [['FP', -0.045, 'relay'], ['ST', 0.0], ['ASD', 0.045], ['RAD', 0.09]];
    for (const [lab, x, id] of relays) {
      const rl = relayCube(lab); at(rl, x, deckY, 0.074);
      if (id) { fb.add(register(rl, 'part', 'relay', 'fuses')); refs.ipmRelay = {obj: rl, home: rl.position.clone()}; } else fb.add(rl);
    }
    const leg = decal(labelTexture(['INTEGRATED POWER MODULE', '4 STARTER 30A · 28 FUEL PUMP 25A · 31 ENGINE MODULE 25A'], {w: 1024, h: 96, bg: '#1d2023', fg: '#aeb8bf', size: 30}), 0.27, 0.025); leg.rotation.x = -Math.PI / 2; leg.position.set(0, deckY + 0.003, -0.093); fb.add(leg);
    // ground stud on the box flange for the black lead
    const stud = at(cyl(0.006, 0.006, 0.012, std('#b9bcbe', 0.3, 0.9), 12), 0.13, 0.056, 0.09); fb.add(stud);
    probePoint(fb, 'bat-', 'fuses', 0.13, 0.063, 0.09, [0, 1, 0], 0.6);
    // removable lid hinged off the rear edge
    const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.05, -0.108); fb.add(lidPivot);
    const lid = new THREE.Group(); lid.position.set(0, 0.017, 0.108); lidPivot.add(lid);
    const lpl = std('#1f2326', 0.55, 0.05);
    lid.add(at(rbox(0.31, 0.008, 0.22, 0.004, lpl), 0, 0.014, 0));
    for (const [w, d, x, z] of [[0.31, 0.006, 0, 0.107], [0.31, 0.006, 0, -0.107], [0.006, 0.22, 0.152, 0], [0.006, 0.22, -0.152, 0]]) lid.add(at(rbox(w, 0.03, d, 0.002, lpl), x, 0.0, z));
    for (let i = 0; i < 5; i++) lid.add(at(rbox(0.004, 0.004, 0.19, 0.0015, std('#2a2f33', 0.5, 0.05)), -0.12 + i * 0.06, 0.019, 0));
    for (const x of [-0.11, 0.11]) lid.add(at(rbox(0.036, 0.024, 0.008, 0.002, std('#2c3135', 0.5, 0.05)), x, -0.002, 0.113));
    const lidLab = decal(labelTexture(['IPM', 'LIFT TABS TO REMOVE'], {w: 256, h: 96, bg: '#202326', fg: '#b4bec4', size: 26}), 0.11, 0.04); lidLab.rotation.x = -Math.PI / 2; lidLab.position.set(0, 0.0365, 0.108 + 0.05); lidPivot.add(lidLab);
    register(lidPivot, 'part', 'fuseCover', 'fuses');
    refs.ipmLid = lidPivot;
    // fuse puller: clipped inside the lid, or in hand when a fuse is pulled
    const pul = new THREE.Group();
    const pm = std('#e8e6df', 0.45, 0.0);
    for (const sx of [-1, 1]) { const arm = at(rbox(0.004, 0.05, 0.007, 0.0012, pm), sx * 0.0065, 0.025, 0, 0, 0, sx * 0.05); pul.add(arm); const jaw = at(rbox(0.0035, 0.006, 0.009, 0.001, pm), sx * 0.0052, -0.002, 0); pul.add(jaw); }
    pul.add(at(rbox(0.017, 0.008, 0.008, 0.002, pm), 0, 0.051, 0));
    fb.add(pul); refs.puller = pul;
    refs.ipmAnchor = new THREE.Object3D(); refs.ipmAnchor.position.set(0, 0.03, 0); fb.add(refs.ipmAnchor);
    return fb;
  }
  function applyIpm(v, ui) {
    if (!refs.ipmLid) return;
    refs.ipmLid.rotation.x = v.fuseCover ? 0 : -1.85;
    const pulled = v.ipmPulled instanceof Set ? v.ipmPulled : new Set();
    let held = null;
    for (const [id, f] of Object.entries(refs.ipmFuses || {})) {
      const out = id === 'fuse' ? v.components?.fuse && !v.components.fuse.installed : pulled.has(Number(id.slice(3)));
      f.obj.position.copy(f.home); f.obj.rotation.set(0, 0, 0);
      if (out) { f.obj.position.y += 0.07; f.obj.position.z += 0.05; f.obj.rotation.x = 1.05; held = f.obj; }
    }
    if (refs.ipmRelay) { const r = refs.ipmRelay; r.obj.position.copy(r.home); if (v.components?.relay && !v.components.relay.installed) { r.obj.position.x -= 0.2; r.obj.position.y -= 0.0; r.obj.position.z += 0.12; } }
    const pul = refs.puller;
    if (held) { pul.position.copy(held.position); pul.position.y += 0.012; pul.rotation.set(held.rotation.x, 0, 0); pul.visible = true; }
    else if (v.fuseCover) pul.visible = false;
    else { pul.position.set(0.118, 0.036, -0.05); pul.rotation.set(Math.PI / 2, 0, 0.3); pul.visible = true; }
  }

  // Swap the procedural front end for the Blender model; procedural pieces stay as fallback if the GLB is missing.
  function applyC300Front(shell, hoodPivot, b, hoodParts) {
    const g = cadClone('c300Front'); if (!g) return false;
    const sh = g.getObjectByName('shell300'), hd = g.getObjectByName('hood300'); if (!sh || !hd) return false;
    for (const c of shell.children) c.visible = false;  // full Blender body replaces the procedural shell
    sh.position.set(0, 0, 0); shell.add(sh);
    for (const m of hoodParts) { if (m.material) { m.material = m.material.clone(); m.material.visible = false; } }
    hd.position.set(0, 0, 0); hoodPivot.add(hd);
    hd.traverse(n => { if (n.isMesh) { n.raycast = () => {}; n.userData.noHover = true; } });
    sh.traverse(n => { if (n.isMesh) n.raycast = () => {}; });
    return true;
  }

  // Replace non-interactive procedural engine dressing with the Blender bay; pickable parts, probes and refs stay.
  function applyC300Bay(eng) {
    const g = cadClone('c300Bay'); if (!g) return false;
    const bay = g.getObjectByName('bay300') || g;
    const keep = new Set([refs.negClamp, refs.fan, refs.bore].filter(Boolean));
    for (const c of [...eng.children]) {
      if (keep.has(c)) continue;
      let live = false; c.traverse(n => { if (n.userData.pick || n.userData.probe || n.userData.noHide) live = true; });
      if (!live && c.isMesh && c.material && !c.material.map) c.visible = false;
      else if (!live && !c.isMesh) { let mapped = false; c.traverse(n => { if (n.material?.map) mapped = true; }); if (!mapped) c.visible = false; }
    }
    if (refs.fan) refs.fan.visible = false;
    bay.position.set(0, 0, 0); eng.add(bay);
    refs.engineCover = bay.getObjectByName('engineCover300') || null; refs.underCover = bay.getObjectByName('underCover300') || null;
    bay.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; let c = false; for (let p = n; p; p = p.parent) if (p === refs.engineCover) c = true; if (!c) n.raycast = () => {}; } });
    if (refs.engineCover) { register(refs.engineCover, 'part', 'engineCover', 'bay'); refs.engineCoverHome = refs.engineCover.position.clone(); }
    return true;
  }

  function buildVehicle(v) {
    pickables.length = 0; anchors.clear(); groups.clear(); refs.engineCover = refs.underCover = refs.tag300 = null;
    const b = bodyFor(v); const id = v?.spec?.id || 'f150'; const fam = FAMILY[id] || 'v6';
    const root = new THREE.Group(); root.name = 'vehicle';
    const shell = new THREE.Group(); shell.name = 'shell'; root.add(shell);
    const paint = new THREE.MeshPhysicalMaterial({color: PAINT[id] || '#2a4466', roughness: 0.3, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08});
    const trim = std('#16191b', 0.6, 0.2);
    const chrome = std('#c9d0d4', 0.15, 1);
    const glass = new THREE.MeshPhysicalMaterial({color: '#0d1820', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.62, clearcoat: 1});
    const W = b.width, L = b.length / 2;
    for (const side of [-1, 1]) {
      const panel = extrudeSide(sideProfile(b, b.beltY), 0.07, paint);
      panel.position.x = side > 0 ? W / 2 : -W / 2 + 0.07;
      panel.name = side < 0 ? 'leftPanel' : 'rightPanel';
      shell.add(panel);
    }
    const fascia = rbox(W, 0.42, 0.22, 0.06, paint); at(fascia, 0, b.ride + 0.38, L - 0.1); shell.add(fascia);
    const grilleH = b.hoodY - b.ride - 0.5;
    const grille = rbox(W * 0.62, grilleH, 0.06, 0.03, std('#0e1113', 0.35, 0.6)); at(grille, 0, b.ride + 0.5 + grilleH / 2, L - 0.02); shell.add(grille);
    for (let i = 0; i < 4; i++) { const bar = rbox(W * 0.6, 0.018, 0.02, 0.008, chrome); at(bar, 0, b.ride + 0.56 + i * grilleH / 4.2, L + 0.012); shell.add(bar); }
    for (const side of [-1, 1]) {
      const lamp = rbox(W * 0.17, 0.12, 0.06, 0.03, std('#dfe9f2', 0.1, 0.3, {emissive: '#cfe3ff', emissiveIntensity: 0.5})); at(lamp, side * W * 0.39, b.hoodY - 0.13, L - 0.03); shell.add(lamp);
      const tail = rbox(0.06, 0.32, 0.1, 0.02, std('#7a0f12', 0.3, 0.2, {emissive: '#5a0000', emissiveIntensity: 0.6})); at(tail, side * (W / 2 - 0.02), b.beltY - 0.25, -L + 0.06); shell.add(tail);
      const mirror = rbox(0.18, 0.12, 0.08, 0.03, paint); at(mirror, side * (W / 2 + 0.08), b.beltY + 0.1, b.cabFront - 0.2); shell.add(mirror);
    }
    const bumper = rbox(W + 0.04, 0.14, 0.16, 0.05, b.style === 'truck' ? chrome : trim); at(bumper, 0, b.ride + 0.2, L - 0.05); shell.add(bumper);
    const rearBumper = bumper.clone(); rearBumper.position.z = -L + 0.05; shell.add(rearBumper);
    // wheel-arch flares, rocker, grille mesh, projector lamps, fog lamps
    const flareMat = b.style === 'truck' ? trim : paint;
    for (const z of [b.front, b.rear]) for (const side of [-1, 1]) {
      const fl = new THREE.Mesh(new THREE.TorusGeometry(b.wheel + 0.1, 0.035, 10, 40, Math.PI), flareMat);
      fl.scale.set(1, 1, 1.8); fl.rotation.y = Math.PI / 2; fl.position.set(side * (W / 2 + 0.01), b.ride + b.wheel - 0.02, z); fl.castShadow = true; shell.add(fl);
      const well = new THREE.Mesh(new THREE.CylinderGeometry(b.wheel + 0.06, b.wheel + 0.06, 0.3, 32, 1, true, -Math.PI / 2, Math.PI), std('#0a0c0d', 0.95, 0, {side: THREE.BackSide}));
      well.rotation.z = Math.PI / 2; well.position.set(side * (W / 2 - 0.14), b.ride + b.wheel - 0.02, z); shell.add(well);
    }
    for (const side of [-1, 1]) {
      const rocker = rbox(0.06, 0.08, b.front - b.rear - 2 * b.wheel - 0.24, 0.03, trim); at(rocker, side * (W / 2 + 0.01), b.ride + 0.17, (b.front + b.rear) / 2); shell.add(rocker);
      const proj = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 10), std('#ffffff', 0.05, 0.2, {emissive: '#e8f2ff', emissiveIntensity: 1.2}));
      proj.position.set(side * W * 0.36, b.hoodY - 0.13, L + 0.005); shell.add(proj);
      const drl = rbox(W * 0.17, 0.014, 0.012, 0.006, std('#ffffff', 0.2, 0, {emissive: '#ffffff', emissiveIntensity: 1.5})); at(drl, side * W * 0.39, b.hoodY - 0.065, L + 0.002); shell.add(drl);
      const fog = cyl(0.035, 0.035, 0.03, std('#f4f0d8', 0.1, 0.2, {emissive: '#fff4c8', emissiveIntensity: 0.4}), 18); at(fog, side * W * 0.36, b.ride + 0.2, L + 0.04, Math.PI / 2); shell.add(fog);
    }
    const meshMat = std('#08090a', 0.5, 0.5);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
      const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 6), meshMat);
      cell.rotation.x = Math.PI / 2; cell.position.set((c - 4 + (r % 2) * 0.5) * W * 0.065, b.ride + 0.6 + r * grilleH / 4.6, L + 0.004); shell.add(cell);
    }
    const bayFront = L - 0.22, bayRear = b.cabFront + 0.02, bayLen = bayFront - bayRear, bayZ = (bayFront + bayRear) / 2;
    const tubMat = std('#1b2024', 0.75, 0.15);
    const floor = rbox(W - 0.16, 0.04, bayLen, 0.01, tubMat); at(floor, 0, b.ride + 0.2, bayZ); shell.add(floor);
    for (const side of [-1, 1]) {
      const inner = rbox(0.04, b.hoodY - b.ride - 0.3, bayLen, 0.01, tubMat); at(inner, side * (W / 2 - 0.3), (b.hoodY + b.ride + 0.26) / 2, bayZ); inner.name = side < 0 ? 'innerL' : 'innerR'; shell.add(inner);
      const shelf = rbox(0.24, 0.03, bayLen, 0.01, tubMat); at(shelf, side * (W / 2 - 0.18), b.hoodY - 0.06, bayZ); shelf.name = side < 0 ? 'shelfL' : 'shelfR'; shell.add(shelf);
      const tower = cyl(0.1, 0.12, 0.2, std('#2a3034', 0.6, 0.4), 24); at(tower, side * (W / 2 - 0.36), b.hoodY - 0.1, bayRear + 0.3); tower.name = side < 0 ? 'towerL' : 'towerR'; shell.add(tower);
    }
    const firewall = rbox(W - 0.14, b.hoodY - b.ride - 0.2, 0.04, 0.01, tubMat); at(firewall, 0, (b.hoodY + b.ride + 0.2) / 2, bayRear); shell.add(firewall);
    const cowl = rbox(W - 0.1, 0.05, 0.22, 0.02, trim); at(cowl, 0, b.hoodY + 0.02, bayRear - 0.08); shell.add(cowl);
    const cab = new THREE.Group(); cab.name = 'cab'; shell.add(cab);
    const cabGlass = extrudeSide(cabProfile(b), W - 0.2, glass); cabGlass.position.x = (W - 0.2) / 2; cabGlass.castShadow = false; cab.add(cabGlass);
    const slope = b.style === 'truck' ? 0.56 : 0.62;
    const roofFront = b.cabFront - slope - 0.18, roofBack = b.style === 'truck' ? b.cabRear + 0.04 : b.style === 'hatch' ? b.cabRear + 0.28 : b.cabRear + 0.5;
    const roof = rbox(W - 0.12, 0.06, roofFront - roofBack + 0.12, 0.03, paint); at(roof, 0, b.roofY + 0.01, (roofFront + roofBack) / 2); cab.add(roof);
    for (const side of [-1, 1]) {
      const aLen = Math.hypot(slope, b.roofY - b.beltY);
      const a = rbox(0.07, aLen, 0.07, 0.02, paint); a.position.set(side * (W / 2 - 0.1), (b.beltY + b.roofY) / 2, b.cabFront - slope / 2 - 0.02); a.rotation.x = -Math.atan2(slope, b.roofY - b.beltY); cab.add(a);
      const pillarB = rbox(0.07, b.roofY - b.beltY, 0.1, 0.02, paint); at(pillarB, side * (W / 2 - 0.1), (b.beltY + b.roofY) / 2, (b.cabFront + b.cabRear) / 2 - 0.1); cab.add(pillarB);
      const handle = rbox(0.03, 0.03, 0.14, 0.012, chrome); at(handle, side * (W / 2 + 0.03), b.beltY - 0.14, b.cabFront - 0.55); cab.add(handle);
    }
    if (b.style === 'truck') {
      const bedLen = b.cabRear + L - 0.1;
      const bedFloor = rbox(W - 0.16, 0.04, bedLen, 0.01, std('#202427', 0.8, 0.2)); at(bedFloor, 0, b.ride + 0.62, (b.cabRear - L) / 2); shell.add(bedFloor);
      const gate = rbox(W - 0.08, b.beltY - b.ride - 0.5, 0.06, 0.02, paint); at(gate, 0, (b.beltY + b.ride + 0.5) / 2, -L + 0.03); shell.add(gate);
      const bulk = rbox(W - 0.1, b.beltY - b.ride - 0.5, 0.05, 0.02, paint); at(bulk, 0, (b.beltY + b.ride + 0.5) / 2, b.cabRear - 0.04); shell.add(bulk);
      for (const side of [-1, 1]) { const rail = rbox(0.1, 0.035, bedLen + 0.04, 0.017, trim); at(rail, side * (W / 2 - 0.03), b.beltY + 0.015, (b.cabRear - L) / 2); shell.add(rail); }
      const gateCap = rbox(W - 0.06, 0.03, 0.08, 0.015, trim); at(gateCap, 0, b.beltY + 0.01, -L + 0.03); shell.add(gateCap);
    } else {
      const deckLen = roofBack + L - 0.04;
      const deck = rbox(W - 0.08, 0.06, deckLen, 0.03, paint); at(deck, 0, b.beltY, (roofBack - L) / 2); shell.add(deck);
    }
    for (const z of [b.front, b.rear]) for (const side of [-1, 1]) {
      const wh = wheel(b, side); at(wh, side * (W / 2 - 0.12), b.ride + b.wheel - 0.02, z); if (z === b.front && side < 0) wh.name = 'wheelLF'; root.add(wh);
    }
    const hoodPivot = new THREE.Group(); at(hoodPivot, 0, b.hoodY, b.cabFront + 0.04);
    const hoodLen = L - b.cabFront - 0.1;
    const hood = rbox(W - 0.1, 0.05, hoodLen, 0.025, paint); at(hood, 0, 0.02, hoodLen / 2); hoodPivot.add(hood);
    const dome = rbox(W * 0.42, 0.04, hoodLen * 0.8, 0.02, paint); at(dome, 0, 0.05, hoodLen * 0.46); hoodPivot.add(dome);
    const latch = rbox(0.12, 0.03, 0.04, 0.01, std('#6f7b80', 0.4, 0.8)); at(latch, 0, -0.02, hoodLen - 0.04); hoodPivot.add(latch);
    root.add(register(hoodPivot, 'part', 'hood', 'bay', latch));
    refs.hood = hoodPivot;
    if (id === 'c300') applyC300Front(shell, hoodPivot, b, [hood, dome, latch]);
    const penta = v?.spec?.id === 'c300';
    const engineY = penta ? b.hoodY - 0.6 : b.ride + 0.52;
    const eng = new THREE.Group(); eng.name = 'engine'; root.add(eng);
    refs.engineAnchor = new THREE.Object3D(); refs.engineAnchor.position.set(0, engineY + 0.22, bayZ - 0.02); root.add(refs.engineAnchor);
    buildEngine(eng, b, fam, engineY, bayZ - 0.05, bayFront, bayRear);
    if (penta) applyC300Bay(eng);
    buildUnder(root, b, engineY, bayZ - 0.05);
    buildInterior(root, b);
    if (fam === 'hybrid') {
      const pack = rbox(0.9, 0.22, 0.5, 0.03, std('#1b2b26', 0.6, 0.3)); at(pack, 0, b.ride + 0.42, b.cabRear + 0.25);
      root.add(register(pack, 'part', 'hvPack', 'bay'));
    }
    return root;
  }


  // Chrysler 300-style bay dressing: CAD strut towers + radiator support, and a 3.6 badge decal on the cover.
  function buildPentastarBay(eng, b, y, z, front, rear) {
    const W = b.width;
    if (cadCache.has('c300Front')) {  // Blender shell already carries towers, rad support, cowl and aprons.
      const tag = decal(labelTexture(['3.6', 'V6 · 24V DOHC'], {w: 256, h: 128, bg: '#0b0c0d', fg: '#9aa3a8', size: 44}), 0.12, 0.06);
      tag.rotation.set(-Math.PI / 2 + 0.25, 0, 0); tag.position.set(0.22, y + 0.419, 1.58); eng.add(tag); refs.tag300 = tag; return;  // 3.6L badge on the cover's driver-front corner, read from the bumper
    }
    for (const s of [-1, 1]) {
      const t = cadClone('strutTower');
      if (t) { t.scale.x *= -s; at(t, s * (W / 2 - 0.25), b.hoodY - 0.07, rear + 0.32); eng.add(t); }
    }
    const rs = cadClone('radSupport');
    if (rs) { at(rs, 0, b.hoodY - 0.07, front + 0.02); eng.add(rs); }
    const tag = decal(labelTexture(['3.6', 'V6 · 24V DOHC'], {w: 256, h: 128, bg: '#0b0c0d', fg: '#9aa3a8', size: 44}), 0.12, 0.06);
    tag.rotation.x = -Math.PI / 2; tag.position.set(0, y + 0.5505, z - 0.03); eng.add(tag);
    // cowl panel and wiper plenum along the windshield base
    eng.add(at(rbox(W - 0.18, 0.05, 0.16, 0.02, std('#0d0e10', 0.75, 0.02)), 0, b.hoodY - 0.04, rear - 0.02));
    // inner fender aprons
    for (const s of [-1, 1]) eng.add(at(rbox(0.03, 0.22, front - rear - 0.1, 0.01, std('#1c1f23', 0.6, 0.2)), s * (W / 2 - 0.12), b.hoodY - 0.16, (front + rear) / 2));
  }

  function buildEngine(eng, b, fam, y, z, front, rear) {
    const W = b.width;
    const alu = std('#a3a9ad', 0.38, 0.85), dark = std('#22272b', 0.55, 0.35), plastic = std('#15181a', 0.55, 0.05), rubber = std('#0f1112', 0.85, 0.02);
    const vee = fam === 'v6' || fam === 'diesel';
    const wide = fam === 'v6' ? 0.78 : fam === 'diesel' ? 0.86 : 0.6, deep = vee ? 0.76 : 0.62;
    const penta = state.v?.spec?.id === 'c300';
    const cadEngine = penta ? cadClone('pentastarTop') : fam === 'v6' ? cadClone('engineTop') : null;
    if (penta) buildPentastarBay(eng, b, y, z, front, rear);
    if (cadEngine) {
      at(cadEngine, 0, y, z); eng.add(cadEngine);
    }
    {
      // Procedural block/front cover/valve covers always render so the bay still reads as an engine under the CAD top.
      const block = rbox(wide, 0.42, deep, 0.05, penta ? std('#3b4044', 0.5, 0.6) : std('#6e7479', 0.45, 0.7)); at(block, 0, y, z); eng.add(block);
    }
    const pan = rbox(wide * 0.8, 0.14, deep * 0.9, 0.03, dark); at(pan, 0, y - 0.27, z); eng.add(pan);
    {
      const frontCover = rbox(wide * 0.9, 0.38, 0.05, 0.03, alu); at(frontCover, 0, y + 0.02, z + deep / 2 + 0.02); eng.add(frontCover);
    }
    const pulleyMat = std('#30363a', 0.4, 0.8);
    for (const [px, py, r] of [[0, -0.12, 0.09], [-0.2, 0.1, 0.06], [0.22, 0.08, 0.055], [0.05, 0.16, 0.04]]) { const p = cyl(r, r, 0.04, pulleyMat, 28); at(p, px, y + py, z + deep / 2 + 0.06, Math.PI / 2); eng.add(p); }
    refs.fan = new THREE.Group(); at(refs.fan, 0, y + 0.02, z + deep / 2 + 0.2);
    for (let i = 0; i < 7; i++) { const arm = new THREE.Group(); arm.rotation.z = (i / 7) * Math.PI * 2; const blade = rbox(0.05, 0.2, 0.012, 0.005, plastic); blade.position.y = 0.11; blade.rotation.y = 0.4; arm.add(blade); refs.fan.add(arm); }
    eng.add(refs.fan);
    const radiator = rbox(W - 0.4, 0.5, 0.06, 0.02, std('#262b2f', 0.6, 0.5)); at(radiator, 0, y + 0.05, front - 0.05); eng.add(radiator);
    const coilMat = std('#1c1f22', 0.45, 0.2);
    refs.coils = [];
    const banks = vee ? [-1, 1] : [0];
    for (const s of banks) {
      if (!(penta && cadEngine)) {
        const vc = rbox(vee ? 0.22 : 0.34, 0.1, deep * 0.92, 0.04, fam === 'diesel' ? std('#2b2f33', 0.5, 0.4) : alu);
        at(vc, s * wide * 0.33, y + 0.27, z, 0, 0, s * -0.45); eng.add(vc);
      }
      const n = fam === 'v6' ? 3 : 4;
      for (let i = 0; i < n; i++) {
        const cz = z + deep * 0.35 - i * (deep * 0.7) / (n - 1);
        const coil = new THREE.Group();
        const body = cyl(0.026, 0.026, 0.11, coilMat, 14); body.position.y = 0.055; coil.add(body);
        const head = rbox(0.07, 0.045, 0.05, 0.012, coilMat); head.position.y = 0.125; coil.add(head);
        const cp = rbox(0.035, 0.03, 0.03, 0.008, std('#3a3f44', 0.5, 0.2)); cp.position.set(0.045, 0.125, 0); coil.add(cp);
        at(coil, s * wide * 0.36, y + 0.3, cz, 0, 0, s * -0.45);
        // Keep interactive coil1 always; hide extras when CAD engine top already has packs.
        if (!cadEngine || (s === banks[0] && i === 0)) { eng.add(coil); }
        refs.coils.push(coil);
      }
    }
    const coil1 = refs.coils[0];
    refs.coil1Home = coil1.position.clone(); refs.coil1Rot = coil1.rotation.z;
    eng.remove(coil1); eng.add(register(coil1, 'part', 'coilBody', 'bay'));
    probePoint(coil1, 'coil', 'bay', 0.068, 0.13, 0, [1, 0.4, 0]);
    const plug = new THREE.Group();
    const ceramic = cyl(0.009, 0.009, 0.07, std('#f1f0ea', 0.3, 0.05), 12); ceramic.position.y = 0.05; plug.add(ceramic);
    const hex = cyl(0.016, 0.016, 0.022, std('#c8ccd0', 0.25, 0.95), 6); plug.add(hex);
    at(plug, refs.coil1Home.x, y + 0.29, refs.coil1Home.z);
    eng.add(register(plug, 'part', 'plug', 'bay')); refs.plug = plug; refs.plugHome = plug.position.clone();
    const bore = new THREE.Group(); const boreRing = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 8, 20), std('#2c3034', 0.4, 0.8)); boreRing.rotation.x = Math.PI / 2; bore.add(boreRing);
    bore.add(cyl(0.014, 0.014, 0.004, std('#050505', 1, 0), 16));
    at(bore, refs.coil1Home.x, y + 0.29, refs.coil1Home.z); eng.add(register(bore, 'part', 'rings', 'bay')); refs.bore = bore;
    if (!cadEngine) {
      const plenum = rbox(fam === 'v6' ? 0.36 : 0.4, 0.12, deep * 0.8, 0.05, fam === 'diesel' ? dark : std('#2e3338', 0.5, 0.5)); at(plenum, 0, y + 0.38, z - 0.02); eng.add(plenum);
      const logo = decal(labelTexture([fam === 'diesel' ? 'DURAMAX 6.6' : fam === 'hybrid' ? 'HYBRID 1.8' : fam === 'i4' ? '1.5 TURBO' : '3.5 V6'], {w: 256, h: 64, bg: '#2e3338', fg: '#c9d1d6', size: 30}), 0.24, 0.06);
      logo.rotation.x = -Math.PI / 2; logo.position.set(0, y + 0.442, z - 0.02); eng.add(logo);
      const tb = cyl(0.05, 0.05, 0.08, alu, 24); at(tb, 0, y + 0.38, z + deep * 0.42, Math.PI / 2); eng.add(tb);
    }
    const airbox = rbox(0.32, 0.22, 0.34, 0.04, plastic); at(airbox, penta ? -W / 2 + 0.42 : W / 2 - 0.5, y + 0.2, front - (penta ? 0.32 : 0.3)); eng.add(airbox);
    eng.add(register(tube(penta ? [[0.04, y + 0.38, 1.9], [0.12, y + 0.33, 2.02], [0.24, y + 0.3, 2.06], [0.32, y + 0.27, 2.02]] : [[W / 2 - 0.5, y + 0.32, front - 0.42], [W / 2 - 0.5, y + 0.42, z + deep * 0.62], [0.06, y + 0.4, z + deep * 0.5]], 0.045, rubber), 'part', 'intake', 'bay'));
    const railX = -wide * 0.2;
    const rail = cyl(0.012, 0.012, deep * 0.8, std('#8c939a', 0.3, 0.9), 12); at(rail, railX, y + 0.33, z, Math.PI / 2); eng.add(rail);
    const port = new THREE.Group(); const stem = cyl(0.008, 0.008, 0.035, std('#b8bec4', 0.3, 0.95), 10); stem.position.y = 0.017; port.add(stem);
    const cap = cyl(0.012, 0.012, 0.018, std('#3e8e4a', 0.5, 0.1), 14); cap.position.y = 0.04; port.add(cap);
    at(port, railX, y + 0.34, z + deep * 0.36); eng.add(register(port, 'part', 'fuelPort', 'bay')); refs.fuelCap = cap;
    const inj = rbox(0.03, 0.03, 0.04, 0.008, std('#3a3f44', 0.5, 0.2)); at(inj, railX - 0.035, y + 0.32, z + deep * 0.2); eng.add(inj);
    probePoint(eng, 'injector', 'bay', railX - 0.055, y + 0.325, z + deep * 0.2, [-1, 0.6, 0]);
    const cmp = new THREE.Group(); const cmpBody = cyl(0.018, 0.018, 0.05, std('#24292d', 0.5, 0.3), 14); cmpBody.rotation.x = Math.PI / 2; cmp.add(cmpBody);
    const cmpConn = rbox(0.035, 0.03, 0.03, 0.008, std('#4a4f55', 0.5, 0.2)); cmpConn.position.set(0, 0.03, 0.01); cmp.add(cmpConn);
    at(cmp, wide * 0.3, y + 0.24, z + deep / 2 + 0.01); eng.add(register(cmp, 'part', fam === 'v6' || !vee ? 'cmp' : 'cmp', 'bay'));
    probePoint(eng, 'cmp', 'bay', wide * 0.3, y + 0.285, z + deep / 2 + 0.02, [0.3, 1, 0.3]);
    if (fam === 'i4' || fam === 'hybrid') {
      const ect = rbox(0.03, 0.03, 0.04, 0.008, std('#c9a640', 0.4, 0.2)); at(ect, -wide * 0.32, y + 0.2, z + deep / 2 - 0.04); eng.add(register(ect, 'part', 'ect', 'bay'));
      probePoint(eng, 'ect', 'bay', -wide * 0.32, y + 0.225, z + deep / 2 - 0.04);
    }
    if (fam === 'i4') {
      const map = rbox(0.05, 0.03, 0.04, 0.01, std('#2a2f33', 0.5, 0.3)); at(map, 0.12, y + 0.455, z + 0.12); eng.add(register(map, 'part', 'map', 'bay'));
      probePoint(eng, 'map', 'bay', 0.12, y + 0.475, z + 0.12);
    }
    if (fam === 'diesel') {
      eng.add(register(at(rbox(0.12, 0.08, deep * 0.8, 0.02, std('#3a3f44', 0.5, 0.5)), -wide * 0.45, y + 0.2, z), 'part', 'injectorBank', 'bay'));
      eng.add(register(at(cyl(0.016, 0.016, 0.05, std('#5b6168', 0.4, 0.8), 12), -wide * 0.45, y + 0.26, z - deep * 0.42, Math.PI / 2), 'part', 'frp', 'bay'));
      eng.add(register(at(rbox(0.07, 0.06, 0.05, 0.01, std('#1d2a3a', 0.5, 0.2)), -W / 2 + 0.6, y + 0.22, front - 0.32), 'part', 'glowRelay', 'bay'));
      probePoint(eng, 'glow', 'bay', -W / 2 + 0.6, y + 0.255, front - 0.32);
      eng.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.04, 12, 24), std('#6b6560', 0.4, 0.8)), wide * 0.45, y + 0.2, z - 0.1, 0, Math.PI / 2, 0));
    }
    if (fam === 'hybrid') {
      const orange = std('#e8762c', 0.45, 0.1);
      eng.add(register(at(rbox(0.42, 0.2, 0.32, 0.03, std('#2a3236', 0.45, 0.6)), W / 2 - 0.42, y + 0.34, z + 0.05), 'part', 'inverter', 'bay'));
      const warn = decal(labelTexture(['HIGH VOLTAGE'], {w: 256, h: 64, bg: '#e8a32c', fg: '#111', size: 26}), 0.2, 0.05); warn.rotation.x = -Math.PI / 2; warn.position.set(W / 2 - 0.42, y + 0.442, z + 0.05); eng.add(warn);
      eng.add(register(tube([[W / 2 - 0.42, y + 0.26, z - 0.1], [W / 2 - 0.3, y + 0.05, z - 0.3], [0.2, y - 0.2, rear - 0.1]], 0.025, orange), 'part', 'hvCable', 'bay'));
      eng.add(register(at(rbox(0.08, 0.04, 0.05, 0.01, orange), W / 2 - 0.66, y + 0.32, z - 0.05), 'part', 'isolation', 'bay'));
      probePoint(eng, 'interlock', 'bay', W / 2 - 0.3, y + 0.445, z + 0.15);
      probePoint(eng, 'resolver', 'bay', W / 2 - 0.55, y + 0.445, z - 0.06);
      eng.add(register(at(rbox(0.16, 0.05, 0.12, 0.02, std('#d9b23a', 0.6, 0.05)), -W / 2 + 0.22, b.hoodY + 0.03, front - 0.15), 'part', 'ppe', 'bay'));
      eng.add(register(at(rbox(0.06, 0.05, 0.06, 0.015, orange), -W / 2 + 0.25, b.hoodY + 0.03, rear + 0.12), 'part', 'lockout', 'bay'));
    }
    const booster = cyl(0.13, 0.13, 0.1, std('#1e2226', 0.5, 0.5), 32); at(booster, -W / 2 + 0.52, y + 0.12, rear + 0.08, Math.PI / 2); eng.add(booster);
    eng.add(at(rbox(0.1, 0.07, 0.14, 0.02, alu), -W / 2 + 0.52, y + 0.12, rear + 0.2));
    eng.add(at(rbox(0.07, 0.06, 0.06, 0.02, std('#d9cf9c', 0.3, 0.05, {transparent: true, opacity: 0.85})), -W / 2 + 0.52, y + 0.18, rear + 0.2));
    const tank = rbox(0.14, 0.16, 0.2, 0.04, std('#e3e1d6', 0.35, 0.02, {transparent: true, opacity: 0.85})); at(tank, W / 2 - 0.46, y + 0.24, front - 0.7); eng.add(tank);
    eng.add(at(cyl(0.025, 0.025, 0.02, std('#e0a03a', 0.5, 0.1), 16), W / 2 - 0.46, y + 0.33, front - 0.7));
    const alt = cyl(0.07, 0.07, 0.12, alu, 24); at(alt, -0.22, y + 0.1, z + deep / 2 - 0.02, 0, 0, Math.PI / 2); eng.add(alt);
    const ac = cyl(0.06, 0.06, 0.14, std('#4d545a', 0.4, 0.8), 24); at(ac, 0.24, y - 0.12, z + deep / 2 - 0.02, 0, 0, Math.PI / 2); eng.add(ac);
    eng.add(tube([[0.1, y + 0.2, z + deep / 2], [0.2, y + 0.25, front - 0.2], [0.3, y + 0.25, front - 0.08]], 0.022, rubber));
    eng.add(tube([[-0.1, y - 0.18, z + deep / 2], [-0.25, y - 0.2, front - 0.2], [-0.35, y - 0.15, front - 0.08]], 0.022, rubber));
    for (const s of [-1, 1]) eng.add(tube([[s * wide * 0.5, y - 0.02, z + 0.1], [s * (wide * 0.5 + 0.05), y - 0.22, z - 0.1], [s * 0.12, y - 0.36, z - deep / 2 - 0.4]], 0.03, std('#5d5753', 0.5, 0.7)));
    // battery, posts, clamps (CAD GLB when available)
    if (penta) {
      // 2011-14 300: battery lives in the trunk; the bay has remote jump posts beside the IPM (owner's manual).
      // The 'battery' part and bat+/bat- probes become the + post (red cap) and the - body stud.
      const JP = [-0.6, y + 0.3, 1.86], JN = [-0.62, y + 0.3, 1.34];  // LHD: passenger (right) side = -x
      const post = new THREE.Group();
      post.add(at(cyl(0.012, 0.014, 0.04, std('#b9a77a', 0.3, 0.9), 14), 0, 0.01, 0));
      const cap = rbox(0.05, 0.035, 0.06, 0.012, std('#c4231b', 0.45, 0.05)); cap.position.set(0, 0.03, -0.045); cap.rotation.x = 1.0; post.add(cap);  // red cap flipped open toward the cowl so the + post is reachable
      at(post, ...JP); eng.add(register(post, 'part', 'battery', 'bay', cap));
      eng.add(at(cyl(0.011, 0.011, 0.04, std('#c8ccd0', 0.3, 0.9), 8), ...JN));
      const clamp = rbox(0.04, 0.02, 0.045, 0.008, std('#8d8f91', 0.3, 0.9)); at(clamp, JN[0], JN[1] + 0.02, JN[2]); eng.add(register(clamp, 'part', 'jumpNeg', 'bay')); refs.negClamp = clamp; refs.negClampHome = clamp.position.clone();  // 300: battery negative is undone here (factory step 1)
      probePoint(eng, 'bat+', 'bay', JP[0], JP[1] + 0.035, JP[2] - 0.01, [0, 1, 0.3]);
      probePoint(eng, 'bat-', 'bay', JN[0], JN[1] + 0.03, JN[2], [0, 1, 0.3]);
    } else {
      const bx = penta ? W / 2 - 0.45 : -W / 2 + 0.52, bz = front - 0.42, by = y + 0.06;  // passenger front corner (300 layout: IPM + airbox own the driver side)
      const bat = new THREE.Group();
      const cadBat = cadClone('battery');
      let batAnchor = bat;
      if (cadBat) {
        bat.add(cadBat); batAnchor = cadBat;
      } else {
        bat.add(rbox(0.3, 0.22, 0.18, 0.02, std('#1b1e21', 0.55, 0.1)));
        const lid = rbox(0.31, 0.03, 0.19, 0.01, std('#2c3034', 0.5, 0.1)); lid.position.y = 0.12; bat.add(lid);
        const lab = decal(labelTexture(['AUTODIAG', '12V · 760 CCA'], {w: 256, h: 128, bg: '#1b1e21', fg: '#c9d1d6', size: 34}), 0.22, 0.1); lab.position.set(0, 0, 0.0905); bat.add(lab);
        batAnchor = lid;
        const postMat = std('#b9a77a', 0.3, 0.9);
        eng.add(at(cyl(0.013, 0.015, 0.03, postMat, 14), bx - 0.09, by + 0.15, bz));
        eng.add(at(cyl(0.013, 0.015, 0.03, postMat, 14), bx + 0.09, by + 0.15, bz));
        eng.add(at(rbox(0.05, 0.03, 0.05, 0.01, std('#b8241c', 0.5, 0.1)), bx - 0.09, by + 0.165, bz));
      }
      at(bat, bx, by, bz); eng.add(register(bat, 'part', 'battery', 'bay', batAnchor));
      const clamp = rbox(0.045, 0.025, 0.05, 0.008, std('#8d8f91', 0.3, 0.9)); at(clamp, bx + 0.09, by + 0.165, bz); eng.add(clamp); refs.negClamp = clamp; refs.negClampHome = clamp.position.clone();
      eng.add(tube([[bx - 0.09, by + 0.18, bz], [bx - 0.15, by + 0.25, bz - 0.2], [-0.1, y + 0.1, z + 0.2]], 0.012, std('#8a1d16', 0.6, 0.1)));
      eng.add(tube([[bx + 0.09, by + 0.18, bz], [bx + 0.18, by + 0.1, bz - 0.15], [penta ? W / 2 - 0.3 : -W / 2 + 0.32, y - 0.05, bz - 0.3]], 0.012, rubber));
      probePoint(eng, 'bat+', 'bay', bx - 0.09, by + 0.185, bz - 0.035, [0, 1, -0.5]);
      probePoint(eng, 'bat-', 'bay', bx + 0.09, by + 0.185, bz - 0.035, [0, 1, -0.5]);
    }
    // Integrated power module: CAD tub + lid, stage-built fuses/relays (each one interactive).
    const fb = buildIpm();
    // 300: driver-side fender between strut tower and airbox; other vehicles keep the original spot.
    // 300: passenger side, jump posts either side (ref photos + owner's manual).
    if (penta) { at(fb, -0.6, y + 0.24, 1.58); fb.scale.setScalar(1.08); } else at(fb, W / 2 - 0.46, y + 0.2, rear + 0.24);
    eng.add(fb);
    // ground strap + stud
    eng.add(register(tube([[-wide / 2 - 0.01, y + 0.08, z - 0.15], [-wide / 2 - 0.12, y + 0.16, z - 0.2], [-W / 2 + 0.32, y + 0.2, z - 0.22]], 0.01, std('#a7845a', 0.4, 0.85)), 'part', 'groundStrap', 'bay'));
    eng.add(at(cyl(0.014, 0.014, 0.02, std('#cfcfcf', 0.3, 0.95), 6), -wide / 2 - 0.01, y + 0.08, z - 0.15, 0, 0, Math.PI / 2));
    probePoint(eng, 'ground', 'bay', -wide / 2 - 0.03, y + 0.08, z - 0.15, [-1, 0.5, 0]);
    // inline fuel filter
    eng.add(register(at(cyl(0.032, 0.032, 0.14, std('#7e868c', 0.3, 0.85), 18), -W / 2 + 0.42, y - 0.08, rear + 0.2, Math.PI / 2), 'part', 'fuelFilter', 'bay'));
    eng.add(tube([[-W / 2 + 0.42, y - 0.08, rear + 0.27], [railX - 0.05, y + 0.15, z - deep / 2], [railX, y + 0.33, z - deep * 0.4]], 0.006, std('#2b2f33', 0.5, 0.4)));
    // access shield over the bellhousing
    const shield = rbox(0.44, 0.03, 0.3, 0.02, std('#0f1214', 0.7, 0.05));
    at(shield, -wide * 0.05, y + 0.12, z - deep / 2 - 0.1, 0.35, 0, 0);
    const slab = decal(labelTexture(['ACCESS COVER', 'REMOVE FOR LOWER ENGINE'], {w: 256, h: 96, bg: '#0f1214', fg: '#8aa0b2', size: 28}), 0.3, 0.1); slab.rotation.x = -Math.PI / 2; slab.position.y = 0.016; shield.add(slab);
    eng.add(register(shield, 'part', 'cover', 'bay')); refs.shield = shield;
    refs.servicePart = cmp;
  }

  function buildUnder(root, b, y, z) {
    const deep = 0.76;
    const g = new THREE.Group(); g.name = 'under'; root.add(g);
    const alu = std('#9aa1a6', 0.42, 0.85), c300 = state.v?.spec?.id === 'c300';
    if (!c300) {
      g.add(at(cyl(0.26, 0.2, 0.26, alu, 36), 0, y - 0.06, z - deep / 2 - 0.12, Math.PI / 2));
      g.add(at(cyl(0.18, 0.12, 0.6, std('#8e959a', 0.45, 0.8), 28), 0, y - 0.1, z - deep / 2 - 0.55, Math.PI / 2));
    }
    const sx = -0.25, sy = y - 0.12, sz = z - deep / 2 - 0.08;
    refs.ckpAnchor = new THREE.Object3D(); refs.ckpAnchor.position.set(sx - 0.05, sy, sz + 0.01); g.add(refs.ckpAnchor);
    g.add(at(cyl(0.017, 0.017, 0.012, std('#030303', 1, 0), 16), sx + 0.004, sy, sz, 0, 0, Math.PI / 2));
    const sensor = new THREE.Group();
    const cadSensor = cadClone('sensor');
    if (cadSensor) sensor.add(cadSensor);
    else {
      sensor.add(at(cyl(0.016, 0.016, 0.07, std('#1a1d20', 0.45, 0.2), 16), 0, 0, 0, 0, 0, Math.PI / 2));
      sensor.add(at(rbox(0.012, 0.03, 0.06, 0.006, std('#2a2e32', 0.4, 0.5)), -0.02, 0, 0.03));
      sensor.add(at(rbox(0.03, 0.034, 0.03, 0.008, std('#24282c', 0.5, 0.2)), -0.045, 0, 0));
      sensor.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0025, 8, 24), std('#2b4a8c', 0.6, 0)), 0.02, 0, 0, 0, Math.PI / 2));
      sensor.add(at(cyl(0.022, 0.022, 0.004, std('#8b9196', 0.35, 0.85), 24), -0.012, 0, 0, 0, 0, Math.PI / 2));
    }
    let sensorAim = sensor;
    if (c300) {  // 300: read as a distinct part from below: black body, collar at the block, mounting ear under the 10 mm bolt, connector socket
      const blk = std('#0c0d0e', 0.5, 0.15);
      sensorAim = at(cyl(0.018, 0.018, 0.05, blk, 20), -0.004, 0, 0, 0, 0, Math.PI / 2); sensor.add(sensorAim);  // taps aim at the body, not the ear/socket bounding box
      sensor.add(at(cyl(0.023, 0.023, 0.006, blk, 20), 0.02, 0, 0, 0, 0, Math.PI / 2));
      sensor.add(at(rbox(0.008, 0.028, 0.064, 0.004, blk), 0.006, 0, 0.024));
      sensor.add(at(cyl(0.014, 0.014, 0.008, blk, 16), 0.006, 0, 0.045, 0, 0, Math.PI / 2));
      sensor.add(at(rbox(0.03, 0.032, 0.03, 0.006, std('#17191b', 0.55, 0.1)), -0.04, 0, 0));
    }
    at(sensor, sx - 0.03, sy, sz); g.add(register(sensor, 'part', 'sensor', 'under', sensorAim)); refs.sensor = sensor; refs.sensorHome = sensor.position.clone();
    const bolt = new THREE.Group();
    bolt.add(at(cyl(0.009, 0.009, 0.008, std('#c8ccd0', 0.25, 0.95), 6), 0, 0, 0, 0, 0, Math.PI / 2));
    bolt.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), new THREE.MeshBasicMaterial({visible: false})), 0, 0, 0));
    bolt.add(at(cyl(0.004, 0.004, 0.03, std('#a9adb1', 0.3, 0.95), 8), 0.015, 0, 0, 0, 0, Math.PI / 2));
    at(bolt, sx - 0.032, sy, sz + 0.045); g.add(register(bolt, 'part', 'bolt', 'under')); refs.bolt = bolt; refs.boltHome = bolt.position.clone();
    const conn = new THREE.Group();
    const cadConn = cadClone('connector');
    let cb = conn;
    if (cadConn) {
      conn.add(cadConn); cb = cadConn;
    } else {
      cb = rbox(0.03, 0.04, 0.036, 0.008, std('#5a6066', 0.5, 0.15)); conn.add(cb);
      conn.add(at(rbox(0.006, 0.012, 0.02, 0.003, std('#d0a73a', 0.4, 0.2)), 0, 0.025, 0));
      conn.add(at(rbox(0.004, 0.034, 0.03, 0.003, std('#e07b2a', 0.6, 0.0)), 0.016, 0, 0));
      const tag = decal(labelTexture(['C101'], {w: 128, h: 64, bg: '#e8eef0', fg: '#111', size: 36}), 0.026, 0.013); tag.position.set(0, 0.0205, 0.0); tag.rotation.x = -Math.PI / 2; conn.add(tag);
      const cavMat = std('#050607', 1, 0);
      for (let i = 0; i < 3; i++) conn.add(at(cyl(0.0045, 0.0045, 0.004, cavMat, 12), -0.0155, 0.006, (i - 1) * 0.012, 0, 0, Math.PI / 2));
      conn.add(at(rbox(0.004, 0.03, 0.04, 0.003, std('#3a3f44', 0.6, 0.1)), -0.014, -0.004, 0));
      conn.add(at(rbox(0.016, 0.006, 0.012, 0.002, std('#6b7177', 0.45, 0.1)), 0, 0.023, 0.0));
      conn.add(at(rbox(0.02, 0.044, 0.04, 0.01, std('#4a5056', 0.55, 0.1)), 0.006, -0.001, 0));
      const loom = std('#121314', 0.8, 0.05);
      conn.add(tube([[0.02, 0, 0], [0.07, 0.02, 0.02], [0.16, 0.08, 0.05]], 0.011, loom, 20));
      for (let k = 0; k < 6; k++) conn.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0018, 6, 16), loom), 0.03 + k * 0.009, 0.003 + k * 0.002, 0.004 + k * 0.002, 0, Math.PI / 2));
    }
    // Named loom stubs for pin addressability when CAD is loaded (pin_C101_* live in the GLB).
    const loomCad = std('#121314', 0.8, 0.05);
    if (cadConn) conn.add(tube([[0.02, 0, 0], [0.07, 0.02, 0.02], [0.16, 0.08, 0.05]], 0.011, loomCad, 20));
    // 300: connector nudged outboard so the sensor body shows
    at(conn, sx - (c300 ? 0.1 : 0.078), sy, sz); g.add(register(conn, 'part', 'connector', 'under', cb)); refs.conn = conn; refs.connHome = conn.position.clone();
    const sensorLamp = new THREE.SpotLight('#fff1dc', 3, 0.9, 0.6, 0.5, 1.5); sensorLamp.position.set(sx - 0.35, sy + 0.25, sz + 0.3); sensorLamp.target = refs.ckpAnchor; g.add(sensorLamp);
    const colors = ['#c9302c', '#2f7fd8', '#1b1b1b'];
    ['ref', 'sig', 'gnd'].forEach((pid, i) => {
      const dz = (i - 1) * 0.012;
      conn.add(tube([[-0.016, 0, dz], [-0.06, 0.01, dz * 1.5], [-0.15, 0.07, dz * 3 + 0.03]], 0.0035, std(colors[i], 0.55, 0.05), 16));
      probePoint(conn, pid, 'under', -0.019, 0.006, dz, [-1, 0.5, 0]);
    });
    g.add(at(cyl(0.01, 0.01, 0.02, std('#cfcfcf', 0.3, 0.95), 6), sx + 0.02, sy - 0.07, sz + 0.07, 0, 0, Math.PI / 2));
    probePoint(g, 'ground', 'under', sx + 0.0, sy - 0.07, sz + 0.07, [-1, -0.1, 0]);
    if (c300) buildCkpAccess300(g, sx, sy, sz);
    else g.add(at(rbox(b.width - 0.3, 0.08, 0.12, 0.02, std('#1f2427', 0.6, 0.5)), 0, b.ride + 0.14, z - deep / 2 - 0.32));
  }

  // 300 factory CKP access (passenger rear of block, below the exhaust manifold, near the bellhousing): exhaust manifold
  // above, a heat shield in front of the sensor, a harness retainer on the pigtail, and a belly pan section with 4 push-pins below.
  function buildCkpAccess300(g, sx, sy, sz) {
    const cast = std('#5e5650', 0.55, 0.6), alu = std('#c9ccce', 0.3, 0.9), blk = std('#141516', 0.7, 0.02);
    buildUnderside300(g, sx, sy, sz, cast);
    const hs = new THREE.Group(); hs.add(at(rbox(0.006, 0.085, 0.12, 0.003, alu), 0, 0, 0)); for (const dz of [-0.04, -0.013, 0.013, 0.04]) hs.add(at(rbox(0.004, 0.078, 0.007, 0.002, std('#eceeef', 0.22, 0.95)), -0.004, 0, dz));
    hs.add(at(cyl(0.004, 0.004, 0.012, std('#3a3d40', 0.5, 0.6), 6), 0.004, 0.036, -0.05, 0, 0, Math.PI / 2));  // shield stud
    hs.position.set(sx - 0.06, sy + 0.005, sz + 0.005); g.add(register(hs, 'part', 'heatShield', 'under')); refs.heatShield300 = hs; refs.heatShieldHome = hs.position.clone();
    const clip = rbox(0.018, 0.016, 0.026, 0.004, blk); at(clip, sx - 0.13, sy + 0.035, sz + 0.02); g.add(register(clip, 'part', 'harnessClip', 'under')); refs.harnessClip300 = clip; refs.harnessClipHome = clip.position.clone();
    const pan = new THREE.Group(); const cad = cadClone('c300Pan'); pan.add(cad || at(rbox(0.52, 0.012, 0.46, 0.008, blk), 0, 0, 0));
    pan.position.set(sx + 0.05, sy - 0.115, sz); g.add(register(pan, 'part', 'bellyPan', 'under')); refs.pan300 = pan; refs.panHome = pan.position.clone();
    refs.panPins = [];
    for (const [dx, dz] of [[-0.21, -0.205], [0.21, -0.205], [-0.21, 0.205], [0.21, 0.205]]) {  // corners, clear of the moulded ribs
      const pin = new THREE.Group(); pin.add(at(cyl(0.014, 0.014, 0.006, std('#2a2c2e', 0.5, 0.05), 14), 0, 0, 0)); pin.add(at(cyl(0.005, 0.005, 0.02, blk, 8), 0, 0.012, 0));
      pin.position.set(sx + 0.05 + dx, sy - 0.136, sz + dz); g.add(register(pin, 'part', 'panRetainer', 'under')); refs.panPins.push(pin);
    }
  }

  // 300 underside around the CKP, seen from below on the lift: rear of the 3.6 block (sensor boss on the passenger face),
  // two-piece oil pan, bellhousing, passenger exhaust manifold + downpipe (behind the sensor line of sight), frame rail and K-member.
  function buildUnderside300(g, sx, sy, sz, cast) {
    const blockMat = std('#6c7277', 0.68, 0.45), panAlu = std('#868b8f', 0.55, 0.55), steel = std('#3b4045', 0.55, 0.5), frame = std('#24282c', 0.6, 0.35);
    const bf = sz - 0.025;  // block rear face / bellhousing joint, just behind the sensor
    const block = rbox(0.48, 0.3, 0.62, 0.03, blockMat); at(block, 0, sy + 0.12, bf + 0.31); block.name = 'block300'; g.add(block);
    for (const dz of [0.12, 0.24, 0.36, 0.48]) g.add(at(rbox(0.012, 0.22, 0.03, 0.005, blockMat), sx + 0.01, sy + 0.13, bf + dz));  // cast ribs, passenger face
    g.add(at(cyl(0.03, 0.03, 0.014, blockMat, 20), sx + 0.003, sy, sz, 0, 0, Math.PI / 2));  // machined CKP boss
    g.add(at(cyl(0.013, 0.013, 0.03, blockMat, 12), sx - 0.006, sy, sz + 0.045, 0, 0, Math.PI / 2));  // bolt boss, out to the sensor ear
    const pan = rbox(0.46, 0.06, 0.52, 0.015, panAlu); at(pan, 0, sy - 0.06, bf + 0.3); pan.name = 'oilPan300'; g.add(pan);
    for (let i = 0; i < 6; i++) g.add(at(rbox(0.4, 0.008, 0.012, 0.003, panAlu), 0, sy - 0.092, bf + 0.08 + i * 0.08));  // pan fins
    const sump = rbox(0.3, 0.02, 0.3, 0.008, steel); at(sump, 0.04, sy - 0.088, bf + 0.34); g.add(sump);
    g.add(at(cyl(0.012, 0.012, 0.012, std('#c9ccd0', 0.3, 0.9), 6), 0.1, sy - 0.102, bf + 0.42));  // drain plug
    // bellhousing / transmission front behind the block
    const bell = at(cyl(0.27, 0.19, 0.34, std('#8a8f93', 0.5, 0.65), 40), 0, sy + 0.1, bf - 0.17, Math.PI / 2); bell.name = 'bell300'; g.add(bell);
    g.add(at(cyl(0.18, 0.15, 0.55, std('#7b8085', 0.55, 0.6), 32), 0, sy + 0.08, bf - 0.6, Math.PI / 2));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(at(cyl(0.008, 0.008, 0.02, std('#d4d6d8', 0.3, 0.9), 6), Math.cos(a) * 0.255, sy + 0.1 + Math.sin(a) * 0.255, bf - 0.01, Math.PI / 2)); }
    // passenger exhaust manifold along the head above the sensor, downpipe drops behind the bellhousing joint
    g.add(at(cyl(0.032, 0.032, 0.42, cast, 16), sx - 0.1, sy + 0.2, bf + 0.3, Math.PI / 2));
    for (const dz of [0.15, 0.3, 0.45]) g.add(tube([[sx - 0.1, sy + 0.2, bf + dz], [sx - 0.04, sy + 0.25, bf + dz], [sx + 0.02, sy + 0.28, bf + dz]], 0.024, cast, 8));
    g.add(tube([[sx - 0.1, sy + 0.2, bf + 0.1], [sx - 0.13, sy + 0.12, bf - 0.03], [sx - 0.12, sy - 0.02, bf - 0.15], [sx - 0.04, sy - 0.08, bf - 0.45], [sx, sy - 0.08, bf - 1.0]], 0.03, std('#6b6560', 0.5, 0.65), 24));
    // frame rail (passenger) and front K-member under the pan front
    g.add(at(rbox(0.08, 0.1, 1.6, 0.015, frame), sx - 0.32, sy - 0.04, bf + 0.3));
    g.add(at(rbox(1.1, 0.06, 0.1, 0.015, frame), 0, sy - 0.13, bf + 0.48));
    g.add(at(rbox(0.06, 0.05, 0.3, 0.012, frame), sx - 0.16, sy - 0.11, bf + 0.33, 0, 0.5, 0));
    // pigtail harness: connector -> retainer clip (on a stamped bracket off the block) -> up along the manifold
    g.add(tube([[sx - 0.1, sy + 0.01, sz + 0.005], [sx - 0.13, sy + 0.035, sz + 0.02], [sx - 0.15, sy + 0.1, sz + 0.12], [sx - 0.16, sy + 0.15, sz + 0.3]], 0.008, std('#121314', 0.8, 0.05), 20));
    g.add(at(rbox(0.12, 0.006, 0.02, 0.002, steel), sx - 0.07, sy + 0.035, sz + 0.02));
  }

  function buildInterior(root, b) {
    const W = b.width;
    const g = new THREE.Group(); g.name = 'interior'; root.add(g);
    const soft = std('#2a3036', 0.82, 0.02), hard = std('#181b1f', 0.6, 0.05), satin = std('#4a525a', 0.38, 0.6), carpet = std('#1c1e20', 0.95, 0);
    const dz = b.cabFront - 0.3, dy = b.beltY - 0.04, sg = state.v?.spec?.id === 'c300' ? -1 : 1, dx = -W * 0.22 * sg;  // 300 is left-hand drive (driver = +x)
    refs.dashAnchor = new THREE.Object3D(); refs.dashAnchor.position.set(dx + 0.22 * sg, dy - 0.02, dz - 0.1); g.add(refs.dashAnchor);
    g.add(at(rbox(W - 0.2, 0.2, 0.44, 0.08, soft), 0, dy, dz + 0.05));
    g.add(at(rbox(W - 0.24, 0.32, 0.22, 0.05, hard), 0, dy - 0.26, dz + 0.06));
    g.add(at(rbox(W - 0.16, 0.03, b.cabFront - b.cabRear, 0.01, carpet), 0, b.ride + 0.32, (b.cabFront + b.cabRear) / 2));
    // live cluster
    const cc = document.createElement('canvas'); cc.width = 512; cc.height = 192; refs.clusterCanvas = cc;
    const ctex = new THREE.CanvasTexture(cc); ctex.colorSpace = THREE.SRGBColorSpace; refs.clusterTex = ctex;
    g.add(at(rbox(0.52, 0.12, 0.14, 0.04, soft), dx, dy + 0.13, dz - 0.1));
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.165), new THREE.MeshBasicMaterial({map: ctex, toneMapped: false})), dx, dy + 0.075, dz - 0.172, -0.12, Math.PI, 0));
    const scTex = labelTexture(['AUTODIAG', 'SERVICE MODE'], {w: 256, h: 160, bg: '#0b1621', fg: '#7fc0ff', size: 30});
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({map: scTex, toneMapped: false})), 0.06 * sg, dy + 0.06, dz - 0.18, -0.2, Math.PI, 0));
    for (const vx of [dx - 0.25 * sg, sg * (0.06 - 0.17), sg * (0.06 + 0.17), sg * (W / 2 - 0.3)]) {
      g.add(at(rbox(0.11, 0.06, 0.03, 0.015, hard), vx, dy + 0.06, dz - 0.17));
      for (let i = 0; i < 3; i++) g.add(at(rbox(0.1, 0.006, 0.012, 0.002, satin), vx, dy + 0.045 + i * 0.015, dz - 0.186));
    }
    g.add(at(rbox(0.24, 0.07, 0.03, 0.015, hard), 0.06 * sg, dy - 0.08, dz - 0.15));
    for (const k of [-0.07, 0, 0.07]) g.add(at(cyl(0.016, 0.016, 0.02, satin, 18), 0.06 * sg + k, dy - 0.08, dz - 0.17, Math.PI / 2));
    g.add(at(rbox(0.42, 0.14, 0.02, 0.02, hard), sg * (W / 2 - 0.4), dy - 0.12, dz - 0.16));
    g.add(at(rbox(0.24, 0.24, b.cabFront - b.cabRear - 0.8, 0.04, hard), 0.06 * sg, b.ride + 0.45, dz - 0.65));
    g.add(at(cyl(0.012, 0.016, 0.1, satin, 12), 0.06 * sg, b.ride + 0.62, dz - 0.42));
    for (const sx of [dx, sg * (W / 2 - 0.45)]) {
      g.add(at(rbox(0.48, 0.12, 0.5, 0.06, soft), sx, b.ride + 0.58, dz - 0.9));
      g.add(at(rbox(0.48, 0.62, 0.12, 0.06, soft), sx, b.ride + 0.94, dz - 1.17, -0.18, 0, 0));
    }
    // steering column, wheel
    g.add(at(cyl(0.035, 0.045, 0.32, hard, 16), dx, dy - 0.03, dz - 0.27, Math.PI / 2 - 0.4));
    const sw = new THREE.Group(); sw.add(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 12, 48), std('#121416', 0.7, 0.05)));
    sw.add(rbox(0.12, 0.1, 0.05, 0.03, hard));
    for (const a of [Math.PI / 2 + Math.PI, -Math.PI / 6 + Math.PI, Math.PI / 6]) { const sp = rbox(0.14, 0.022, 0.02, 0.008, hard); sp.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0); sp.rotation.z = a; sw.add(sp); }
    g.add(at(sw, dx, dy + 0.02, dz - 0.42, -0.4, 0, 0));
    // ignition cylinder + key (right side of the column)
    const ign = new THREE.Group();
    ign.add(new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 10, 24), std('#c9d0d4', 0.2, 1)));
    ign.add(at(cyl(0.018, 0.018, 0.008, std('#2a2e32', 0.4, 0.8), 20), 0, 0, 0, Math.PI / 2));
    const keyPivot = new THREE.Group(); ign.add(keyPivot);
    keyPivot.add(at(rbox(0.008, 0.003, 0.03, 0.001, std('#cfd3d6', 0.25, 1)), 0, 0, -0.016));
    keyPivot.add(at(rbox(0.034, 0.008, 0.036, 0.008, std('#111', 0.6, 0.1)), 0, 0, -0.048));
    keyPivot.add(at(cyl(0.004, 0.004, 0.012, std('#cfd3d6', 0.2, 1), 12), 0, 0, -0.068, 0, 0, Math.PI / 2));
    at(ign, dx + 0.12 * sg, dy - 0.06, dz - 0.3);
    ign.rotation.set(-0.35, 0.35, 0);
    g.add(register(ign, 'part', 'key', 'interior')); refs.keyPivot = keyPivot;
    for (const [px, w] of [[dx - 0.06 * sg, 0.06], [dx + 0.09 * sg, 0.1]]) g.add(at(rbox(w, 0.08, 0.015, 0.01, satin), px, b.ride + 0.46, dz - 0.12, -0.4, 0, 0));
    // OBD-II DLC under the dash, left of the column, opening facing down/rearward
    const dlc = new THREE.Group();
    const housing = new THREE.Group();
    const shape = new THREE.Shape(); shape.moveTo(-0.024, -0.01); shape.lineTo(0.024, -0.01); shape.lineTo(0.021, 0.01); shape.lineTo(-0.021, 0.01); shape.closePath();
    const hole = new THREE.Path(); hole.moveTo(-0.019, -0.0065); hole.lineTo(0.019, -0.0065); hole.lineTo(0.017, 0.0065); hole.lineTo(-0.017, 0.0065); hole.closePath(); shape.holes.push(hole);
    housing.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: 0.018, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2}), std('#101214', 0.55, 0.05)));
    housing.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.013), std('#22272b', 0.7, 0)), 0, 0, 0.004));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) housing.add(at(cyl(0.0011, 0.0011, 0.006, std('#d8b56a', 0.25, 0.95), 6), -0.0145 + c * 0.0041, r ? -0.003 : 0.003, 0.007, Math.PI / 2));
    dlc.add(housing);
    dlc.add(at(rbox(0.08, 0.006, 0.05, 0.002, hard), 0, 0.014, 0.01));
    const lab = decal(labelTexture(['DLC'], {w: 128, h: 48, bg: '#101214', fg: '#9fb0bf', size: 30}), 0.026, 0.01); lab.position.set(0, 0.0175, 0.02); lab.rotation.x = -Math.PI / 2; dlc.add(lab);
    const plugG = new THREE.Group();
    plugG.add(at(rbox(0.042, 0.018, 0.034, 0.005, std('#1f4f86', 0.45, 0.2)), 0, 0, 0.004));
    plugG.add(at(rbox(0.032, 0.015, 0.03, 0.006, std('#dfe5ea', 0.6, 0.0)), 0, 0, -0.026));
    plugG.add(tube([[0, 0, -0.04], [0, -0.03, -0.11], [0.06, -0.22, -0.22], [0.14, -0.36, -0.42]], 0.0055, std('#111', 0.6, 0.05), 24));
    plugG.position.z = 0.0; dlc.add(plugG); refs.scanPlug = plugG;
    at(dlc, dx - 0.2 * sg, dy - 0.36, dz - 0.06);
    dlc.rotation.set(-Math.PI / 2 - 0.5, 0, 0); // opening faces down and toward the driver
    g.add(register(dlc, 'part', 'obd', 'interior', housing));
    refs.dlcAnchor = new THREE.Object3D(); refs.dlcAnchor.position.set(dx - 0.18 * sg, dy - 0.33, dz - 0.07); g.add(refs.dlcAnchor);
    refs.cabLight = new THREE.PointLight('#fff4e0', 2.4, 2.6, 1.4); refs.cabLight.position.set(dx + 0.2 * sg, b.roofY - 0.15, dz - 0.45); refs.cabLight.visible = false; g.add(refs.cabLight);
    for (const side of [-1, 1]) { const card = rbox(0.04, 0.5, b.cabFront - b.cabRear - 0.15, 0.03, soft); at(card, side * (W / 2 - 0.1), b.beltY - 0.25, (b.cabFront + b.cabRear) / 2); card.name = side < 0 ? 'doorL' : 'doorR'; g.add(card); }
  }

  function paintCluster(v) {
    const c = refs.clusterCanvas; if (!c || !v) return;
    const g = c.getContext('2d'); const w = c.width, h = c.height;
    g.fillStyle = '#05080b'; g.fillRect(0, 0, w, h);
    const powered = v.key !== 'KEY OFF' && v.batteryConnected !== false;
    let rpm = 0, volts = 12.5;
    try { rpm = typeof v.rpm === 'function' ? Number(v.rpm()) || 0 : 0; } catch {}
    try { const m = v.measure('dc', 'bat+', 'bat-', false); volts = Number(m?.value) || volts; } catch {}
    const dial = (cx, label, value, max, fmt) => {
      g.lineCap = 'round';
      g.strokeStyle = '#1d2832'; g.lineWidth = 10; g.beginPath(); g.arc(cx, 104, 70, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
      if (powered) { g.strokeStyle = '#3d8bdf'; g.beginPath(); g.arc(cx, 104, 70, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.min(value / max, 1))); g.stroke(); }
      g.fillStyle = powered ? '#e8f1f8' : '#33404a'; g.font = '600 30px Inter, Arial'; g.textAlign = 'center'; g.fillText(powered ? fmt(value) : '—', cx, 112);
      g.font = '500 14px Inter, Arial'; g.fillStyle = '#7f95a6'; g.fillText(label, cx, 140);
      const a = Math.PI * (0.75 + 1.5 * Math.min((powered ? value : 0) / max, 1));
      g.strokeStyle = '#ff6a3d'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, 104); g.lineTo(cx + Math.cos(a) * 60, 104 + Math.sin(a) * 60); g.stroke();
    };
    dial(110, 'RPM', rpm, 6000, x => String(Math.round(x)));
    dial(402, 'VOLTS', volts, 16, x => x.toFixed(1));
    if (powered) {
      g.textAlign = 'center'; g.font = '700 17px Inter, Arial';
      g.fillStyle = v.dtc ? '#ffb020' : '#24292d'; g.fillText('CHECK ENGINE', 256, 62);
      g.fillStyle = v.key === 'KEY ON' || v.key === 'STALLED' ? '#e5483b' : '#24292d'; g.fillText('BATT · OIL', 256, 92);
      g.fillStyle = '#9fb0bf'; g.font = '500 15px Inter, Arial'; g.fillText(String(v.stateLabel ? v.stateLabel() : v.key), 256, 150);
    }
    refs.clusterTex.needsUpdate = true;
  }

  function applyState() {
    const v = state.v; if (!v) return;
    const ui = state.ui;
    if (refs.hood) refs.hood.rotation.x = v.hood || ui.view === 'fuses' ? -1.1 : 0;
    if (refs.engineCover) {
      const off = v.engineCover === false; const c = refs.engineCover;
      c.position.copy(refs.engineCoverHome); c.rotation.set(0, 0, 0);
      if (off) { c.position.x += 1.55; c.position.y -= 0.35; c.rotation.z = 0.12; }   // lifted off and set on the fender cover beside the car
      if (refs.underCover) refs.underCover.visible = off;
      if (refs.coils?.[0]) refs.coils[0].visible = off;
      if (refs.tag300) refs.tag300.visible = !off;
    }
    // 300: re-aim when the hood opens/closes so the bay view swaps between the closed-hood and open-bay framing.
    if (v.spec?.id === 'c300' && state.preset === 'engine' && state.lastHood !== undefined && state.lastHood !== !!v.hood) setPreset('engine');
    state.lastHood = !!v.hood;
    applyIpm(v, ui);
    const coilOut = Boolean(v.coilOut);
    const c1 = groups.get('part:coilBody')?.[0];
    if (c1 && refs.coil1Home) { c1.position.copy(refs.coil1Home); c1.rotation.z = refs.coil1Rot; if (coilOut) { c1.position.y += 0.15; c1.position.x -= 0.1; c1.rotation.z = refs.coil1Rot + 0.7; } }
    if (refs.plug) { refs.plug.position.copy(refs.plugHome); refs.plug.rotation.z = 0; if (v.plugOut) { refs.plug.position.x -= 0.22; refs.plug.position.y += 0.12; refs.plug.rotation.z = Math.PI / 2; } refs.plug.visible = coilOut || Boolean(v.plugOut); }
    if (refs.bore) refs.bore.visible = coilOut && Boolean(v.plugOut);
    if (refs.shield) refs.shield.visible = Boolean(v.cover);
    if (refs.negClamp) { refs.negClamp.position.copy(refs.negClampHome); if (v.batteryConnected === false) { refs.negClamp.position.y += 0.06; refs.negClamp.position.x += 0.05; } }
    if (refs.pan300) {  // 300 CKP access layers follow the sim state
      const near = nearUnder(v);  // pan off: lower view closes in on the sensor area; back out once the torqued sensor's shield is back (pan refit)
      if (refs.panOffSeen !== undefined && refs.panOffSeen !== near && ui.view === 'under' && state.preset === 'underbody') setPreset('underbody');
      refs.panOffSeen = near;
      refs.pan300.position.copy(refs.panHome); if (v.bellyPan === false) { refs.pan300.position.x += 0.16; refs.pan300.position.y -= 0.02; refs.pan300.rotation.z = 0.12; } else refs.pan300.rotation.z = 0;  // slid inboard behind the sensor (clear of the line of sight), still in reach
      const n = Number.isFinite(v.panRetainers) ? v.panRetainers : 4; refs.panPins.forEach((p, i) => { p.visible = i < n || !!v.panRefit; if (v.bellyPan === false) p.visible = false; });
      refs.heatShield300.position.copy(refs.heatShieldHome); refs.heatShield300.rotation.z = 0; if (v.heatShield === false) { refs.heatShield300.position.y += 0.07; refs.heatShield300.rotation.z = -0.9; }
      refs.harnessClip300.position.copy(refs.harnessClipHome); if (v.harnessClip === false) { refs.harnessClip300.position.y -= 0.025; refs.harnessClip300.position.x -= 0.02; }
    }
    const ckpC = v.connectors?.ckp;
    if (refs.conn) { refs.conn.position.copy(refs.connHome); refs.conn.rotation.z = 0; if (ckpC && !ckpC.connected) { refs.conn.position.x -= 0.055; refs.conn.rotation.z = 0.3; } }
    const sensorIn = v.components?.ckp ? v.components.ckp.installed : true;
    if (refs.sensor) { refs.sensor.position.copy(refs.sensorHome); refs.sensor.rotation.y = 0; if (!sensorIn) { refs.sensor.position.x -= 0.15; refs.sensor.position.y -= 0.08; refs.sensor.position.z += 0.1; refs.sensor.rotation.y = 0.8; } }
    if (refs.bolt) { const out = 3 - (Number.isFinite(v.bolt) ? v.bolt : 3); refs.bolt.position.copy(refs.boltHome); refs.bolt.position.x -= out * 0.009; refs.bolt.rotation.x = out * 1.3; }
    if (refs.scanPlug) refs.scanPlug.visible = Boolean(v.obd);
    if (refs.keyPivot) refs.keyPivot.rotation.z = v.key === 'KEY OFF' ? 0 : v.key === 'CRANKING' ? -1.2 : -0.8;
    if (refs.fuelCap) refs.fuelCap.material.color.set(ui.attached === 'fuelPort' ? '#d6b13a' : '#3e8e4a');
    const vehicle = rig.getObjectByName('vehicle');
    if (vehicle) vehicle.position.y = v.lifted ? 1.05 : 0;
    paintCluster(v);
    for (const [k, list] of anchors) {
      if (!k.startsWith('pin:')) continue;
      const id = k.slice(4);
      const avail = ui.available.pins.has(id);
      for (const {obj, view} of list) {
        const ring = obj.userData.ring; if (!ring) continue;
        const color = ui.red === id && view === ui.view ? '#ff5a4a' : ui.black === id && view === ui.view ? '#e6edf2' : null;
        ring.visible = view === ui.view && avail && (ui.guidance || Boolean(color));
        ring.material.color.set(color || '#7fd1ff');
      }
    }
    placeProbeTips();
    state.dirty = true;
  }
  function makeTip(color) {
    const g = new THREE.Group();
    g.add(at(cyl(0.0016, 0.0045, 0.026, std('#dfe3e6', 0.2, 1), 10), 0, 0.013, 0));
    g.add(at(cyl(0.0075, 0.0075, 0.1, std(color === 'red' ? '#c3271f' : '#15181b', 0.45, 0.1), 14), 0, 0.075, 0));
    g.add(at(cyl(0.011, 0.008, 0.03, std(color === 'red' ? '#e0392f' : '#2a2f33', 0.5, 0.05), 14), 0, 0.14, 0));
    g.visible = false; scene.add(g); return g;
  }
  const tips = {red: makeTip('red'), black: makeTip('black')};
  function anchorFor(kind, id) {
    const list = anchors.get(`${kind}:${id}`) || [];
    const here = list.filter(a => a.view === state.ui.view); const shown = o => { for (let n = o; n; n = n.parent) if (n.visible === false) return false; return true; };
    if (id === 'panRetainer') return (here.find(a => shown(a.obj)) || here[0])?.obj || null;
    return here[0]?.obj || null;  // first VISIBLE one (300 belly pan push-pins share an id)
  }
  function placeProbeTips() {
    for (const color of ['red', 'black']) {
      const id = state.ui[color]; const t = tips[color];
      const a = id ? anchorFor('pin', id) : null;
      if (!a || !isVisible(a)) { t.visible = false; continue; }
      a.getWorldPosition(t.position); a.getWorldQuaternion(t.quaternion); t.scale.setScalar(state.ui.view === 'fuses' ? 0.35 : 1);
      t.rotateZ(color === 'red' ? 0.3 : -0.3);
      t.visible = true;
    }
  }
  function isVisible(o) { for (let n = o; n; n = n.parent) if (n.visible === false) return false; return true; }

  function targetPoint(t) {
    const named = {ipm: refs.ipmAnchor, dash: refs.dashAnchor, dlc: refs.dlcAnchor, engine: refs.engineAnchor, ckp: refs.ckpAnchor}[t];
    const p = new THREE.Vector3();
    if (named) { named.getWorldPosition(p); return p; }
    p.set(...t); const vehicle = rig.getObjectByName('vehicle'); if (vehicle) p.y += vehicle.position.y; return p;
  }
  function nearUnder(v) { return Boolean(v && v.bellyPan === false && !(v.heatShield && v.ckpTorqued)); }
  function presetPose(id) {
    const pr0 = presetById(id === 'engine' && state.v?.spec?.id === 'c300' ? (state.v?.hood ? 'engine300' : 'front34') : id === 'underbody' && state.v?.spec?.id === 'c300' ? (nearUnder(state.v) ? 'underbody300near' : 'underbody300') : id);  // 300 hood closed: front 3/4, not the hood top
    // 300 is left-hand drive: mirror interior camera directions so they look at the driver side.
    const pr = state.v?.spec?.id === 'c300' && pr0.view === 'interior' ? {...pr0, dir: [-pr0.dir[0], pr0.dir[1], pr0.dir[2]]} : pr0;
    const target = targetPoint(pr.target);
    const dir = new THREE.Vector3(...pr.dir).normalize();
    const r = pr.radius;
    // Narrow screens (Razr) can carry their own pulled-back distance per preset.
    const narrow = camera.aspect < 1.2;
    const dist = narrow && pr.distPortrait ? pr.distPortrait : pr.dist ? pr.dist * (camera.aspect < 1 ? 1.15 : 1) : fitDistance(r, camera.fov, camera.aspect);
    return {pos: target.clone().add(dir.multiplyScalar(dist)), target, pr};
  }
  function applyCutaways() {
    const pr = presetById(state.preset);
    const inside = pr.view === 'interior';
    const under = state.ui.view === 'under';
    const set = (name, vis) => { const o = rig.getObjectByName(name); if (o) o.visible = vis; };
    set('cab', !inside); set('doorL', !inside); set('leftPanel', !under && !inside); set('wheelLF', !under); set('innerL', !under); set('shelfL', !under); set('towerL', !under);
    set('shell300', !under);
    rig.getObjectByName('bay300')?.traverse(o => { if (o.isMesh && /redCable/.test(o.material?.name || '')) o.visible = !under; });  // jump-post cable run would cross the CKP view  // 300 Blender body has a closed floor; from below it would hide the whole engine
    const fz = state.ui.view === 'fuses';
    if (refs.hood) refs.hood.visible = !fz;
    for (const n of ['towerR', 'innerR', 'shelfR']) set(n, !fz);
    if (refs.cabLight) refs.cabLight.visible = inside;
    state.dirty = true;
  }
  function setPreset(id, animate = true) {
    state.preset = presetById(id).id;
    const pose = presetPose(state.preset);
    applyCutaways();
    if (!animate) { camera.position.copy(pose.pos); controls.target.copy(pose.target); controls.update(); state.dirty = true; return; }
    state.tween = {t0: performance.now(), dur: 700, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: pose.pos, toT: pose.target};
  }

  const raycaster = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const live = pickables.filter(m => {
      const p = m.userData.pick; if (!p || p.view !== state.ui.view || !isVisible(m)) return false;
      // Raised hood / removed cover should not steal taps aimed at bay hardware underneath.
      if (p.kind === 'part' && p.id === 'hood' && state.v?.hood) return false;
      if (p.kind === 'part' && p.id === 'cover' && state.v && state.v.cover === false) return false;
      // Hand/socket taps never land on probe-pin hit spheres (they sit over the connector body when seen from below the 300).
      if (p.kind === 'pin' && ['hand', 'socket8', 'socket10', 'socket16', 'wrench10', 'torque', 'replacement', 'oil', 'sandpaper'].includes(state.ui.tool)) return false;
      return p.kind === 'pin' ? state.ui.available.pins.has(p.id) : (p.id === 'key' || p.id === 'engineCover' || state.ui.available.parts.has(p.id));
    });
    let hits = raycaster.intersectObjects(live, false);
    if (!hits.length) return null;
    // The 300 engine cover is a big shell: it only takes the tap when nothing else (posts, access cover, coil) is under the finger.
    const other = hits.filter(h => h.object.userData.pick?.id !== 'engineCover');
    if (other.length && other.length < hits.length) hits = other;
    // Pin hit spheres overlap on tight connectors: choose the pin whose centre projects nearest the tap.
    // Hand/wrench taps go to the part under the finger; only probing tools snap to pins.
    const probing = ['dvom', 'scope', 'scopePro', 'light', 'spark'].includes(state.ui.tool);
    // Fasteners sit tight against the sensor: a socket tap goes to the fastener under the finger if any ray hit touches it.
    const toolPref = {socket8: ['bolt'], socket10: ['bolt', 'battery'], torque: ['bolt'], socket16: ['plug']}[state.ui.tool];
    const prefHit = toolPref && hits.find(h => toolPref.includes(h.object.userData.pick.id));
    if (prefHit) return {...prefHit.object.userData.pick};
    const partHit = hits.find(h => h.object.userData.pick.kind !== 'pin' && !(h.object.userData.pick.id === 'bolt' && !toolPref && hits.some(o => o.object.userData.pick.kind !== 'pin' && o.object.userData.pick.id !== 'bolt'))) || hits.find(h => h.object.userData.pick.kind !== 'pin');
    if (!probing && partHit) return {...partHit.object.userData.pick};
    // Probing tools ignore open panels (hood/cover) that sit in front of terminals — any pin hit is fair game.
    const near = hits.filter(h => h.object.userData.pick.kind === 'pin' && (probing || h.distance - hits[0].distance < 0.08));
    let pin = null, best = Infinity; const c = new THREE.Vector3();
    for (const h of near) { (h.object.parent || h.object).getWorldPosition(c); c.project(camera); const d = (c.x - ndc.x) ** 2 * r.width * r.width + (c.y - ndc.y) ** 2 * r.height * r.height; if (d < best) { best = d; pin = h; } }
    return {...(pin || hits[0]).object.userData.pick};
  }
  function setHover(p) {
    const key = p ? `${p.kind}:${p.id}` : null;
    if (key === state.hover) return;
    const each = (k, fn) => { for (const o of groups.get(k) || []) o.traverse(n => { if (n.isMesh && !n.userData.noHover && n.material?.emissive && n.material.visible !== false) fn(n); }); };
    if (state.hover) each(state.hover, n => { n.material.emissive.copy(n.userData.e0 || new THREE.Color(0)); n.material.emissiveIntensity = n.userData.i0 ?? 1; });
    state.hover = key;
    if (key) each(key, n => { if (!n.userData.e0) { n.userData.e0 = n.material.emissive.clone(); n.userData.i0 = n.material.emissiveIntensity; } n.material.emissive.copy(ACCENT); n.material.emissiveIntensity = 0.6; });
    canvas.style.cursor = key ? 'pointer' : '';
    hooks.onHover?.(p);
    state.dirty = true;
  }
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY}; });
  canvas.addEventListener('pointermove', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { setHover(null); return; }
    if (e.pointerType === 'mouse' && !down) setHover(pickAt(e.clientX, e.clientY));
  });
  canvas.addEventListener('pointerleave', () => { if (!down) setHover(null); });
  canvas.addEventListener('pointerup', e => {
    if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
    if (moved > 8) return;
    const p = pickAt(e.clientX, e.clientY);
    if (p) { setHover(p); hooks.onPick?.(p.kind, p.id, e); if (e.pointerType !== 'mouse') setTimeout(() => setHover(null), 500); }
    else hooks.onMiss?.(e);
  });
  controls.addEventListener('change', () => { state.dirty = true; hooks.onCamera?.(); });

  function resize() {
    const w = wrap.clientWidth || 640, h = wrap.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.fov = camera.aspect < 1 ? 62 : 42;
    if (state.inset > 0) camera.setViewOffset(w, h + state.inset, 0, state.inset, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    state.dirty = true;
  }
  new ResizeObserver(() => resize()).observe(wrap);
  let last = 0, lastCluster = 0;
  function frame(now) {
    if (!state.running) return;
    requestAnimationFrame(frame);
    const v = state.v;
    const moving = Boolean(v && (v.key === 'RUNNING' || v.key === 'CRANKING'));
    if (state.tween) {
      const tw = state.tween; const k = Math.min(1, (now - tw.t0) / tw.dur); const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(tw.fromP, tw.toP, e); controls.target.lerpVectors(tw.fromT, tw.toT, e);
      if (k >= 1) state.tween = null;
      state.dirty = true;
    }
    controls.update();
    const pulse = state.ui.guidance && ['dvom', 'scope', 'scopePro', 'light', 'spark'].includes(state.ui.tool);
    if (!state.dirty && !moving && !(pulse && now - last > 66)) return;
    if (pulse) for (const [k, list] of anchors) if (k.startsWith('pin:')) for (const a of list) { const r = a.obj.userData.ring; if (r?.visible) r.scale.setScalar(1 + 0.2 * Math.sin(now / 200)); }
    if (moving && refs.fan) refs.fan.rotation.z += v.key === 'RUNNING' ? 0.7 : 0.25;
    const eng = rig.getObjectByName('engine'); if (eng) eng.position.y = moving ? Math.sin(now / (v.key === 'CRANKING' ? 16 : 26)) * 0.002 : 0;
    if (moving && now - lastCluster > 180) { paintCluster(v); lastCluster = now; }
    const below = state.ui.view === 'under';
    work.position.copy(controls.target).add(below ? new THREE.Vector3(-0.3, -0.35, 0.3) : new THREE.Vector3(0.25, 0.5, 0.35));
    underFill.visible = below; hemi.groundColor.set(below ? '#4a5157' : '#2a2a2a'); work.intensity = below ? 2.0 : 3.2;
    if (below) { underFill.target.position.copy(controls.target); underFill.position.copy(controls.target).add(new THREE.Vector3(-0.9, -1.6, 0.5)); }
    placeProbeTips();
    renderer.render(scene, camera);
    hooks.onFrame?.();
    last = now; state.dirty = false;
  }

  let cadLoading = null;
  let cadApplied = false;
  async function loadCadParts() {
    if (cadCache.size) return cadCache.size;
    if (cadLoading) return cadLoading;
    cadLoading = (async () => {
      try {
        const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js');
        const loader = new GLTFLoader();
        try { const {DRACOLoader} = await import('three/addons/loaders/DRACOLoader.js'); const d = new DRACOLoader(); d.setDecoderPath('/vendor/three/examples/jsm/libs/draco/gltf/'); loader.setDRACOLoader(d); } catch {}
        const loaded = new Map();  // fill the cache atomically so no rebuild sees a half-loaded set
        await Promise.all(Object.entries(CAD_PARTS).map(async ([key, spec]) => {
          try {
            const gltf = await loader.loadAsync(spec.url);
            const root = gltf.scene;
            root.scale.setScalar(spec.scale);
            root.name = `cad-${key}`;
            root.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
            loaded.set(key, root);
          } catch (err) { console.warn('CAD part failed', key, err?.message); }
        }));
        for (const [k, r] of loaded) cadCache.set(k, r);
      } catch (err) { console.warn('CAD loader failed', err?.message); }
      return cadCache.size;
    })();
    return cadLoading;
  }
  async function loadDevAssets() {
    let manifest = {interior: null, exterior: null};
    try { const r = await fetch(DEV_ASSET_MANIFEST, {cache: 'no-store'}); if (r.ok) manifest = normalizeAssetManifest(await r.json()); } catch {}
    if (!manifest.interior && !manifest.exterior) { hooks.onAsset?.({badge: null, asset: null}); return null; }
    const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js');
    const loader = new GLTFLoader();
    for (const slot of ['exterior', 'interior']) {
      const item = manifest[slot]; if (!item) continue;
      try {
        const gltf = await loader.loadAsync(item.url);
        const obj = gltf.scene; obj.scale.setScalar(item.scale); obj.position.set(...item.position); obj.rotation.set(...item.rotation);
        obj.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
        obj.name = `devAsset-${slot}`;
        const vehicle = rig.getObjectByName('vehicle');
        if (slot === 'exterior') { vehicle?.getObjectByName('shell')?.add(obj); for (const c of vehicle?.getObjectByName('shell')?.children || []) if (c !== obj) c.visible = false; }
        else vehicle?.getObjectByName('interior')?.add(obj);
        state.asset[slot] = item;
      } catch (err) { console.warn('dev asset failed', item.url, err?.message); }
    }
    state.badge = assetBadge(state.asset);
    state.dirty = true;
    hooks.onAsset?.({badge: state.badge, asset: state.asset});
    return state.asset;
  }
  function rebuild(v) {
    scene.remove(rig);
    rig.traverse(o => { o.geometry?.dispose?.(); });
    refs = {}; rig = new THREE.Group(); scene.add(rig);
    rig.add(buildVehicle(v));
    state.builtFor = v?.spec?.id;
    state.asset = {interior: null, exterior: null};
  }

  resize();
  requestAnimationFrame(frame);
  return {
    sync(v, ui = {}) {
      const first = !state.v;
      state.v = v;
      Object.assign(state.ui, ui);
      if (state.builtFor !== v?.spec?.id) {
        cadApplied = false;
        rebuild(v);
        loadCadParts().then(n => {
          if (!n || state.builtFor !== v?.spec?.id || cadApplied) return;
          cadApplied = true;
          rebuild(v);
          applyState();
          state.dirty = true;
        });
        loadDevAssets();
      } else if (cadCache.size && !cadApplied) {
        cadApplied = true;
        rebuild(v);
      }
      applyState();
      if (first) setPreset(state.preset, false);
    },
    setPreset,
    // Dev/test helper: visible meshes whose world bounds intersect [min,max] (used to hunt occluders without screenshots).
    debugMeshes(min, max) {
      const out = [], bb = new THREE.Box3(), q = new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max));
      rig.updateMatrixWorld(true);
      rig.traverse(o => {
        if (!o.isMesh) return; let vis = true; for (let n = o; n; n = n.parent) if (!n.visible) vis = false;
        if (!vis || o.material?.visible === false) return; bb.setFromObject(o); if (!bb.intersectsBox(q)) return;
        const path = []; for (let n = o; n && n !== rig; n = n.parent) path.push(n.name || n.type);
        out.push({path: path.slice(0, 4).join('<'), min: bb.min.toArray().map(v => +v.toFixed(2)), max: bb.max.toArray().map(v => +v.toFixed(2))});
      });
      return out;
    },
    // Test/screenshot hook: place the orbit camera explicitly (world coords).
    modelNodes() { const o = []; rig.traverse(n => { if (/300|^cad-/.test(n.name)) o.push(n.name); }); return o.concat([...cadCache.keys()].map(k => 'cache:' + k)); },
    look(target, pos) { state.tween = null; camera.position.set(...pos); controls.target.set(...target); controls.update(); state.dirty = true; },
    get preset() { return state.preset; },
    setView(view) {
      state.ui.view = view;
      const pr = presetById(state.preset);
      if (pr.view !== view) setPreset({bay: 'engine', interior: 'interior', under: 'underbody', fuses: 'fusebox'}[view] || 'bay');
      else applyCutaways();
      applyState();
    },
    setInset(px) { state.inset = Math.max(0, px | 0); resize(); },
    pick: pickAt,
    get _refs() { return refs; },  // debug/test access (layout probes)
    redraw() { state.dirty = true; },
    screenPoint(kind, id) {
      const a = anchorFor(kind, id); if (!a) return null;
      const p = new THREE.Vector3(); if (kind === 'part') new THREE.Box3().setFromObject(a).getCenter(p); else a.getWorldPosition(p); p.project(camera);
      const r = canvas.getBoundingClientRect();
      return {x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, visible: p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1};
    },
    setVisible(show) {
      canvas.hidden = !show;
      if (show && !state.running) { state.running = true; requestAnimationFrame(frame); }
      if (!show) state.running = false;
      if (show) resize();
    },
    get badge() { return state.badge; },
    debugBox(name) { const o = rig.getObjectByName(name); if (!o) return null; const b = new THREE.Box3().setFromObject(o); const c = camera.position; return {min: b.min.toArray().map(n => +n.toFixed(3)), max: b.max.toArray().map(n => +n.toFixed(3)), cam: c.toArray().map(n => +n.toFixed(3)), tgt: controls.target.toArray().map(n => +n.toFixed(3))}; },
    get busy() { return Boolean(state.tween) || Boolean(state.cadBusy); },
    get cadReady() { return cadCache.size > 0 && cadApplied; },
    awaitCad() { return loadCadParts().then(() => { if (state.v && !cadApplied) { cadApplied = true; rebuild(state.v); applyState(); state.dirty = true; } return cadCache.size; }); }
  };
}

function buildShop(scene) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({color: '#465058', roughness: 0.34, metalness: 0.25}));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const lineMat = new THREE.MeshStandardMaterial({color: '#d8b13a', roughness: 0.6});
  for (const x of [-1.95, 1.95]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 9), lineMat); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.002, 0); scene.add(l); }
  const wall = new THREE.MeshStandardMaterial({color: '#1b242c', roughness: 0.9});
  const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 7), wall); back.position.set(0, 3.5, -5.5); scene.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(30, 7), wall); side.position.set(-6.5, 3.5, 0); side.rotation.y = Math.PI / 2; scene.add(side);
  const postMat = new THREE.MeshStandardMaterial({color: '#2f6fb3', roughness: 0.45, metalness: 0.5});
  const armMat = new THREE.MeshStandardMaterial({color: '#9aa3a9', roughness: 0.4, metalness: 0.8});
  for (const x of [-1.78, 1.78]) {
    scene.add(at(rbox(0.22, 3.3, 0.26, 0.03, postMat), x, 1.65, -0.35));
    scene.add(at(rbox(0.5, 0.06, 0.6, 0.02, postMat), x, 0.03, -0.35));
    for (const z of [-0.9, 0.2]) scene.add(at(rbox(0.9, 0.06, 0.1, 0.02, armMat), x * 0.72, 0.12, z, 0, Math.sign(x) * (z > 0 ? -0.3 : 0.3), 0));
  }
  scene.add(at(rbox(3.8, 0.12, 0.2, 0.03, postMat), 0, 3.32, -0.35));
  const chestMat = new THREE.MeshStandardMaterial({color: '#8f1f1f', roughness: 0.35, metalness: 0.4});
  const handle = new THREE.MeshStandardMaterial({color: '#c9d0d4', roughness: 0.2, metalness: 1});
  for (const [x, w] of [[-3.6, 1.4], [-2.0, 1.0], [3.4, 1.6]]) {
    scene.add(at(rbox(w, 1.0, 0.55, 0.03, chestMat), x, 0.5, -5.1));
    for (let i = 0; i < 5; i++) scene.add(at(rbox(w - 0.1, 0.012, 0.02, 0.004, handle), x, 0.18 + i * 0.17, -4.82));
  }
  const strip = new THREE.MeshBasicMaterial({color: '#f4f7ff'});
  for (const z of [-2, 0.5, 3]) { const lamp = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.12), strip); lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 5.2, z); scene.add(lamp); }
}
