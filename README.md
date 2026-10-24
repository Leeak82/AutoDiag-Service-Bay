# AutoDiag · Service Bay

**Live app:** https://auto-diag-service-bay.onrender.com  
**Repository:** https://github.com/Leeak82/AutoDiag-Service-Bay  
**Validated checkpoint:** Node tests cover the vehicle catalog, fault measurements, scoring, progression, and the original F-150 bay. Desktop and 390×844 touch acceptance runs cover the live service bay.

An original hands-on automotive diagnostic trainer. The bay still opens on a 2014 Ford F-150 3.5L that cranks but will not start. Garage adds more vehicles — a gas sedan, a diesel pickup, a hybrid, and a carbureted motorcycle — each with its own specs and fault library. Diagnose through connected instruments, carry out a repair, and verify the result. Self-study unlocks vehicles and jobs with workshop XP. Instructor mode opens the whole library.

The earlier `/root/pinokio/api/Auto_Diag` contained specifications but no executable application. This implementation retains that scenario and its evidence, diagnostic-quality scoring, ordered repair, and verification requirements. It uses original SVG vehicle/tool artwork and dependency-free browser/Node code.

## Launch

Open the hosted app directly:

https://auto-diag-service-bay.onrender.com

The Render deployment uses the same application source and server as the repository and exposes `/api/health`, `/api/scenario`, and `/api/replay` publicly.

## Start locally

In Pinokio, choose **Install**, then **Start**. **Enter service bay** opens the running application. No production dependencies are downloaded.

Without Pinokio (Node 18+):

```sh
cd app
npm run setup
npm start
```

The server respects the `PORT` and `HOST` environment variables. By default it listens on all interfaces and prints a localhost URL for convenient same-device use.

**Update** pulls this launcher's configured Git upstream and reruns setup. **Reset setup** removes only the generated installation marker, never app source. Browser progress is separate; use **How to work → Start a fresh practice session** to reset a case.

## Share or clone

This repository is public, so another tester can launch the hosted app or clone it directly:

```sh
git clone https://github.com/Leeak82/AutoDiag-Service-Bay.git
cd AutoDiag-Service-Bay/app
npm run setup
npm start
```

The browser simulator is dependency-free at runtime apart from Node 18+ and can also be launched through Pinokio using the included launcher scripts. Browser progress is stored locally on each tester's device.

## Working in the bay

- Choose **Hand**, then touch the hood latch. Remove the access cover to reach the lower engine.
- **Cabin / OBD:** select Scan tool and connect its cable to the physical OBD-II port. Turn ignition ON, select DTCs, and inspect LIVE data. Hold CRANK to engage the starter; release it to stop.
- **DVOM:** select a mode, then drag red and black probes onto terminal circles. On touch screens, tap a lead and then a terminal. Connected leads remain live while changing ignition state.
- **Scope:** connect signal and ground leads, choose voltage/time scales, and crank. CKP, CMP, injector and coil control points produce state-dependent traces.
- **Test light:** connect tip and ground clip. The lamp responds to loaded circuit voltage.
- **Fuel gauge:** connect the hose to the engine-bay fuel port, then turn ignition ON.
- **Compression:** key OFF, lift coil 1, remove the plug with the 16 mm socket, remove the fuel-pump relay, attach the gauge to the bore, then crank. Reinstall everything afterward.
- **Spark tester:** key OFF, lift coil 1, attach tester to it, and place its ground clip on engine ground. Crank to observe pulses.
- **Wiring:** touch a wire to trace it. C101 and C200 latches are interactive, with accessible harness terminals. Isolate both connectors and switch key OFF for signal-wire continuity.
- Remove/install fuses and relays by hand after opening the fuse-box cover. Use the 10 mm wrench on the battery clamp.
- Repair parts through their actual latch, retaining bolt and bore. The 8 mm socket has loosen/tighten directions. Three turns remove or seat the retaining bolt. Remove a released sensor by hand; choose the replacement part to install it.
- After repair, start the engine, inspect live RPM, clear stored codes, let the engine run at least five seconds, and select DTCs to rescan. Then close the work order. A correct repair still will not verify or pay until the job’s key tests (spark, fuel, compression, and the rest of `proof.test`) are on the notes. Closing without that proof is refused once and scores a deduction.

Zoom with + / − and drag empty scene space to pan. Tool tray collapses. Service information and evidence live in drawers. The browser saves progress automatically. Export the service record from Field notes.

## Career garage

**Garage** in the header is the progression layer. It tracks workshop XP, a shop title, and which vehicles and jobs are open.

- **Self-study** starts at level 1 (Lot Porter). The F-150 and Civic are available immediately. The DR650 and the diesel pickup open at level 2. The Prius opens at level 3. Harder jobs on a vehicle wait for a higher level. The first verified pass of a job awards that job’s XP once. Later attempts keep the best score and still show up in result history.
- **Instructor** unlocks every vehicle and job for assignment or practice. Results are still recorded. XP is still awarded only the first time a job is verified.
- Progress for the open bay is stored in this browser under `autodiag-v1`. Career XP and history are stored separately under `autodiag-career-v1`. The shop wallet, owned tools, volume, and the waiting-customer board live under `autodiag-play-v1`. A fresh practice session does not wipe the garage or the wallet.
- **Waiting customers** is a queue of several jobs at once, with a difficulty tier, a pay offer, and a patience bar. Another customer arrives over time. Taking a card puts that vehicle in the bay. Releasing a car before the root cause is fixed, or leaving an unfinished job for a different one, books a comeback: shop pay drops $25, the customer comes back unhappy, and the offer is lower.
- **Tool crib** spends the persistent wallet. Smoke machine, lab scope, pressure transducer, scan plus, lift, fuel/rail gauge, and HV insulation tester each produce a real reading. The starter scope stays free. Buying a tool does not pay the streak by itself. The Prius insulation job needs the HV tester, gloves, and the service plug; pulling that plug blocks READY until it is seated again. The 12V interlock and resolver jobs do not open the pack.
- The DR650 uses cockpit, seat, and the fuse panel under the seat. It has no ECM, so a correct repair is proved on the tach, not on a codes page. Each car has its own cabin, fuse box, and lower-engine drawing.

The XP curve (150, then +100 each level) and the idea of unlocking vehicles and jobs come from the user’s GearShift Garage project in the [Leeak82 profile repo](https://github.com/Leeak82/Leeak82). This app does not use that project’s windowed desktop, scripted step list, login, or novelty job. [MechanicSim](https://github.com/Leeak82/MechanicSim) is private and was not readable from this environment (`repository not found`), so nothing was copied from it. The bay’s existing tools, evidence, and repair choreography stayed the diagnostic system.

## Add a vehicle

New vehicles are data in `app/public/catalog.js`. Add one object to `VEHICLES`. You do not need a new class if the vehicle can be described with the component ids and repair procedures already in the bay.

```js
{
  id: 'example',
  name: '2012 Example Sedan',
  badge: 'EXAMPLE · 2.0L',
  platform: 'gas-sedan', // gas-sedan, gas-truck, diesel-pickup, hybrid, motorcycle
  engine: '2.0L I4',
  kind: 'car',           // car, truck, motorcycle
  theme: 'silver',       // blue, silver, green, teal, orange
  obd: 'obd2',           // obd2, or none for a carbureted bike
  fuelSystem: 'gas',     // gas, diesel, carburetor
  rpmSource: 'ckp',      // ckp, or pickup
  requiresPcm: true,
  minLevel: 1,
  restV: 12.6, crankV: 10.5, runV: 14.1,
  idleRpm: 700, crankRpm: 200,
  fuelPsi: 50, fuelPsiLow: 15, fuelMin: 35,
  fuelLabel: 'Fuel rail pressure',
  compression: 170, compressionLow: 90, compressionMin: 120,
  refV: 5.0, groundDrop: 0.04, badGround: 1.4,
  blurb: 'One sentence a student reads on the garage card.',
  systems: [{name: 'Fuel', detail: 'Pump, filter'}],
  components: [['fuelFilter', 'fuel-filter']],
  labels: {connector: 'C20', fuseName: 'ECM fuse'}
}
```

Every vehicle already includes battery, fuse, relay, CKP, CMP, coil, plug, and PCM. `components` adds only the extra parts that scenarios will fault. Use these ids — each one already changes measurements and starting:

| Id | What a fault does |
| --- | --- |
| `ckp` | Scanner RPM stays 0 while cranking. Repair with `sensor-bolt`. |
| `cmp` | RPM is real, but the engine will not start. |
| `fuse` | No module power, no 5V reference, no scan communication. |
| `fuelFilter` | Rail or lift pressure falls to `fuelPsiLow`. |
| `groundStrap` | Sensor ground drop rises to `badGround` and the crank signal fails. |
| `coil` | No spark. Repair with procedure `coil`. |
| `map` | MAP voltage/kPa sticks high. The engine can still run. |
| `ect` | ECT reports −40 °C and about 4.85 V. The engine can still run. |
| `glowRelay` | Glow supply stays 0 V on a cold key-on. |
| `frp` | Lift-pump pressure can still be normal while injection is inhibited. |
| `rings` | Compression uses `compressionLow` and the engine will not start. |
| `battery` | Resting and cranking voltage use `weakRest` / `weakCrank`. |
| `interlock` | 12V interlock sense stays 0 V. Hybrid will not reach READY. |
| `resolver` | Resolver signal stays 0 V. Hybrid will not reach READY. |
| `killSwitch` | Tach can still move. Spark is dead. |
| `carb` | Bowl feed drops to 0. |
| `pickup` | Tach and spark both go away. |

`labels` only replaces on-screen names (hood latch, connector, fuse, coil, schematic title). `pinLabels` replaces meter captions. Extra test pins (`glow`, `map`, `ect`, `interlock`, `resolver`, `pickup`) appear on every job for a vehicle that has that component, so a pin is not a hint about the fault. `engineFamily` is `v6`, `i4`, `diesel`, `hybrid`, or `single` and picks the bay drawing and the synthesized engine sound. Diesel vehicles can set `railPrime`, `railCrank`, `railRun`, `railStuck`, and `railLow`; the lift-pump reading stays `fuelPsi`, and the rail gauge uses `fuelLabel: 'High-pressure rail'`. `stateLabels` can rename `RUNNING` — the Prius shows READY.

Set `kind` to `motorcycle` for the side-view bay. Carbureted bikes use `obd: 'none'`, `fuelSystem: 'carburetor'`, and `rpmSource: 'pickup'`.

## Add a scenario

Add one object to `SCENARIOS` in the same file. Point `vehicleId` at the vehicle. Do not put the failed part in the title or the complaint; `cause` is shown only after the job is closed.

```js
{
  id: 'example-filter-01',
  vehicleId: 'example',
  category: 'mechanical', // electrical, mechanical, or sensor
  minLevel: 1,
  xp: 140,
  title: 'Cranks, no start, no codes',
  customer: 'A. Student',
  mileage: 80000,
  difficulty: 'Technician',
  complaint: 'What the customer says, with no answer in it.',
  faults: [{component: 'fuelFilter', condition: 'failed'}],
  codes: [], // or [{code: 'P0087', description: 'Fuel rail pressure too low'}]
  repair: {procedure: 'service-part', component: 'fuelFilter', part: 'Fuel filter'},
  proof: {confirm: ['complaint'], test: ['complaint', 'fuel', 'rpm']},
  cause: 'Shown in field notes only after a verified repair.'
}
```

`faults` entries are either `{component, condition}` or `{circuit, condition}`. Conditions are the same set the meter already understands: `healthy`, `failed`, `open circuit`, `short to ground`, `short to power`, `high resistance`, `intermittent`, `disconnected`.

`repair.procedure` is one of:

- `sensor-bolt` — connector, 8 mm bolt, three turns, parts tray. Use it for `ckp`.
- `service-part` — hood open, remove by hand, install from the parts tray.
- `fuse` — fuse box, pull the failed fuse, install a replacement.
- `coil` — lift the coil, install the replacement.
- `battery` — 10 mm wrench on the negative clamp, then the replacement battery.
- `circuit` — wiring view, install the repair jumper. Use a `circuit` fault, not a component.

`proof.test` lists evidence ids the workflow rail expects before it will leave the test step. Closing the order also requires those ids, except `complaint`, `dtc`, and `rpm`, to already be on the notes. The bay records them when the student actually measures:

| Evidence id | Recorded when |
| --- | --- |
| `complaint` | They crank and the starter turns the engine |
| `dtc` | A stored code is on the scanner |
| `rpm` | Live RPM/tach while cranking |
| `reference`, `refMissing` | 5V reference present, or missing |
| `ground` | Sensor ground drop |
| `signal`, `continuity` | CKP AC signal, or the isolated signal wire |
| `fuel` | Fuel gauge with the key on |
| `spark` | Spark tester while cranking |
| `compression` | Compression gauge reaches the cylinder’s result |
| `glow`, `map`, `ect`, `interlock`, `resolver`, `pickup` | DC volts on that pin |
| `battery` | Battery voltage |

Scoring pays a bonus when confirm → scan → measure → repair happens in that order. Replacing a part before the scan, before a measurement, or when it is the wrong part adds deductions. The meter’s current-input fuse still adds a deduction if the leads are placed across a voltage.

After adding a vehicle or scenario, run `npm test` from `app/`. The catalog tests require every vehicle to have at least five scenarios and at least one electrical, one mechanical, and one sensor job.

## Playing the bay

The shop meter above the workflow shows elapsed time, the shop wallet, customer satisfaction, and a measurement streak. A verified close banks `score × 2 − minutes × 3` into a wallet that stays across jobs and pays for the smoke machine in the garage. In-job measurements still add a small purse. Reading the complaint or a code does not count as a measurement and does not build the streak. A wrong part breaks the streak and drops satisfaction. The diagnostic score stays 0–100; the one-time missing-proof deduction is the only shop rule that changes it.

- Drag the hood upward to open it and downward to close it. The access cover and fuse lid follow the same direction. A tap still works, and a drag uses the hand even if the meter is selected.
- Drag multimeter leads, the scope, the test light, the scan-tool cable, and gauge hoses onto the highlighted terminals. A lead that was parked on another view stops reading until you go back.
- Turn the KEY dial: left is OFF, a short right is ON, and a far right is a spring-loaded START that returns when you let go. OFF / ON / hold CRANK do the same thing.
- The meter has a dial face. Fuel, compression, the diesel rail, the scope trace, and live data move with the vehicle.
- Mute and Motion sit on the shop meter. Motion also follows the browser’s reduced-motion setting until you choose otherwise. Engine crank, idle, starter, and shop noise are layered oscillators, not recordings.
- A first visit shows a four-step walkthrough: hood, key, scan tool, one real measurement. Skip leaves it finished.
- Garage lists badges, best scores, and the daily challenge. The daily job uses the browser’s local date. Verifying it adds wallet pay once. Several badges announce one after another.
- Orange hybrid parts stay locked until the gloves go on and the service plug is pulled with the key off. The Prius 12V battery is in the trunk. The motorcycle cabin, underside, and wiring views are the bike, not the car dash.
- Closing a verified order can show a level-up banner when workshop XP crosses a level.
- Garage can export and import a progress file. That file is this browser’s save. A real account would need sign-in and a database, which this bay does not have.

Vehicle pictures and customer portraits are original SVG. The F-150 bay is the catalog 3.5L V6. The diesel Silverado is the V8. Car cabin, fuse, and lower-engine views still share one service layout. The scope stays in the starter kit; the paid tool is the smoke machine.

## Model and boundaries

`app/public/simulation.js` implements Vehicle → Systems → Components → Connectors → Pins → Circuits. Scenarios inject faults; tools query the same model that determines starting, stalling, RPM, power and pressure. Conditions include healthy, failed, open circuit, short to ground, short to power, high resistance, intermittent and disconnected. Ignition states are KEY OFF, KEY ON, CRANKING, RUNNING and STALLED.

The original F-150 crankshaft-sensor job still covers battery voltage, P0335, cranking RPM, fuel pressure, reference voltage, ground drop, a missing CKP waveform, isolated signal-wire resistance, ordered replacement, running RPM, and a post-clear rescan. Other jobs reuse that measurement model with their own specs and faults. Evidence is earned by performed observations. Untested replacement parts and incorrect meter current connections reduce diagnostic-quality scoring. A closed job awards workshop XP into the career garage.

This is a simplified educational model. Geometry, terminal IDs, fastener sizes, and access procedures are original training abstractions, **not OEM service information**. Scope traces model pulse timing and amplitude rather than a full electromagnetic solver. New vehicles that reuse the component ids and repair procedures above are data. A new physical behavior still needs a small change in `simulation.js`.

## Programmatic API

The HTTP API is stateless. Browser sessions use their own model; API calls do not change an open player's vehicle.

- `GET /api/health` reports readiness.
- `GET /api/vehicles` returns the public catalog: vehicles, jobs, and unlock levels, without faults or causes.
- `GET /api/scenario` returns the default F-150 work order without the injected fault. `GET /api/scenario?id=<scenario id>` returns that job the same way.
- `POST /api/replay` runs an ordered action list through a fresh copy of the simulator. Include `scenarioId` to replay a job other than the default.

Hosted API base:

```text
https://auto-diag-service-bay.onrender.com
```

Action types: `act` (`target`, `tool`), `ignition` (`key`), `tick` (`ms`, max 10000), `release`, `measure` (`mode`, `red`, `black`), `scope` (`red`, `black`), `scan` (`page`), `clear`, and `finish`. Measurements require actual probe IDs; manipulation actions enforce prerequisites. Response: `results`, `state`, `evidence`, `verified`, `score`.

JavaScript:

```js
const base = 'https://auto-diag-service-bay.onrender.com';
const result = await fetch(`${base}/api/replay`, {
  method: 'POST', headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({actions: [
    {type: 'ignition', key: 'KEY ON'},
    {type: 'measure', mode: 'dc', red: 'bat+', black: 'bat-'}
  ]})
}).then(r => r.json());
console.log(result.results);
```

## Tests

```sh
cd app
npm test
```

Browser acceptance tests use Playwright as an optional development tool:

```sh
npm install --no-save --package-lock=false playwright@1.55.1
npx playwright install chromium
TEST_URL=http://127.0.0.1:PORT node test/browser.mjs
TEST_URL=http://127.0.0.1:PORT node test/tools-browser.mjs
TEST_URL=http://127.0.0.1:PORT node test/mobile-layout.mjs
```

See `docs/WORKLOG.md` for launcher references, inspection findings and validation results.

## Support

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-support-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/anthonyleebuilds)
