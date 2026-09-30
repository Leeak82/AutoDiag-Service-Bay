import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const FAMILY = {f150: 'v6', civic: 'i4', duramax: 'diesel', prius: 'hybrid', dr650: 'single'};
const PAINT = {f150: '#8a3a28', civic: '#2c4f86', duramax: '#6a6248', prius: '#d7e2dc', dr650: '#c4552a'};

export function creditLine() {
  return '3D service bay uses original procedural geometry. The SVG drawing stays underneath as the tap layer.';
}

function metal(color, roughness = 0.42, metalness = 0.72) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}

function hose(points, radius, color) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 8, false), metal(color, 0.55, 0.15));
  mesh.castShadow = true;
  return mesh;
}

export function mountBay(wrap, vehicle, onPick) {
  const canvas = wrap.querySelector('#bay3d');
  if (!canvas) return null;
  canvas.hidden = false;
  const mobile = window.innerWidth <= 800;
  let quality = mobile ? 'low' : 'high';
  let orbiting = false;
  const renderer = new THREE.WebGLRenderer({canvas, antialias: !mobile, alpha: true, powerPreference: mobile ? 'low-power' : 'high-performance'});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#12181b');
  scene.fog = new THREE.Fog('#12181b', 11, 22);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.08, 40);
  const home = new THREE.Vector3(3.4, 2.15, 4.2);
  camera.position.copy(home);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.85, 0);
  controls.enableDamping = true;
  controls.enabled = false;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 1.6;
  controls.maxDistance = 9;
  const hemi = new THREE.HemisphereLight('#d5e4ea', '#2a2118', 0.72);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d2', 1.45);
  sun.position.set(4.5, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 18;
  sun.shadow.camera.left = -6;
  sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6;
  sun.shadow.camera.bottom = -6;
  scene.add(sun);
  const shop = new THREE.SpotLight('#ffe6bf', 18, 16, 0.55, 0.45, 1);
  shop.position.set(0.2, 5.2, 1.4);
  shop.target.position.set(0, 0.6, 0);
  scene.add(shop, shop.target);
  const fill = new THREE.PointLight('#9ec4ff', 4, 10);
  fill.position.set(-2.4, 1.6, 2);
  scene.add(fill);
  buildRoom(scene);
  let rig = new THREE.Group();
  scene.add(rig);
  const pickables = [];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let running = true;
  let dirty = true;
  let current = vehicle;

  function applyQuality() {
    const low = quality === 'low';
    renderer.shadowMap.enabled = !low;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sun.castShadow = !low;
    const ratio = low ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(ratio);
    resize();
  }

  function resize() {
    const w = wrap.clientWidth || 640;
    const h = wrap.clientHeight || 360;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function rebuild(next) {
    current = next;
    scene.remove(rig);
    rig.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        list.forEach(mat => {
          if (mat.map) mat.map.dispose();
          mat.dispose();
        });
      }
    });
    pickables.length = 0;
    rig = buildRig(next, pickables);
    scene.add(rig);
  }

  let lastRender = 0;
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const moving = orbiting || current?.key === 'RUNNING' || current?.key === 'CRANKING';
    if (!moving && !dirty) return;
    const budget = orbiting ? 33 : 250;
    if (!dirty && now - lastRender < budget) return;
    lastRender = now;
    dirty = false;
    const t = now / 1000;
    if (current?.key === 'RUNNING' || current?.key === 'CRANKING') {
      rig.position.y = Math.sin(t * (current.key === 'CRANKING' ? 48 : 36)) * 0.004;
    } else rig.position.y = 0;
    controls.enabled = orbiting;
    if (orbiting) controls.update();
    renderer.render(scene, camera);
  }

  let down = null;
  canvas.addEventListener('pointerdown', event => { down = {x: event.clientX, y: event.clientY}; });
  canvas.addEventListener('pointerup', event => {
    if (!orbiting || !down) return;
    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 7) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    if (hit?.object.userData?.id) onPick(hit.object.userData.kind, hit.object.userData.id);
  });
  window.addEventListener('resize', resize);
  rebuild(vehicle);
  applyQuality();
  requestAnimationFrame(frame);

  return {
    sync(next) {
      if (!next) return;
      if (next.spec?.id !== current?.spec?.id) rebuild(next);
      else {
        current = next;
        const hood = rig.getObjectByName('hoodPivot');
        const seat = rig.getObjectByName('seatPivot');
        const open = Boolean(next.hood);
        if (hood) hood.rotation.x = open ? -1.2 : -0.08;
        if (seat) seat.position.y = open ? 1.35 : 0.92;
        const engine = rig.getObjectByName('engine');
        if (engine && FAMILY[next.spec?.id] !== 'single') engine.visible = open;
      }
      dirty = true;
    },
    setVisible(show) {
      canvas.hidden = !show;
      if (show) resize();
      if (show && !running) {
        running = true;
        requestAnimationFrame(frame);
      } else running = Boolean(show);
    },
    setOrbit(on) {
      orbiting = Boolean(on);
      controls.enabled = orbiting;
    },
    goHome() {
      camera.position.copy(home);
      controls.target.set(0, 0.85, 0);
      controls.update();
    },
    look(position, target) {
      camera.position.set(...position);
      controls.target.set(...target);
      controls.update();
      renderer.render(scene, camera);
    },
    cycleQuality() {
      quality = quality === 'low' ? 'high' : 'low';
      applyQuality();
      return quality;
    }
  };
}

function tag(object, kind, id, pickables) {
  object.traverse(node => {
    if (!node.isMesh) return;
    node.userData.kind = kind;
    node.userData.id = id;
    node.castShadow = true;
    node.receiveShadow = true;
    pickables.push(node);
  });
  return object;
}

function box(w, h, d, material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

function cyl(r, h, material, seg = 16) {
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), material);
}

function boltAt(parent, x, y, z) {
  const bolt = cyl(0.028, 0.04, metal('#b7b1a4', 0.35, 0.85), 6);
  bolt.position.set(x, y, z);
  parent.add(bolt);
}

function buildRoom(scene) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), metal('#3a4144', 0.92, 0.04));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const wallMat = metal('#1c272c', 0.9, 0.02);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), wallMat);
  back.position.set(0, 3, -4.2);
  scene.add(back);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), wallMat);
  side.position.set(-5.2, 3, 0);
  side.rotation.y = Math.PI / 2;
  scene.add(side);
  for (const x of [-1.6, 1.7]) {
    const post = box(0.12, 3.2, 0.12, metal('#6e7872', 0.4, 0.6));
    post.position.set(x, 1.6, 1.55);
    post.castShadow = true;
    scene.add(post);
    const arm = box(0.1, 0.08, 1.1, metal('#8a938c', 0.35, 0.55));
    arm.position.set(x, 2.5, 1.05);
    scene.add(arm);
  }
}

function plate(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = '#101816';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#c3ee89';
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 108);
  g.fillStyle = '#e7edef';
  g.font = '600 42px sans-serif';
  g.fillText(text, 28, 78);
  const map = new THREE.CanvasTexture(canvas);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.29), new THREE.MeshStandardMaterial({map, roughness: 0.5, metalness: 0.05}));
  return mesh;
}

function buildRig(vehicle, pickables) {
  const id = vehicle?.spec?.id || 'f150';
  const family = FAMILY[id] || 'v6';
  const root = new THREE.Group();
  const paint = metal(PAINT[id] || '#445', 0.38, 0.25);
  if (family === 'single') buildBike(root, paint, pickables, vehicle);
  else buildCar(root, paint, pickables, vehicle, family);
  const badge = plate(vehicle?.spec?.badge || vehicle?.spec?.name || 'Service bay');
  badge.position.set(0, 0.22, 1.55);
  root.add(badge);
  return root;
}

function buildCar(root, paint, pickables, vehicle, family) {
  const body = new THREE.Group();
  const shell = box(2.15, 0.72, 4.1, paint);
  shell.position.set(0, 0.85, -0.7);
  body.add(shell);
  const cabin = box(1.9, 0.62, 1.5, metal('#1a242c', 0.2, 0.15));
  cabin.position.set(0, 1.45, -0.35);
  body.add(cabin);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 1.35), new THREE.MeshStandardMaterial({color: '#8fd0e0', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35}));
  glass.position.set(0, 1.5, -0.35);
  body.add(glass);
  for (const [x, z] of [[-0.95, 0.85], [0.95, 0.85], [-0.95, -1.7], [0.95, -1.7]]) {
    const tire = cyl(0.34, 0.22, metal('#17191a', 0.9, 0.05), 20);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(x, 0.34, z);
    body.add(tire);
  }
  root.add(body);
  const hoodPivot = new THREE.Group();
  hoodPivot.name = 'hoodPivot';
  hoodPivot.position.set(0, 1.15, 0.85);
  const hood = box(1.85, 0.06, 1.45, paint);
  hood.position.set(0, 0.05, 0.55);
  hoodPivot.add(hood);
  tag(hoodPivot, 'part', 'hood', pickables);
  hoodPivot.rotation.x = vehicle?.hood ? -1.2 : -0.08;
  root.add(hoodPivot);

  const engine = new THREE.Group();
  engine.name = 'engine';
  engine.visible = Boolean(vehicle?.hood);
  const blockMat = metal('#8b908c', 0.38, 0.78);
  const wide = family === 'v6' ? 0.72 : family === 'diesel' ? 0.78 : 0.52;
  const tall = family === 'diesel' ? 0.48 : 0.4;
  const block = box(wide, tall, family === 'i4' ? 0.62 : 0.7, blockMat);
  block.position.set(0, 0.95, 0.35);
  engine.add(block);
  for (const x of [-wide / 2 + 0.06, wide / 2 - 0.06]) {
    for (const z of [-0.18, 0.18]) boltAt(engine, x, 1.16, 0.35 + z);
  }
  const cover = box(wide * 0.82, 0.08, 0.42, metal('#2c3336', 0.45, 0.4));
  cover.position.set(0, 1.18, 0.35);
  engine.add(cover);
  tag(cover, 'part', 'cover', pickables);
  if (family === 'v6') {
    const bankL = box(0.16, 0.22, 0.5, metal('#9aa098', 0.4, 0.7));
    bankL.position.set(-0.28, 1.08, 0.35);
    bankL.rotation.z = 0.45;
    const bankR = bankL.clone();
    bankR.position.x = 0.28;
    bankR.rotation.z = -0.45;
    engine.add(bankL, bankR);
  }
  if (family === 'diesel') {
    const turbo = new THREE.Group();
    const snail = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 10, 18), metal('#5c6568', 0.35, 0.8));
    snail.position.set(0.32, 1.22, 0.15);
    const compressor = cyl(0.07, 0.08, metal('#c2c6c4', 0.3, 0.85));
    compressor.rotation.z = Math.PI / 2;
    compressor.position.set(0.42, 1.22, 0.15);
    turbo.add(snail, compressor);
    engine.add(turbo);
    engine.add(hose([[0.32, 1.22, 0.15], [0.55, 1.05, 0.4], [0.2, 0.85, 0.7]], 0.035, '#243028'));
  }
  if (family === 'hybrid') {
    const inverter = box(0.46, 0.28, 0.34, metal('#14343a', 0.4, 0.35));
    inverter.position.set(0.15, 1.28, 0.15);
    tag(inverter, 'part', 'inverter', pickables);
    engine.add(inverter);
    const pack = box(0.55, 0.22, 0.7, metal('#102018', 0.5, 0.2));
    pack.position.set(0, 0.55, -1.55);
    tag(pack, 'part', 'hvPack', pickables);
    root.add(pack);
    const cable = hose([[0.15, 1.15, 0.15], [0.45, 0.8, -0.2], [0.15, 0.68, -1.2]], 0.03, '#e07040');
    tag(cable, 'part', 'hvCable', pickables);
    root.add(cable);
    const iso = box(0.22, 0.06, 0.12, metal('#e07040', 0.4, 0.3));
    iso.position.set(-0.2, 1.22, 0.55);
    tag(iso, 'part', 'isolation', pickables);
    engine.add(iso);
    const ppe = box(0.18, 0.08, 0.12, metal('#3a2418', 0.7, 0.1));
    ppe.position.set(-0.7, 0.72, 0.9);
    tag(ppe, 'part', 'ppe', pickables);
    root.add(ppe);
    const plug = cyl(0.05, 0.08, metal('#f0d7a4', 0.4, 0.4), 8);
    plug.position.set(-0.45, 0.78, 0.9);
    tag(plug, 'part', 'lockout', pickables);
    root.add(plug);
  }
  const intake = box(0.28, 0.16, 0.22, metal('#20262a', 0.6, 0.2));
  intake.position.set(-wide / 2 - 0.05, 1.15, 0.15);
  tag(intake, 'part', 'intake', pickables);
  engine.add(intake);
  const coil = cyl(0.045, 0.16, metal('#241c18', 0.5, 0.25), 10);
  coil.position.set(-0.12, 1.32, 0.48);
  tag(coil, 'part', 'coilBody', pickables);
  engine.add(coil);
  const fuel = cyl(0.04, 0.05, metal('#c7dba6', 0.4, 0.3), 10);
  fuel.position.set(0.18, 1.28, 0.55);
  tag(fuel, 'part', 'fuelPort', pickables);
  engine.add(fuel);
  const cmp = cyl(0.04, 0.07, metal('#1c2428', 0.4, 0.4), 10);
  cmp.position.set(0.22, 1.24, 0.05);
  tag(cmp, 'part', family === 'v6' ? 'cmp' : 'servicePart', pickables);
  engine.add(cmp);
  const conn = box(0.12, 0.05, 0.08, metal('#111814', 0.55, 0.15));
  conn.position.set(0.05, 1.05, 0.68);
  tag(conn, 'part', 'connector', pickables);
  engine.add(conn);
  const fuses = box(0.22, 0.1, 0.16, metal('#243038', 0.6, 0.1));
  fuses.position.set(-0.55, 0.85, 0.95);
  tag(fuses, 'part', 'goFuses', pickables);
  root.add(fuses);
  const battery = new THREE.Group();
  const caseMesh = box(0.32, 0.2, 0.18, metal('#1d2420', 0.55, 0.15));
  caseMesh.position.set(family === 'hybrid' ? 0.85 : -0.85, 0.78, 0.55);
  battery.add(caseMesh);
  const postP = cyl(0.025, 0.04, metal('#c4554a', 0.3, 0.6));
  postP.position.set(caseMesh.position.x - 0.08, 0.9, 0.55);
  const postN = cyl(0.025, 0.04, metal('#222', 0.3, 0.6));
  postN.position.set(caseMesh.position.x + 0.08, 0.9, 0.55);
  battery.add(postP, postN);
  tag(caseMesh, 'part', 'battery', pickables);
  tag(postP, 'pin', 'bat+', pickables);
  tag(postN, 'pin', 'bat-', pickables);
  root.add(battery);
  engine.add(hose([[-0.2, 1.1, 0.2], [-0.45, 0.95, 0.45], [caseMesh.position.x, 0.9, 0.55]], 0.025, '#1a1a1a'));
  const loom = hose([[0.05, 1.05, 0.68], [0.3, 0.9, 0.9], [0.55, 0.75, 1.15]], 0.018, '#14181a');
  engine.add(loom);
  addPins(engine, pickables, family);
  root.add(engine);
}

function addPins(engine, pickables, family) {
  const pins = [
    ['ground', -0.2, 0.78, 0.9],
    ['coil', -0.12, 1.42, 0.48],
    ['injector', 0.05, 1.22, 0.62],
    ['cmp', 0.22, 1.3, 0.05]
  ];
  if (family === 'diesel') pins.push(['glow', -0.3, 1.05, 0.4]);
  if (family === 'hybrid') pins.push(['interlock', -0.2, 1.28, 0.55], ['resolver', 0.35, 1.2, 0.2]);
  const mat = new THREE.MeshStandardMaterial({color: '#c3ee89', emissive: '#6ea04a', emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.2});
  for (const [id, x, y, z] of pins) {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mat);
    tip.position.set(x, y, z);
    tag(tip, 'pin', id, pickables);
    engine.add(tip);
  }
}

function buildBike(root, paint, pickables, vehicle) {
  const frameMat = metal('#22262a', 0.4, 0.55);
  const frame = hose([[-0.2, 0.7, 0.2], [0.15, 0.95, -0.15], [0.45, 0.7, -0.55]], 0.035, '#22262a');
  root.add(frame);
  const tank = box(0.28, 0.16, 0.45, paint);
  tank.position.set(0.05, 1.02, -0.05);
  root.add(tank);
  const wheelGeo = new THREE.TorusGeometry(0.36, 0.06, 10, 24);
  for (const z of [0.85, -0.95]) {
    const wheel = new THREE.Mesh(wheelGeo, metal('#17191a', 0.85, 0.1));
    wheel.position.set(0, 0.36, z);
    root.add(wheel);
  }
  const seatPivot = new THREE.Group();
  seatPivot.name = 'seatPivot';
  const seat = box(0.22, 0.08, 0.48, metal('#3a2418', 0.7, 0.05));
  seat.position.set(-0.05, 0, -0.35);
  seatPivot.add(seat);
  seatPivot.position.y = vehicle?.hood ? 1.35 : 0.92;
  tag(seatPivot, 'part', 'hood', pickables);
  root.add(seatPivot);
  const jug = cyl(0.16, 0.28, metal('#c5c8c4', 0.32, 0.8), 20);
  jug.position.set(0.15, 0.78, 0.15);
  const head = box(0.28, 0.12, 0.28, metal('#9aa19c', 0.35, 0.75));
  head.position.set(0.15, 0.98, 0.15);
  for (const x of [-0.08, 0.08]) for (const z of [-0.08, 0.08]) boltAt(root, 0.15 + x, 1.05, 0.15 + z);
  const engine = new THREE.Group();
  engine.name = 'engine';
  engine.add(jug, head);
  const carb = box(0.12, 0.1, 0.14, metal('#5c5344', 0.5, 0.35));
  carb.position.set(-0.08, 0.86, 0.15);
  tag(carb, 'part', 'servicePart', pickables);
  engine.add(carb);
  const cap = cyl(0.04, 0.08, metal('#241c18', 0.5, 0.2), 8);
  cap.position.set(0.15, 1.1, 0.15);
  tag(cap, 'part', 'coilBody', pickables);
  engine.add(cap);
  const drain = cyl(0.03, 0.04, metal('#e6d7a4', 0.45, 0.25), 8);
  drain.position.set(-0.08, 0.78, 0.28);
  tag(drain, 'part', 'fuelPort', pickables);
  engine.add(drain);
  const pickup = cyl(0.035, 0.05, metal('#1c2428', 0.4, 0.4), 8);
  pickup.position.set(0.28, 0.7, 0.05);
  tag(pickup, 'pin', 'pickup', pickables);
  engine.add(pickup);
  const fuse = box(0.12, 0.05, 0.08, metal('#243038', 0.6, 0.1));
  fuse.position.set(-0.2, 0.7, -0.15);
  tag(fuse, 'part', 'goFuses', pickables);
  engine.add(fuse);
  root.add(engine);
  const coilPin = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), new THREE.MeshStandardMaterial({color: '#c3ee89', emissive: '#6ea04a', emissiveIntensity: 0.35}));
  coilPin.position.set(0.15, 1.16, 0.15);
  tag(coilPin, 'pin', 'coil', pickables);
  root.add(coilPin);
}
