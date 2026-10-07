// Vehicle and fault catalog. Add a vehicle or a scenario here — the bay, scan tool,
// meter, and scoring read this data. Supported component ids are listed in the README.
// Do not put answer text in the work-order fields the player sees before the job is closed.

export const DEFAULT_SCENARIO_ID = 'f150-ckp-01';
// What a new or migrated player lands on (the Razr build). DEFAULT_SCENARIO_ID stays the engine/test fixture.
export const PLAYER_DEFAULT_SCENARIO_ID = 'c300-coil-02';

const F150_LABELS = {
  hood: 'PULL HOOD LATCH',
  hoodOpen: 'HOOD RAISED',
  sensor: 'CRANKSHAFT POSITION SENSOR',
  sensorEmpty: 'SENSOR BORE · EMPTY',
  connector: 'C101',
  obd: 'OBD-II · 16 PIN',
  obdOn: 'OBD-II · CONNECTED',
  fuse: 'F27 / PCM',
  fuseName: 'F27',
  relay: 'FUEL PUMP',
  relayName: 'Fuel pump relay',
  fuel: 'FUEL PORT',
  coil: 'COIL 1',
  access: 'ACCESS COVER',
  accessOpen: 'ACCESS OPEN',
  schematic: 'ENGINE MANAGEMENT / CKP CIRCUIT'
};

export const VEHICLES = [
  {
    id: 'f150',
    name: '2014 Ford F-150',
    badge: 'F-150 · 3.5L',
    platform: 'gas-truck',
    engine: '3.5L V6',
    engineFamily: 'v6',
    kind: 'truck',
    theme: 'blue',
    obd: 'obd2',
    fuelSystem: 'gas',
    rpmSource: 'ckp',
    requiresPcm: true,
    minLevel: 1,
    restV: 12.56, crankV: 10.65, runV: 14.2, weakRest: 11.1, weakCrank: 8.2,
    idleRpm: 735, crankRpm: 210,
    fuelPsi: 42, fuelPsiLow: 14, fuelMin: 30, fuelLabel: 'Fuel rail pressure',
    compression: 165, compressionLow: 90, compressionMin: 120,
    refV: 5.02, groundDrop: 0.04, badGround: 1.42, ectC: 86, mapKpa: 38,
    blurb: 'Gas V6 in a light truck. Port-style fuel pressure, coil-near-plug ignition, and a three-wire crank sensor.',
    systems: [
      {name: '12V power', detail: 'Battery, F27, grounds'},
      {name: 'Fuel', detail: 'Pump, relay, filter'},
      {name: 'Sensors', detail: 'Crank speed, cam sync, coolant'},
      {name: 'Ignition', detail: 'Coil and plug'}
    ],
    components: [['fuelFilter', 'fuel-filter'], ['groundStrap', 'ground']],
    labels: F150_LABELS
  },
  {
    id: 'civic',
    name: '2018 Honda Civic',
    badge: 'CIVIC · 1.5T',
    platform: 'gas-sedan',
    engine: '1.5L turbo I4',
    engineFamily: 'i4',
    kind: 'car',
    theme: 'silver',
    obd: 'obd2',
    fuelSystem: 'gas',
    rpmSource: 'ckp',
    requiresPcm: true,
    minLevel: 1,
    restV: 12.48, crankV: 10.4, runV: 14.1, weakRest: 11.2, weakCrank: 8.0,
    idleRpm: 680, crankRpm: 240,
    fuelPsi: 58, fuelPsiLow: 18, fuelMin: 40, fuelLabel: 'Fuel rail pressure',
    compression: 180, compressionLow: 95, compressionMin: 130,
    refV: 5.0, groundDrop: 0.03, badGround: 1.65, ectC: 90, mapKpa: 34,
    blurb: 'Turbo gas sedan. Higher rail pressure than the truck, a MAP sensor, and coil-on-plug ignition.',
    systems: [
      {name: '12V power', detail: 'Battery and PCM fuse'},
      {name: 'Fuel', detail: 'In-tank pump and filter'},
      {name: 'Air metering', detail: 'Intake pressure'},
      {name: 'Ignition', detail: 'Coil-on-plug'}
    ],
    components: [['fuelFilter', 'fuel-filter'], ['map', 'map-sensor'], ['ect', 'temp-sensor']],
    labels: {
      ...F150_LABELS,
      sensor: 'CRANKSHAFT POSITION SENSOR',
      connector: 'C12',
      fuse: 'PCM FUSE',
      fuseName: 'PCM fuse',
      schematic: 'ENGINE MANAGEMENT / CIVIC',
      coil: 'COIL 1'
    },
    pinLabels: {sig: 'C12 · 2 · CKP SIG', ref: 'C12 · 1 · 5V REF', gnd: 'C12 · 3 · LOW REF'}
  },
  {
    id: 'duramax',
    name: '2015 Chevrolet Silverado 2500',
    badge: '2500 · 6.6L',
    platform: 'diesel-pickup',
    engine: '6.6L diesel V8',
    engineFamily: 'diesel',
    kind: 'truck',
    theme: 'green',
    obd: 'obd2',
    fuelSystem: 'diesel',
    rpmSource: 'ckp',
    requiresPcm: true,
    minLevel: 2,
    restV: 12.4, crankV: 9.6, runV: 13.9, weakRest: 11.0, weakCrank: 7.8,
    idleRpm: 700, crankRpm: 170,
    fuelPsi: 8, fuelPsiLow: 0, fuelMin: 4, fuelLabel: 'High-pressure rail',
    railPrime: 5100, railCrank: 6200, railRun: 18200, railStuck: 24800, railLow: 400,
    compression: 460, compressionLow: 210, compressionMin: 320,
    refV: 5.0, groundDrop: 0.04, badGround: 1.5, ectC: 82, mapKpa: 100,
    blurb: 'Diesel pickup. Glow plugs for cold start, a lift pump feeding a high-pressure rail, and much higher compression than a gas engine.',
    systems: [
      {name: 'Glow', detail: 'Relay and plug supply'},
      {name: 'Fuel', detail: 'Lift pump and rail sensor'},
      {name: 'Mechanical', detail: 'Cylinder compression'},
      {name: 'Sensors', detail: 'Crank speed and fuel pressure'}
    ],
    components: [['glowRelay', 'glow-relay'], ['frp', 'rail-sensor'], ['rings', 'rings'], ['fuelFilter', 'fuel-filter']],
    labels: {
      ...F150_LABELS,
      sensor: 'CRANKSHAFT POSITION SENSOR',
      connector: 'C140',
      fuse: 'ECM FUSE',
      fuseName: 'ECM fuse',
      relay: 'LIFT PUMP',
      relayName: 'Lift pump relay',
      fuel: 'LIFT PUMP TAP',
      coil: 'INJECTOR 1',
      schematic: 'DIESEL MANAGEMENT / TRAINING SCHEMATIC'
    }
  },
  {
    id: 'prius',
    name: '2016 Toyota Prius',
    badge: 'PRIUS · HYBRID',
    platform: 'hybrid',
    engine: '1.8L hybrid',
    engineFamily: 'hybrid',
    kind: 'car',
    theme: 'teal',
    obd: 'obd2',
    fuelSystem: 'gas',
    rpmSource: 'ckp',
    requiresPcm: true,
    minLevel: 3,
    restV: 12.7, crankV: 10.8, runV: 14.0, weakRest: 11.05, weakCrank: 8.1,
    idleRpm: 980, crankRpm: 230,
    fuelPsi: 48, fuelPsiLow: 12, fuelMin: 30, fuelLabel: 'Fuel rail pressure',
    compression: 175, compressionLow: 80, compressionMin: 120,
    refV: 5.0, groundDrop: 0.02, badGround: 1.3, ectC: 88, mapKpa: 32,
    stateLabels: {RUNNING: 'READY'},
    blurb: 'Hybrid sedan. A healthy 12V battery wakes the car. READY waits on the 12V wake-up, the motor position signal, and the gas engine.',
    systems: [
      {name: '12V aux', detail: 'Auxiliary battery in the trunk'},
      {name: 'High voltage', detail: 'Inverter, battery, and orange cables'},
      {name: 'Drive signals', detail: 'What the car checks before it moves'},
      {name: 'Gas engine', detail: 'Compression and coolant'}
    ],
    components: [['interlock', 'interlock'], ['resolver', 'resolver'], ['ect', 'temp-sensor'], ['rings', 'rings'], ['isolation', 'isolation']],
    labels: {
      ...F150_LABELS,
      connector: 'C16',
      fuse: 'ECU-IG',
      fuseName: 'ECU-IG fuse',
      schematic: 'HYBRID CONTROL / TRAINING SCHEMATIC',
      fuel: 'FUEL TAP'
    }
  },
  {
    id: 'dr650',
    name: '2006 Suzuki DR650SE',
    badge: 'DR650 · SINGLE',
    platform: 'motorcycle',
    engine: '650cc carbureted single',
    engineFamily: 'single',
    kind: 'motorcycle',
    theme: 'orange',
    obd: 'none',
    fuelSystem: 'carburetor',
    rpmSource: 'pickup',
    requiresPcm: false,
    minLevel: 2,
    restV: 12.7, crankV: 10.2, runV: 13.8, weakRest: 10.4, weakCrank: 7.2,
    idleRpm: 1450, crankRpm: 280,
    fuelPsi: 2, fuelPsiLow: 0, fuelMin: 1, fuelLabel: 'Carb bowl feed',
    compression: 150, compressionLow: 60, compressionMin: 110,
    refV: 5.0, groundDrop: 0.04, badGround: 1.2, ectC: 80,
    blurb: 'Carbureted single. No ECM and no DTCs — spark, fuel, compression, and the kill circuit are the whole diagnosis.',
    systems: [
      {name: 'Ignition', detail: 'Spark circuit under the tank'},
      {name: 'Fuel', detail: 'Carburetor bowl'},
      {name: 'Mechanical', detail: 'Compression'},
      {name: '12V', detail: 'Battery and the fuse panel under the seat'}
    ],
    components: [['pickup', 'pickup'], ['killSwitch', 'kill-switch'], ['carb', 'carburetor'], ['rings', 'rings'], ['airFilter', 'air-filter'], ['clutchSwitch', 'clutch-switch']],
    labels: {
      hood: 'LIFT SEAT',
      hoodOpen: 'SEAT RAISED',
      sensor: 'PICKUP COIL',
      sensorEmpty: 'PICKUP BORE · EMPTY',
      connector: 'CDI PLUG',
      obd: 'TACH / TEST LEAD',
      obdOn: 'TACH LEAD · ON',
      fuse: 'MAIN FUSE',
      fuseName: 'Main fuse',
      relay: 'FUEL SHUTOFF',
      relayName: 'Fuel shutoff',
      fuel: 'CARB DRAIN',
      coil: 'PLUG CAP',
      access: 'SIDE COVER',
      accessOpen: 'SIDE COVER OFF',
      schematic: 'MAGNETO IGNITION / TRAINING SCHEMATIC'
    },
    pinLabels: {
      ground: 'Frame ground',
      coil: 'Plug cap backprobe',
      pickup: 'Pickup coil',
      sig: 'CDI · SIG',
      ref: 'CDI · REF',
      gnd: 'CDI · LOW',
      pcm: 'CDI input',
      cmp: 'Pickup sense'
    }
  },
  {
    id: 'c300',
    name: '2012 Chrysler 300-style sedan',
    badge: '300 · 3.6L V6',
    platform: 'fullsize-sedan',
    engine: '3.6L DOHC V6',
    engineFamily: 'v6',
    kind: 'car',
    theme: 'silver',
    obd: 'obd2',
    fuelSystem: 'gas',
    rpmSource: 'ckp',
    requiresPcm: true,
    minLevel: 1,
    restV: 12.55, crankV: 10.3, runV: 14.2, weakRest: 11.2, weakCrank: 8.1,
    idleRpm: 650, crankRpm: 220,
    fuelPsi: 58, fuelPsiLow: 15, fuelMin: 40, fuelLabel: 'Fuel rail pressure',
    compression: 185, compressionLow: 95, compressionMin: 135,
    refV: 5.0, groundDrop: 0.03, badGround: 1.6, ectC: 92, mapKpa: 32,
    blurb: 'Full-size rear-drive sedan with a 3.6L DOHC V6. Composite upper intake, coil-on-plug, and an integrated power module (IPM) under the hood.',
    systems: [
      {name: '12V power', detail: 'Battery and IPM fuses 4 / 28 / 31'},
      {name: 'Fuel', detail: 'In-tank pump, IPM cavity 28'},
      {name: 'Ignition', detail: 'Coil-on-plug, six coils'},
      {name: 'Sensors', detail: 'CKP / CMP on shared 5V references'}
    ],
    components: [['fuelFilter', 'fuel-filter'], ['map', 'map-sensor'], ['ect', 'temp-sensor']],
    labels: {
      ...F150_LABELS,
      sensor: 'CRANKSHAFT POSITION SENSOR',
      connector: 'CKP',
      fuse: 'IPM 31',
      fuseName: 'Engine module fuse',
      relay: 'FUEL PUMP',
      relayName: 'Fuel pump relay',
      schematic: 'ENGINE MANAGEMENT / 3.6L V6 / F855 5V REF',
      coil: 'COIL 1'
    },
    pinLabels: {sig: 'CKP · 2 · SIG', ref: 'CKP · 1 · 5V REF (F855)', gnd: 'CKP · 3 · LOW REF'}
  }
];

function job(partial) {
  return {
    difficulty: 'Technician',
    xp: 140,
    minLevel: 1,
    customer: 'Walk-in',
    mileage: 80000,
    signalProfile: 'ckp',
    codes: [],
    freeze: null,
    diagramPins: [],
    proof: {confirm: ['complaint'], test: ['complaint']},
    ...partial
  };
}

export const SCENARIOS = [
  job({
    id: 'f150-ckp-01', vehicleId: 'f150', category: 'sensor', minLevel: 1, xp: 140,
    title: 'Cranks normally · won’t start',
    customer: 'J. Hale', mileage: 98640, difficulty: 'Technician',
    complaint: 'Truck stalled once yesterday. This morning the engine cranks normally but will not start.',
    faults: [{component: 'ckp', condition: 'failed'}],
    codes: [{code: 'P0335', description: 'Crankshaft position sensor A circuit'}],
    freeze: {dtc: 'P0335', rpm: '0 RPM', coolant: '86 °C', note: 'Stored snapshot from original stall event.'},
    repair: {procedure: 'sensor-bolt', component: 'ckp', part: 'CKP sensor'},
    proof: {confirm: ['complaint'], test: ['dtc', 'rpm', 'reference', 'ground', 'signal', 'continuity']},
    cause: 'The crankshaft position sensor had failed. Reference, ground, and the signal wire were intact, so replacing the sensor was the justified repair.'
  }),
  job({
    id: 'f150-fuse-02', vehicleId: 'f150', category: 'electrical', minLevel: 1, xp: 120,
    title: 'No module power',
    customer: 'R. Patel', mileage: 120440, difficulty: 'Apprentice',
    complaint: 'Truck will not start and the scan tool cannot talk to the PCM. It happened after a jump-start.',
    faults: [{component: 'fuse', condition: 'failed'}],
    repair: {procedure: 'fuse', component: 'fuse', part: 'F27 fuse'},
    proof: {confirm: ['complaint'], test: ['complaint', 'refMissing']},
    cause: 'F27, the PCM supply fuse, was open. The control module had no power, so there was no communication and no 5V reference.'
  }),
  job({
    id: 'f150-filter-03', vehicleId: 'f150', category: 'mechanical', minLevel: 2, xp: 140,
    title: 'Cranks, no start, no codes',
    customer: 'L. Brooks', mileage: 141002, difficulty: 'Technician',
    complaint: 'Truck cranks at normal speed and sets no warning light. It has been losing power for a week and now will not start.',
    faults: [{component: 'fuelFilter', condition: 'failed'}],
    repair: {procedure: 'service-part', component: 'fuelFilter', part: 'Fuel filter'},
    proof: {confirm: ['complaint'], test: ['complaint', 'fuel', 'rpm']},
    cause: 'The fuel filter was restricted. Rail pressure stayed below what the injectors need, and the PCM had no related code.'
  }),
  job({
    id: 'f150-cmp-04', vehicleId: 'f150', category: 'sensor', minLevel: 2, xp: 160,
    title: 'RPM present, still no start',
    customer: 'D. Okonkwo', mileage: 87330, difficulty: 'Technician',
    complaint: 'Truck cranks, sometimes catches, then stalls. The tach moves when it fires. The light came on during the last stall.',
    comeback: true,
    faults: [{component: 'cmp', condition: 'intermittent'}],
    codes: [{code: 'P0340', description: 'Camshaft position sensor circuit'}],
    freeze: {dtc: 'P0340', rpm: '210 RPM', coolant: '70 °C', note: 'Cranking snapshot. Crank speed was present.'},
    repair: {procedure: 'service-part', component: 'cmp', part: 'CMP sensor'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'rpm', 'cam']},
    cause: 'The camshaft position sensor dropped out with vibration. Crank speed was real, so the engine could catch, then the missing cam sync stalled it.'
  }),
  job({
    id: 'f150-ground-05', vehicleId: 'f150', category: 'electrical', minLevel: 2, xp: 160,
    title: 'Cranks, sensor code, good battery',
    customer: 'S. Nguyen', mileage: 110250, difficulty: 'Technician',
    complaint: 'Truck cranks strongly but will not start. A crank-sensor code is stored. Battery tests were “fine” at a parts store.',
    faults: [{component: 'groundStrap', condition: 'failed'}],
    codes: [{code: 'P0335', description: 'Crankshaft position sensor A circuit'}],
    freeze: {dtc: 'P0335', rpm: '0 RPM', coolant: '91 °C', note: 'Stall snapshot.'},
    repair: {procedure: 'service-part', component: 'groundStrap', part: 'G101 ground strap'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'ground']},
    cause: 'G101 had a high-resistance ground. The sensor reference was present, but the ground drop pulled the crank signal out of range.'
  }),

  job({
    id: 'c300-ckp-01', vehicleId: 'c300', category: 'sensor', minLevel: 1, xp: 150,
    title: 'Big sedan cranks, will not start',
    customer: 'R. Okafor', mileage: 96340, difficulty: 'Technician',
    complaint: 'The 300 cranks normally but will not fire. It stumbled on the highway yesterday, then died in the driveway this morning.',
    faults: [{component: 'ckp', condition: 'failed'}],
    codes: [{code: 'P0335', description: 'Crankshaft position sensor A circuit'}],
    freeze: {dtc: 'P0335', rpm: '0 RPM', coolant: '88 °C', note: 'Cranking snapshot.'},
    repair: {procedure: 'sensor-bolt', component: 'ckp', part: 'CKP sensor'},
    proof: {confirm: ['complaint'], test: ['dtc', 'rpm', 'reference', 'ground', 'signal', 'continuity']},
    cause: 'The crankshaft position sensor had failed. The F855 5V reference, ground and signal wiring tested good.'
  }),
  job({
    id: 'c300-coil-02', vehicleId: 'c300', category: 'electrical', minLevel: 1, xp: 130,
    title: 'Cranks with a misfire code',
    customer: 'A. Shah', mileage: 61500, difficulty: 'Apprentice',
    complaint: 'Car cranks and almost starts, then nothing. The light flashes. It smelled like raw fuel once.',
    faults: [{component: 'coil', condition: 'failed'}],
    codes: [{code: 'P0301', description: 'Cylinder 1 misfire'}],
    freeze: {dtc: 'P0301', rpm: '240 RPM', coolant: '88 °C', note: 'Cranking misfire snapshot.'},
    repair: {procedure: 'coil', component: 'coil', part: 'Cylinder 1 coil'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'spark']},
    cause: 'The cylinder 1 coil had failed open. Spark was absent at that coil while the rest of the start system still cranked.'
  }),
  job({
    id: 'c300-filter-03', vehicleId: 'c300', category: 'mechanical', minLevel: 2, xp: 140,
    title: 'Long crank, no codes',
    customer: 'K. Ito', mileage: 99010, difficulty: 'Technician',
    complaint: 'Sedan takes a long crank and now will not start. No light. The customer just bought it from an auction.',
    faults: [{component: 'fuelFilter', condition: 'failed'}],
    repair: {procedure: 'service-part', component: 'fuelFilter', part: 'Fuel filter'},
    proof: {confirm: ['complaint'], test: ['complaint', 'fuel', 'rpm']},
    cause: 'The fuel filter was clogged. Rail pressure was far below the turbo engine’s requirement and no code was set.'
  }),
  job({
    id: 'c300-map-04', vehicleId: 'c300', category: 'sensor', minLevel: 2, xp: 150,
    title: 'Runs, but the trim is wrong',
    customer: 'P. Rossi', mileage: 54020, difficulty: 'Technician',
    complaint: 'Car starts and idles, but it surges and the light is on. Fuel economy fell off last month.',
    comeback: true,
    faults: [{component: 'map', condition: 'intermittent'}],
    codes: [{code: 'P0106', description: 'Manifold pressure sensor range'}],
    freeze: {dtc: 'P0106', rpm: '680 RPM', coolant: '90 °C', note: 'Idle snapshot with an implausible MAP reading.'},
    diagramPins: ['map'],
    repair: {procedure: 'service-part', component: 'map', part: 'MAP sensor'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'map']},
    cause: 'The MAP sensor was stuck reading atmosphere. The engine could still idle, but fuel control was wrong until the sensor was replaced.'
  }),
  job({
    id: 'c300-ground-05', vehicleId: 'c300', category: 'electrical', minLevel: 3, xp: 170,
    title: 'Sensor code, still no start',
    customer: 'E. Clark', mileage: 128440, difficulty: 'Lead',
    complaint: 'Car cranks, no start, crank-sensor code. A sensor was already replaced at another shop and it still will not start.',
    faults: [{circuit: 'sensorGround', condition: 'high resistance'}],
    codes: [{code: 'P0335', description: 'Crankshaft position sensor A circuit'}],
    freeze: {dtc: 'P0335', rpm: '0 RPM', coolant: '84 °C', note: 'After a sensor was replaced elsewhere.'},
    repair: {procedure: 'circuit', component: null, part: 'Sensor ground repair'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'ground']},
    cause: 'The sensor ground was high resistance. A new crank sensor could not fix a circuit that still dropped too much voltage.'
  }),
  job({
    id: 'civic-ckp-01', vehicleId: 'civic', category: 'sensor', minLevel: 1, xp: 140,
    title: 'Sedan cranks, will not start',
    customer: 'M. Alvarez', mileage: 74210, difficulty: 'Technician',
    complaint: 'Civic cranks at normal speed and will not fire. The light has been on since it stalled in traffic.',
    faults: [{component: 'ckp', condition: 'failed'}],
    codes: [{code: 'P0335', description: 'Crankshaft position sensor A circuit'}],
    freeze: {dtc: 'P0335', rpm: '0 RPM', coolant: '90 °C', note: 'Cranking snapshot.'},
    repair: {procedure: 'sensor-bolt', component: 'ckp', part: 'CKP sensor'},
    proof: {confirm: ['complaint'], test: ['dtc', 'rpm', 'reference', 'ground', 'signal', 'continuity']},
    cause: 'The Civic crankshaft position sensor had failed. The 5V reference, ground, and signal wire tested within range.'
  }),
  job({
    id: 'civic-coil-02', vehicleId: 'civic', category: 'electrical', minLevel: 1, xp: 130,
    title: 'Cranks with a misfire code',
    customer: 'A. Shah', mileage: 61500, difficulty: 'Apprentice',
    complaint: 'Car cranks and almost starts, then nothing. The light flashes. It smelled like raw fuel once.',
    faults: [{component: 'coil', condition: 'failed'}],
    codes: [{code: 'P0301', description: 'Cylinder 1 misfire'}],
    freeze: {dtc: 'P0301', rpm: '240 RPM', coolant: '88 °C', note: 'Cranking misfire snapshot.'},
    repair: {procedure: 'coil', component: 'coil', part: 'Cylinder 1 coil'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'spark']},
    cause: 'The cylinder 1 coil had failed open. Spark was absent at that coil while the rest of the start system still cranked.'
  }),
  job({
    id: 'civic-filter-03', vehicleId: 'civic', category: 'mechanical', minLevel: 2, xp: 140,
    title: 'Long crank, no codes',
    customer: 'K. Ito', mileage: 99010, difficulty: 'Technician',
    complaint: 'Sedan takes a long crank and now will not start. No light. The customer just bought it from an auction.',
    faults: [{component: 'fuelFilter', condition: 'failed'}],
    repair: {procedure: 'service-part', component: 'fuelFilter', part: 'Fuel filter'},
    proof: {confirm: ['complaint'], test: ['complaint', 'fuel', 'rpm']},
    cause: 'The fuel filter was clogged. Rail pressure was far below the turbo engine’s requirement and no code was set.'
  }),
  job({
    id: 'civic-map-04', vehicleId: 'civic', category: 'sensor', minLevel: 2, xp: 150,
    title: 'Runs, but the trim is wrong',
    customer: 'P. Rossi', mileage: 54020, difficulty: 'Technician',
    complaint: 'Car starts and idles, but it surges and the light is on. Fuel economy fell off last month.',
    comeback: true,
    faults: [{component: 'map', condition: 'intermittent'}],
    codes: [{code: 'P0106', description: 'Manifold pressure sensor range'}],
    freeze: {dtc: 'P0106', rpm: '680 RPM', coolant: '90 °C', note: 'Idle snapshot with an implausible MAP reading.'},
    diagramPins: ['map'],
    repair: {procedure: 'service-part', component: 'map', part: 'MAP sensor'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'map']},
    cause: 'The MAP sensor was stuck reading atmosphere. The engine could still idle, but fuel control was wrong until the sensor was replaced.'
  }),
  job({
    id: 'civic-ground-05', vehicleId: 'civic', category: 'electrical', minLevel: 3, xp: 170,
    title: 'Sensor code, still no start',
    customer: 'E. Clark', mileage: 128440, difficulty: 'Lead',
    complaint: 'Car cranks, no start, crank-sensor code. A sensor was already replaced at another shop and it still will not start.',
    faults: [{circuit: 'sensorGround', condition: 'high resistance'}],
    codes: [{code: 'P0335', description: 'Crankshaft position sensor A circuit'}],
    freeze: {dtc: 'P0335', rpm: '0 RPM', coolant: '84 °C', note: 'After a sensor was replaced elsewhere.'},
    repair: {procedure: 'circuit', component: null, part: 'Sensor ground repair'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'ground']},
    cause: 'The sensor ground was high resistance. A new crank sensor could not fix a circuit that still dropped too much voltage.'
  }),

  job({
    id: 'duramax-glow-01', vehicleId: 'duramax', category: 'electrical', minLevel: 2, xp: 150,
    title: 'Cold diesel, long crank',
    customer: 'H. Bauer', mileage: 186200, difficulty: 'Technician',
    complaint: 'Diesel truck cranks a long time when cold and will not start this morning. It ran fine yesterday afternoon once warm.',
    comeback: true,
    faults: [{component: 'glowRelay', condition: 'intermittent'}],
    codes: [{code: 'P0380', description: 'Glow plug circuit'}],
    freeze: {dtc: 'P0380', rpm: '170 RPM', coolant: '5 °C', note: 'Cold-start snapshot.'},
    diagramPins: ['glow'],
    repair: {procedure: 'service-part', component: 'glowRelay', part: 'Glow plug relay'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'glow']},
    cause: 'The glow relay had failed. Glow-plug supply stayed at 0V on a cold key-on, so the diesel would not light off.'
  }),
  job({
    id: 'duramax-ckp-02', vehicleId: 'duramax', category: 'sensor', minLevel: 2, xp: 150,
    title: 'Diesel cranks, no tach',
    customer: 'C. Mendoza', mileage: 154880, difficulty: 'Technician',
    complaint: 'Truck cranks with a good battery and the tach stays at zero. It stalled pulling a grade.',
    faults: [{component: 'ckp', condition: 'failed'}],
    codes: [{code: 'P0335', description: 'Crankshaft position sensor A circuit'}],
    freeze: {dtc: 'P0335', rpm: '0 RPM', coolant: '78 °C', note: 'Stall snapshot.'},
    repair: {procedure: 'sensor-bolt', component: 'ckp', part: 'CKP sensor'},
    proof: {confirm: ['complaint'], test: ['dtc', 'rpm', 'reference', 'ground', 'signal', 'continuity']},
    cause: 'The diesel crankshaft position sensor had failed. Without that signal the ECM would not command injection.'
  }),
  job({
    id: 'duramax-rings-03', vehicleId: 'duramax', category: 'mechanical', minLevel: 3, xp: 180,
    title: 'Cranks, smokes, no start',
    customer: 'The Quarry (fleet)', mileage: 241550, difficulty: 'Lead',
    complaint: 'High-mile diesel spins fast, pops once, and will not keep running. Oil level is normal. No warning light.',
    faults: [{component: 'rings', condition: 'failed'}],
    repair: {procedure: 'service-part', component: 'rings', part: 'Cylinder 1 ring service'},
    proof: {confirm: ['complaint'], test: ['complaint', 'compression']},
    cause: 'Cylinder 1 compression was far below what this diesel needs to ignite. A ring service restored compression. This is a training stand-in, not a full teardown procedure.'
  }),
  job({
    id: 'duramax-frp-04', vehicleId: 'duramax', category: 'sensor', minLevel: 3, xp: 170,
    title: 'Still no start after a pump job',
    customer: 'N. Fischer', mileage: 132040, difficulty: 'Lead',
    complaint: 'Diesel cranks, no start. Another shop already replaced the lift pump. The light is on.',
    faults: [{component: 'frp', condition: 'failed'}],
    codes: [{code: 'P0193', description: 'Fuel rail pressure sensor circuit high'}],
    freeze: {dtc: 'P0193', rpm: '170 RPM', coolant: '74 °C', note: 'Rail command looked implausible while cranking.'},
    repair: {procedure: 'service-part', component: 'frp', part: 'Rail pressure sensor'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'fuel']},
    cause: 'The rail-pressure sensor had failed high. The lift pump pressure was actually present, so another pump would not have fixed the no-start.'
  }),
  job({
    id: 'duramax-fuse-05', vehicleId: 'duramax', category: 'electrical', minLevel: 3, xp: 130,
    title: 'Diesel, no communication',
    customer: 'B. Adeyemi', mileage: 99000, difficulty: 'Apprentice',
    complaint: 'Truck will not crank the injectors and the scan tool shows no response. It was driven through deep water yesterday.',
    faults: [{component: 'fuse', condition: 'failed'}],
    repair: {procedure: 'fuse', component: 'fuse', part: 'ECM fuse'},
    proof: {confirm: ['complaint'], test: ['complaint', 'refMissing']},
    cause: 'The ECM fuse was open. Without module power there is no 5V reference and no injector command.'
  }),

  job({
    id: 'prius-12v-01', vehicleId: 'prius', category: 'electrical', minLevel: 3, xp: 140,
    title: 'No READY, dim displays',
    customer: 'S. Cho', mileage: 118300, difficulty: 'Technician',
    complaint: 'Hybrid will not go to READY. Displays flicker. It sat in an airport lot for three weeks.',
    faults: [{component: 'battery', condition: 'failed'}],
    codes: [{code: 'P0562', description: 'System voltage low'}],
    freeze: {dtc: 'P0562', rpm: '0 RPM', coolant: '22 °C', note: 'Auxiliary battery was low at key-on.'},
    repair: {procedure: 'battery', component: 'battery', part: '12V auxiliary battery'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'battery']},
    cause: 'The 12V auxiliary battery was weak. The hybrid could not close its start sequence until that battery was replaced. The orange HV cables were not part of this job.'
  }),
  job({
    id: 'prius-interlock-02', vehicleId: 'prius', category: 'electrical', minLevel: 3, xp: 160,
    title: 'No READY after the body shop',
    customer: 'Fleet 12', mileage: 86040, difficulty: 'Lead',
    complaint: 'Car will not READY after a body shop visit. The hybrid warning is on. Nobody opened the high-voltage battery.',
    faults: [{component: 'interlock', condition: 'failed'}],
    codes: [{code: 'P0A0D', description: 'High voltage interlock circuit'}],
    freeze: {dtc: 'P0A0D', rpm: '0 RPM', coolant: '40 °C', note: 'Interlock sense was open at power-up.'},
    diagramPins: ['interlock'],
    repair: {procedure: 'service-part', component: 'interlock', part: 'Interlock loop connector'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'interlock']},
    cause: 'The 12V interlock sense circuit was open. READY is inhibited until that loop is closed. This scenario never asks you to open an HV pack.'
  }),
  job({
    id: 'prius-rings-03', vehicleId: 'prius', category: 'mechanical', minLevel: 4, xp: 180,
    title: 'Cranks on the gas engine, no fire',
    customer: 'Y. Nakamura', mileage: 167220, difficulty: 'Lead',
    complaint: 'When the gas engine is commanded it cranks and will not start. Compression feels uneven at the tailpipe. No new codes.',
    faults: [{component: 'rings', condition: 'failed'}],
    repair: {procedure: 'service-part', component: 'rings', part: 'Cylinder 1 ring service'},
    proof: {confirm: ['complaint'], test: ['complaint', 'compression']},
    cause: 'The gas engine had low compression on cylinder 1, so it could not start when commanded. Ring service is represented here as a single training repair.'
  }),
  job({
    id: 'prius-resolver-04', vehicleId: 'prius', category: 'sensor', minLevel: 4, xp: 180,
    title: 'No READY, warning at a light',
    customer: 'L. Grant', mileage: 94080, difficulty: 'Lead',
    complaint: 'Hybrid warning came on at a light and the car will not READY. The gas engine does not crank.',
    faults: [{component: 'resolver', condition: 'failed'}],
    codes: [{code: 'P0A3F', description: 'Drive motor resolver circuit'}],
    freeze: {dtc: 'P0A3F', rpm: '0 RPM', coolant: '70 °C', note: 'Resolver signal missing at start.'},
    diagramPins: ['resolver'],
    repair: {procedure: 'service-part', component: 'resolver', part: 'Resolver sensor'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'resolver']},
    cause: 'The motor resolver had failed. The car will not READY without a believable motor-position signal.'
  }),
  job({
    id: 'prius-ect-05', vehicleId: 'prius', category: 'sensor', minLevel: 4, xp: 150,
    title: 'READY, but it runs rich',
    customer: 'A. Berg', mileage: 102215, difficulty: 'Technician',
    complaint: 'Car will READY and drive, but fuel trims are high and the light is on. Cold starts smell rich even in summer.',
    comeback: true,
    faults: [{component: 'ect', condition: 'intermittent'}],
    codes: [{code: 'P0118', description: 'Engine coolant temperature circuit high'}],
    freeze: {dtc: 'P0118', rpm: '980 RPM', coolant: '-40 °C', note: 'Coolant reported frozen while the engine was hot.'},
    diagramPins: ['ect'],
    repair: {procedure: 'service-part', component: 'ect', part: 'ECT sensor'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'ect']},
    cause: 'The coolant sensor was open and reported a frozen engine. The car could still READY, but fuel control stayed in a cold-start strategy.'
  }),
  job({
    id: 'prius-isolation-06', vehicleId: 'prius', category: 'electrical', minLevel: 4, xp: 190,
    title: 'READY refused after standing water',
    customer: 'W. Okada', mileage: 121440, difficulty: 'Lead',
    complaint: 'Hybrid will not go to READY after sitting in standing water. The warning lamp is on. The customer did not open any orange parts.',
    faults: [{component: 'isolation', condition: 'failed'}],
    codes: [{code: 'P0AA6', description: 'Hybrid battery voltage system isolation'}],
    freeze: {dtc: 'P0AA6', rpm: '0 RPM', coolant: '40 °C', note: 'Isolation dropped after the car sat in water.'},
    repair: {procedure: 'service-part', component: 'isolation', part: 'HV insulation service'},
    proof: {confirm: ['complaint'], test: ['complaint', 'dtc', 'insulation']},
    cause: 'The HV insulation had fallen below the service limit. The reading only appears with the insulation tester, gloves on, and the service plug pulled. The 12V jobs on this car do not use that gate.'
  }),

  job({
    id: 'dr650-kill-01', vehicleId: 'dr650', category: 'electrical', minLevel: 2, xp: 120,
    title: 'Bike cranks, will not fire',
    customer: 'T. Rivera', mileage: 18420, difficulty: 'Apprentice',
    complaint: 'Motorcycle cranks on the button and will not fire. The rider dropped it on the right side last weekend.',
    comeback: true,
    faults: [{component: 'killSwitch', condition: 'intermittent'}],
    repair: {procedure: 'service-part', component: 'killSwitch', part: 'Kill switch'},
    proof: {confirm: ['complaint'], test: ['complaint', 'spark']},
    cause: 'The kill switch was shorting the ignition to ground. The pickup still produced a tach signal, and there was no spark at the plug.'
  }),
  job({
    id: 'dr650-carb-02', vehicleId: 'dr650', category: 'mechanical', minLevel: 2, xp: 140,
    title: 'Sat all winter, will not run',
    customer: 'Camp fleet', mileage: 22110, difficulty: 'Technician',
    complaint: 'Carbureted single sat all winter. It cranks and will not run.',
    faults: [{component: 'carb', condition: 'failed'}],
    repair: {procedure: 'service-part', component: 'carb', part: 'Carburetor jet service'},
    proof: {confirm: ['complaint'], test: ['complaint', 'spark', 'fuel']},
    cause: 'The carburetor jet was varnished shut. Spark was present and the bowl was not feeding fuel until the jet was serviced.'
  }),
  job({
    id: 'dr650-pickup-03', vehicleId: 'dr650', category: 'sensor', minLevel: 3, xp: 150,
    title: 'Bike cranks, tach stays still',
    customer: 'J. Cole', mileage: 31004, difficulty: 'Technician',
    complaint: 'Bike cranks and will not fire. It died on a washboard road. The tach does not move.',
    faults: [{component: 'pickup', condition: 'failed'}],
    diagramPins: ['pickup'],
    repair: {procedure: 'service-part', component: 'pickup', part: 'Pickup coil'},
    proof: {confirm: ['complaint'], test: ['complaint', 'spark', 'pickup']},
    cause: 'The magnetic pickup coil was open. Without that pulse the CDI had no spark trigger and the tach stayed at zero.'
  }),
  job({
    id: 'dr650-rings-04', vehicleId: 'dr650', category: 'mechanical', minLevel: 3, xp: 160,
    title: 'Coughs, will not keep running',
    customer: 'D. Singh', mileage: 40220, difficulty: 'Technician',
    complaint: 'Single cranks and only coughs. A previous owner said it uses a little oil.',
    faults: [{component: 'rings', condition: 'failed'}],
    repair: {procedure: 'service-part', component: 'rings', part: 'Piston ring service'},
    proof: {confirm: ['complaint'], test: ['complaint', 'compression', 'spark']},
    cause: 'Compression was too low to fire the single. Spark and fuel were already proven, so the ring service was the repair that matched the test.'
  }),
  job({
    id: 'dr650-battery-05', vehicleId: 'dr650', category: 'electrical', minLevel: 3, xp: 110,
    title: 'Clicking start, dim lamp',
    customer: 'M. Ellis', mileage: 15660, difficulty: 'Apprentice',
    complaint: 'Bike used to start. Now the lamp dims and it will not spin fast enough to fire. It has a carburetor, not a check-engine light.',
    faults: [{component: 'battery', condition: 'failed'}],
    repair: {procedure: 'battery', component: 'battery', part: '12V battery'},
    proof: {confirm: ['complaint'], test: ['complaint', 'battery']},
    cause: 'The battery was down. Cranking voltage collapsed, so the CDI could not fire even though the carburetor was not the cause.'
  })
];

export const VEHICLE_MAP = Object.fromEntries(VEHICLES.map(v => [v.id, v]));
export const SCENARIO_MAP = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));

export const COMPONENT_ROLES = [
  'battery', 'fuse', 'fuel-relay', 'rpm-sensor', 'cam-sensor', 'ignition-coil', 'spark-plug', 'pcm',
  'fuel-filter', 'ground', 'map-sensor', 'temp-sensor', 'glow-relay', 'rings', 'rail-sensor',
  'interlock', 'resolver', 'kill-switch', 'carburetor', 'pickup', 'fuel-pump',
  'isolation', 'air-filter', 'clutch-switch'
];

export function getVehicle(id) {
  return VEHICLE_MAP[id] || null;
}

export function getScenario(id) {
  if (!id) return SCENARIO_MAP[DEFAULT_SCENARIO_ID];
  return SCENARIO_MAP[id] || null;
}

export function scenariosFor(vehicleId) {
  return SCENARIOS.filter(s => s.vehicleId === vehicleId);
}

export function publicScenarioView(id) {
  const job = getScenario(id);
  if (!job) return null;
  const vehicle = getVehicle(job.vehicleId);
  return {
    id: job.id,
    vehicle: vehicle.name,
    engine: vehicle.engine,
    platform: vehicle.platform,
    kind: vehicle.kind,
    complaint: job.complaint,
    title: job.title,
    category: job.category,
    difficulty: job.difficulty,
    customer: job.customer,
    mileage: job.mileage
  };
}

export function publicCatalog() {
  return VEHICLES.map(vehicle => ({
    id: vehicle.id,
    name: vehicle.name,
    badge: vehicle.badge,
    platform: vehicle.platform,
    engine: vehicle.engine,
    kind: vehicle.kind,
    minLevel: vehicle.minLevel,
    blurb: vehicle.blurb,
    systems: vehicle.systems,
    scenarios: scenariosFor(vehicle.id).map(job => ({
      id: job.id,
      title: job.title,
      category: job.category,
      difficulty: job.difficulty,
      complaint: job.complaint,
      minLevel: job.minLevel,
      xp: job.xp
    }))
  }));
}
