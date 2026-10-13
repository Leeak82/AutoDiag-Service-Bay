import {fuseEffects, getFuseByCavity} from './oemReference.js';
import {DEFAULT_SCENARIO_ID, getScenario, getVehicle} from './catalog.js';

export const STATES = ['KEY OFF','KEY ON','CRANKING','RUNNING','STALLED'];
export const CONDITIONS = ['healthy','failed','open circuit','short to ground','short to power','high resistance','intermittent','disconnected'];

const _defaultJob = getScenario(DEFAULT_SCENARIO_ID);
const _defaultVehicle = getVehicle(_defaultJob.vehicleId);
export const scenario = {
  id: _defaultJob.id,
  vehicle: _defaultVehicle.name,
  engine: _defaultVehicle.engine,
  complaint: _defaultJob.complaint,
  faults: _defaultJob.faults.map(f => ({target: f.component || f.target, condition: f.condition}))
};

export const pins = {
  'bat+':{label:'Battery +',circuit:'battery'},'bat-':{label:'Battery −',circuit:'ground'},
  ground:{label:'Engine ground G101',circuit:'ground'},
  ref:{label:'C101 · 1 · 5V REF',circuit:'reference',side:'harness'},
  sig:{label:'C101 · 2 · CKP SIG',circuit:'signal',side:'harness'},
  gnd:{label:'C101 · 3 · LOW REF',circuit:'sensorGround',side:'harness'},
  pcm:{label:'C200 · 21 · CKP input',circuit:'signal',side:'pcm'},
  cmp:{label:'CMP signal backprobe',circuit:'cam'},
  injector:{label:'Injector control backprobe',circuit:'injector'},
  coil:{label:'Coil control backprobe',circuit:'ignition'},
  fuseIn:{label:'F27 supply',circuit:'battery'},fuseOut:{label:'F27 output',circuit:'fused'},
  ipm4a:{label:'IPM 4 · 30A starter · test pt A',circuit:'battery'},ipm4b:{label:'IPM 4 · 30A starter · test pt B',circuit:'battery'},
  ipm28a:{label:'IPM 28 · 25A fuel pump · test pt A',circuit:'battery'},ipm28b:{label:'IPM 28 · 25A fuel pump · test pt B',circuit:'battery'},
  ipm31a:{label:'IPM 31 · 25A engine module · test pt A',circuit:'battery'},ipm31b:{label:'IPM 31 · 25A engine module · test pt B',circuit:'battery'},
  ect:{label:'ECT signal',circuit:'ect'},
  map:{label:'MAP signal',circuit:'map'},
  glow:{label:'Glow plug supply',circuit:'glow'},
  interlock:{label:'HV interlock sense (12V)',circuit:'interlock'},
  resolver:{label:'Resolver signal',circuit:'resolver'},
  pickup:{label:'Pickup coil',circuit:'pickup'}
};

const CIRCUIT_IDS = ['battery','ground','reference','signal','sensorGround','cam','injector','ignition','fused','ect','map','glow','interlock','resolver','pickup'];
const BASE_PARTS = [['battery','battery'],['fuse','fuse'],['relay','fuel-relay'],['ckp','rpm-sensor'],['cmp','cam-sensor'],['coil','ignition-coil'],['plug','spark-plug'],['pcm','pcm']];
export const MEASURE_IDS = new Set(['battery','batteryCrank','reference','ground','signal','signalRestored','continuity','fuel','compression','spark','glow','ect','map','interlock','resolver','pickup','refMissing']);
export const SERVICE_NAMES = {
  fuelFilter: 'Fuel filter',
  groundStrap: 'Ground strap',
  map: 'MAP sensor',
  glowRelay: 'Glow relay',
  frp: 'Rail sensor',
  rings: 'Rings',
  interlock: 'Interlock',
  resolver: 'Resolver',
  ect: 'Coolant sensor',
  carb: 'Carburetor',
  killSwitch: 'Kill switch',
  pickup: 'Pickup coil',
  cmp: 'CMP sensor',
  isolation: 'HV insulation point',
  airFilter: 'Air filter',
  clutchSwitch: 'Clutch switch'
};

export function pinLabel(vehicle, id) {
  return vehicle?.spec?.pinLabels?.[id] || pins[id]?.label || id;
}

export class Circuit {
  constructor(id,condition='healthy'){this.id=id;this.condition=condition;}
  conducts(t=0){return !['failed','open circuit','disconnected'].includes(this.condition) && !(this.condition==='intermittent' && Math.floor(t/1200)%2===0);}
  voltage(nominal,battery,t){if(this.condition==='short to ground')return 0;if(this.condition==='short to power')return battery;if(!this.conducts(t))return null;return this.condition==='high resistance'?nominal*0.35:nominal;}
  resistance(t){return this.conducts(t)?(this.condition==='high resistance'?180:0.3):Infinity;}
}
export class Component {constructor(id,role,condition='healthy'){this.id=id;this.role=role||id;this.condition=condition;this.installed=true;}}
export class Connector {constructor(id,pinIds){this.id=id;this.pins=pinIds;this.connected=true;}}

export class Vehicle {
  constructor(saved, scenarioId){
    const sid = scenarioId || saved?.scenarioId || DEFAULT_SCENARIO_ID;
    const job = getScenario(sid);
    if(!job) throw new Error('Unknown scenario '+sid);
    const spec = getVehicle(job.vehicleId);
    if(!spec) throw new Error('Unknown vehicle '+job.vehicleId);
    this.scenarioId = job.id;
    this.spec = spec;
    this.scenario = job;
    this.jobTitle = job.title;
    this.proof = job.proof;
    this.repair = {
      procedure: job.repair.procedure,
      component: job.repair.component,
      part: job.repair.part,
      needsBolt: job.repair.procedure === 'sensor-bolt',
      needsConnector: job.repair.procedure === 'sensor-bolt' ? 'ckp' : null
    };
    const parts = [...BASE_PARTS];
    for(const pair of spec.components || []) if(!parts.some(p => p[0] === pair[0])) parts.push(pair);
    this.systems = {
      power: parts.filter(p => ['battery','fuse','ground'].includes(p[1])).map(p => p[0]),
      engine: parts.filter(p => ['rpm-sensor','cam-sensor','ignition-coil','spark-plug','rings','pickup'].includes(p[1])).map(p => p[0]),
      fuel: parts.filter(p => ['fuel-relay','fuel-filter','carburetor','fuel-pump','rail-sensor'].includes(p[1])).map(p => p[0]),
      management: parts.filter(p => ['pcm','map-sensor','temp-sensor','glow-relay','interlock','resolver','kill-switch'].includes(p[1])).map(p => p[0])
    };
    this.components = Object.fromEntries(parts.map(([id,role]) => [id, new Component(id, role)]));
    this.connectors = {ckp:new Connector(spec.labels?.connector || 'C101', ['ref','sig','gnd']), pcm:new Connector('C200', ['pcm'])};
    this.circuits = Object.fromEntries(CIRCUIT_IDS.map(id => [id, new Circuit(id)]));
    this.key = 'KEY OFF'; this.openFuses = new Set(); this.ipmPulled = new Set(); this.ipmInspected = null; this.hood = false; this.cover = true; this.fuseCover = true; this.bolt = 3; this.boltDirection = 'loosen'; this.compressionPeak = 0; this.obd = false; this.batteryConnected = true; this.ppe = false; this.lockedOut = false;
    // 300 CKP (factory procedure): reached from underneath, behind belly pan + heat shield, 10 mm bolt, oiled O-ring, flush seat.
    this.ckpUnder = spec.id === 'c300'; this.panRetainers = 4; this.bellyPan = true; this.panRefit = false; this.heatShield = true; this.harnessClip = true; this.boreClean = false; this.oringOiled = false; this.ckpSeat = 'flush'; this.badSeat = 0;
    // 300 close-out (factory): 10 mm bolt to 12 Nm (9 ft-lb) on a torque wrench, then Cam/Crank Variation Relearn on the scan tool.
    this.ckpReplaced = false; this.ckpTorqued = false; this.torqueSetting = 20; this.badTorque = 0; this.relearned = false; this.p0315 = false;
    this.coilOut = false; this.plugOut = false; this.dtc = (job.codes || []).length > 0; this.time = 0; this.crankTime = 0; this.runTime = 0; this.clearRun = 0; this.cleared = false; this.verified = false; this.complete = false;
    this.evidence = {}; this.history = []; this.penalties = 0; this.replacements = 0; this.wrongParts = 0; this.meterFuse = true; this.sequence = []; this.proofPenalty = false;
    for(const f of job.faults){
      if(f.circuit && this.circuits[f.circuit]) this.circuits[f.circuit].condition = f.condition;
      const id = f.component || f.target;
      if(id && this.components[id]) this.components[id].condition = f.condition;
    }
    if(saved && !scenarioId){
      const scenarioSnapshot = this.scenario, specSnapshot = this.spec, repairSnapshot = this.repair, proofSnapshot = this.proof;
      Object.assign(this, saved);
      this.scenario = saved.scenario || scenarioSnapshot;
      this.spec = saved.spec || specSnapshot;
      this.repair = saved.repair || repairSnapshot;
      this.proof = saved.proof || proofSnapshot;
      this.sequence = Array.isArray(this.sequence) ? this.sequence : [];
      for(const [k,v] of Object.entries(this.circuits || {})) this.circuits[k] = Object.assign(new Circuit(k), v);
    }
  }
  num(key, fallback){const value = this.spec?.[key]; return typeof value === 'number' ? value : fallback;}
  mark(step){if(!Array.isArray(this.sequence)) this.sequence = []; if(step && !this.sequence.includes(step)) this.sequence.push(step);}
  note(id,text){
    if(!this.evidence[id]){
      this.evidence[id] = text;
      this.history.push(text);
      if(id === 'complaint') this.mark('confirm');
      if(MEASURE_IDS.has(id) || id === 'insulation' || id === 'cam') this.mark('measure');
    }else if(id === 'insulation' || id === 'cam'){
      this.evidence[id] = text;
      this.history.push(text);
    }
  }
  log(text){this.history.push(text); this.history = this.history.slice(-80); return text;}
  componentBad(id){const c = this.components[id]; return Boolean(c && c.installed && c.condition !== 'healthy');}
  partDown(id){const c = this.components[id]; return Boolean(c && (!c.installed || c.condition !== 'healthy'));}
  faultProfile(id){
    if(!this._faultProfiles) this._faultProfiles = {};
    if(this._faultProfiles[id]) return this._faultProfiles[id];
    let hash = 0;
    const seed = `${this.scenarioId}:${id}`;
    for(const ch of seed) hash = (Math.imul(hash, 33) + ch.charCodeAt(0)) >>> 0;
    const trigger = {cmp:'vibration', killSwitch:'vibration', map:'heat', ect:'heat', glowRelay:'heat'}[id] || 'rpm';
    this._faultProfiles[id] = {period: 4500 + (hash % 5) * 900, offset: (hash % 3) * 180, trigger};
    return this._faultProfiles[id];
  }
  intermittentActive(id){
    const profile = this.faultProfile(id);
    const phaseBad = Math.floor((this.time + profile.offset) / profile.period) % 2 === 0;
    const hot = this.runTime > 4000;
    const spinning = this.rotating() || this.rpm() > 400;
    if(profile.trigger === 'heat'){
      if(!hot && this.time < profile.period) return true;
      return phaseBad;
    }
    if(profile.trigger === 'vibration'){
      if(this.time < profile.period) return phaseBad;
      return spinning && phaseBad;
    }
    if(this.key === 'CRANKING' || this.rpm() > 500) return phaseBad;
    return this.time < profile.period ? phaseBad : false;
  }
  symptomNow(id){
    const c = this.components[id];
    if(!c) return false;
    if(!c.installed) return true;
    if(c.condition === 'healthy') return false;
    if(c.condition === 'intermittent') return this.intermittentActive(id);
    return true;
  }
  worked(){
    return Boolean(this.hood || this.obd || this.key !== 'KEY OFF' || this.replacements || this.ppe || this.lockedOut || this.coilOut || Object.keys(this.evidence || {}).length);
  }
  hybridLocked(){return (this.spec?.platform === 'hybrid' || this.spec?.engineFamily === 'hybrid') && this.lockedOut;}
  groundFaulty(){
    const strap = this.components.groundStrap;
    if(strap && (!strap.installed || strap.condition !== 'healthy')) return true;
    return this.circuits.sensorGround?.condition === 'high resistance';
  }
  isFaultTarget(id){return (this.scenario?.faults || []).some(f => (f.component || f.target) === id || f.circuit === id);}
  faultsCleared(){
    return (this.scenario?.faults || []).every(f => {
      if(f.circuit) return this.circuits[f.circuit]?.condition === 'healthy';
      const id = f.component || f.target;
      const c = this.components[id];
      return Boolean(c && c.installed && c.condition === 'healthy');
    });
  }
  stateLabel(){return this.spec?.stateLabels?.[this.key] || this.key;}
  // 300 CKP evidence gate: repair stays locked until each item is logged from live sim readings.
  evidenceGate(){
    if(!this.ckpUnder || this.repair?.component !== 'ckp') return null;
    const pl = this.spec?.pinLabels || {}, pin = k => (pl[k] || '').split('·')[1]?.trim() || '?';
    return [['dtc','P0335 read on scan tool'],['freeze','Freeze frame viewed'],['rpm','Live data cranking: CKP RPM'],['reference',`5V ref · CKP pin ${pin('ref')}`],['ground',`Ground Ω · CKP pin ${pin('gnd')}`],['signal',`Signal cranking · pin ${pin('sig')}`]]
      .map(([id,label]) => ({id, label, done:Boolean(this.evidence[id]), detail:this.evidence[id] || ''}));
  }
  gateBlock(){
    const g = this.evidenceGate(); if(!g) return null;
    const miss = g.filter(x => !x.done);
    return miss.length ? `Repair locked: prove the fault first. Missing ${miss.length}/6: ${miss.map(x => x.label).join('; ')}` : null;
  }
  proofGaps(){
    const skip = new Set(['complaint', 'dtc', 'rpm', 'rpmRestored', 'verified', 'noEcm']);
    return (this.proof?.test || []).filter(key => !skip.has(key) && !this.evidence[key]);
  }
  hvSkip(message){
    if(!this.hvSkipPenalty){
      this.penalties += 15;
      this.hvSkipPenalty = true;
      return message;
    }
    return 'HV safety stop is already on this job. Gloves and the service plug are still required. The −15 applies once.';
  }
  readInsulation(){
    if(this.spec?.platform !== 'hybrid' && this.spec?.engineFamily !== 'hybrid') return 'The insulation tester belongs on an orange HV system.';
    if(!this.ppe || !this.lockedOut) return this.hvSkip('Stop. The insulation test needs gloves, a face shield, and the service plug pulled.');
    const bad = this.symptomNow('isolation');
    this.note('insulation', bad ? 'HV insulation: 0.2 MΩ under lockout. Below the service limit.' : 'HV insulation: 450 MΩ under lockout.');
    return this.log(this.evidence.insulation);
  }
  serviceAct(id, tool){
    if(!this.hood) return this.spec?.kind === 'motorcycle' ? 'Raise the seat first' : 'Open the hood first';
    if(id === 'isolation' && (!this.ppe || !this.lockedOut)) return this.hvSkip('Stop. Insulation work needs gloves, a face shield, and the service plug pulled.');
    if(this.key !== 'KEY OFF') return 'Turn ignition OFF before disconnecting or removing parts';
    const part = this.components[id];
    if(!part) return 'That part is not on this vehicle';
    const name = SERVICE_NAMES[id] || id;
    if(part.installed){if(tool !== 'hand') return 'Remove this part by hand'; part.installed = false; this.verified = false; return this.log(`${name} removed`);}
    if(tool !== 'replacement') return 'Choose a replacement from the parts tray';
    part.installed = true;
    this.finishReplacement(id);
    return this.log(this.isFaultTarget(id) ? `${name} installed` : `${name} installed · it was not the failed part`);
  }
  powered(){return this.key !== 'KEY OFF' && this.batteryConnected && this.components.fuse.installed && this.components.fuse.condition === 'healthy';}
  rotating(){return this.key === 'CRANKING' || this.key === 'RUNNING';}
  battery(){
    if(!this.batteryConnected) return 0;
    const weak = this.componentBad('battery');
    if(weak){
      if(this.key === 'CRANKING') return this.num('weakCrank', 8.2);
      if(this.key === 'RUNNING') return this.num('weakRun', 11.4);
      return this.num('weakRest', 11.1);
    }
    if(this.key === 'CRANKING') return this.num('crankV', 10.65);
    if(this.key === 'RUNNING') return this.num('runV', 14.2);
    return this.num('restV', 12.56);
  }
  sensorOK(){
    if(this.spec?.rpmSource === 'pickup'){
      const p = this.components.pickup;
      return Boolean(p && p.installed && p.condition === 'healthy' && this.powered());
    }
    const c = this.components.ckp;
    const pcmOk = this.spec?.requiresPcm === false ? true : this.connectors.pcm.connected;
    return c.installed && this.bolt === 3 && new Circuit('ckp', c.condition).conducts(this.time) && !['short to ground','short to power','high resistance'].includes(c.condition) && this.connectors.ckp.connected && pcmOk && this.circuits.signal.conducts(this.time) && !['short to ground','short to power'].includes(this.circuits.signal.condition) && (this.voltage('ref') ?? 0) > 4.5 && (this.voltage('gnd') ?? 10) < 0.1;
  }
  blockingFault(){
    return ['coil','killSwitch','pickup','carb','glowRelay','interlock','resolver','frp','cmp','battery','isolation'].some(id => this.symptomNow(id));
  }
  compressionAvailable(){
    const rings = this.components.rings;
    if(rings && rings.condition !== 'healthy') return this.num('compressionLow', 80);
    return this.num('compression', 165);
  }
  rpm(){
    if(!(this.rotating() && this.sensorOK())) return 0;
    return this.key === 'RUNNING' ? this.num('idleRpm', 735) : this.num('crankRpm', 210);
  }
  fuel(){
    if(this.spec?.fuelSystem === 'carburetor') return this.components.carb && this.components.carb.condition !== 'healthy' ? 0 : this.num('fuelPsi', 2);
    const relay = this.components.relay;
    if(!this.powered() || !relay || !relay.installed || relay.condition !== 'healthy') return 0;
    const filter = this.components.fuelFilter;
    const pump = this.components.fuelPump;
    if((filter && filter.condition !== 'healthy') || (pump && pump.condition !== 'healthy')) return this.num('fuelPsiLow', 0);
    return this.num('fuelPsi', 42);
  }
  railPsi(){
    if(this.spec?.fuelSystem !== 'diesel') return null;
    if(!this.powered()) return 0;
    if(this.partDown('frp')) return this.num('railStuck', 24800);
    if(this.fuel() < this.num('fuelMin', 4)) return this.num('railLow', 400);
    if(this.key === 'RUNNING') return this.num('railRun', 18200);
    if(this.key === 'CRANKING') return this.num('railCrank', 6200);
    return this.num('railPrime', 5100);
  }
  mapFaultyNow(){return this.symptomNow('map');}
  canRun(){
    if(this.hybridLocked() || fuseEffects(this.ipmOpen()).noRun) return false;
    return this.sensorOK() && this.fuel() > this.num('fuelMin', 30) && !this.coilOut && !this.plugOut && !this.blockingFault() && this.compressionAvailable() >= this.num('compressionMin', 120);
  }
  ectC(){return this.symptomNow('ect') ? -40 : this.num('ectC', 88);}
  mapKpa(){return this.mapFaultyNow() ? 102 : this.num('mapKpa', 36);}
  pids(){
    const rows = [['ENGINE SPEED', `${this.rpm()} RPM`, 'rpm'], ['MODULE VOLTAGE', `${this.battery().toFixed(2)} V`, 'batt']];
    if(this.components.ect) rows.push(['COOLANT', `${this.ectC()} °C`, 'ect']);
    if(this.components.map) rows.push(['MAP', `${this.mapKpa()} kPa`, 'map']);
    if(this.components.glowRelay) rows.push(['GLOW', this.powered() && !this.symptomNow('glowRelay') && (this.key === 'KEY ON' || this.key === 'CRANKING') ? 'ON' : 'OFF', 'glow']);
    if(this.spec?.fuelSystem === 'diesel'){
      rows.push(['LIFT PUMP', `${this.fuel()} PSI`, 'lift']);
      rows.push(['RAIL PRESSURE', `${Math.round(this.railPsi())} PSI`, 'rail']);
      rows.push(['RAIL SENSOR', this.partDown('frp') ? 'IMPLAUSIBLE' : 'OK', 'frp']);
    }
    if(this.spec?.platform === 'hybrid' || this.spec?.engineFamily === 'hybrid'){
      rows.push(['READY', this.key === 'RUNNING' ? 'YES' : 'NO', 'ready']);
      rows.push(['HV LOCKOUT', this.lockedOut ? 'OPEN' : 'SEATED', 'lock']);
      rows.push(['PPE', this.ppe ? 'ON' : 'OFF', 'ppe']);
    }
    if(this.components.resolver) rows.push(['RESOLVER', this.componentBad('resolver') ? 'NO SIGNAL' : 'OK', 'res']);
    return rows;
  }
  voltage(pin){
    if(/^ipm\d+[ab]$/.test(pin)) return this.ipmVoltage(pin);
    if(!pins[pin]) return null;
    const circuit = this.circuits[pins[pin].circuit];
    const b = this.battery();
    if(pins[pin].circuit === 'sensorGround' && this.groundFaulty()){
      if(!circuit.conducts(this.time)) return null;
      if(circuit.condition === 'short to ground') return 0;
      if(circuit.condition === 'short to power') return b;
      return this.powered() ? this.num('badGround', 1.42) : 0;
    }
    let n = 0;
    switch(pins[pin].circuit){
      case 'battery': n = b; break;
      case 'ground': n = 0; break;
      case 'reference': n = this.powered() && this.connectors.pcm.connected ? this.num('refV', 5.02) : 0; break;
      case 'sensorGround': n = this.powered() ? this.num('groundDrop', 0.04) : 0; break;
      case 'signal': n = this.rotating() && this.components.ckp.condition === 'healthy' && this.components.ckp.installed && this.connectors.ckp.connected && this.powered() ? 2.5 : 0; break;
      case 'cam': n = this.rotating() && this.powered() && !this.symptomNow('cmp') ? 2.5 : 0; break;
      case 'injector': case 'ignition': n = this.rotating() && this.rpm() > 0 ? 6 : 0; break;
      case 'fused': n = this.components.fuse.installed && this.components.fuse.condition === 'healthy' ? b : 0; break;
      case 'ect': n = !this.powered() ? 0 : this.symptomNow('ect') ? 4.85 : this.components.ect ? 2.5 : 0; break;
      case 'map': n = !this.powered() ? 0 : this.mapFaultyNow() ? 4.9 : this.components.map ? 1.45 : 0; break;
      case 'glow': n = this.powered() && this.components.glowRelay && !this.symptomNow('glowRelay') && (this.key === 'KEY ON' || this.key === 'CRANKING') ? b : 0; break;
      case 'interlock': n = this.powered() && this.components.interlock && !this.symptomNow('interlock') ? 5 : 0; break;
      case 'resolver': n = this.powered() && this.components.resolver && !this.symptomNow('resolver') ? 2.5 : 0; break;
      case 'pickup': n = this.rotating() && this.components.pickup && !this.symptomNow('pickup') ? 2.5 : 0; break;
      default: n = 0;
    }
    return circuit.voltage(n, b, this.time);
  }
  resistance(a,b){
    if(a === b) return 0.1;
    if(['sig','pcm'].includes(a) && ['sig','pcm'].includes(b)) return !this.connectors.ckp.connected && !this.connectors.pcm.connected ? this.circuits.signal.resistance(this.time) : null;
    if(['ground','bat-','gnd'].includes(a) && ['ground','bat-','gnd'].includes(b)) return this.circuits.sensorGround.resistance(this.time);
    {const ma = /^ipm(\d+)[ab]$/.exec(a), mb = /^ipm(\d+)[ab]$/.exec(b); if(ma && mb && ma[1] === mb[1]){const c = Number(ma[1]); return this.ipmPulled?.has?.(c) || this.openFuses?.has?.(c) ? Infinity : 0.1;}}
    if(['fuseIn','fuseOut'].includes(a) && ['fuseIn','fuseOut'].includes(b)) return this.components.fuse.installed && this.components.fuse.condition === 'healthy' ? 0.1 : Infinity;
    return Infinity;
  }
  measurementRequired(){
    const skip = new Set(['complaint', 'dtc', 'rpm', 'rpmRestored', 'verified', 'noEcm']);
    return (this.proof?.test || []).some(key => !skip.has(key) && (MEASURE_IDS.has(key) || key === 'insulation' || key === 'cam'));
  }
  penalizeEarlyReplacement(){
    const needsScan = this.spec?.obd !== 'none';
    if(needsScan && !this.sequence?.includes('scan')) this.penalties += 20;
    else if(this.measurementRequired() && !this.sequence?.includes('measure')) this.penalties += 12;
  }
  finishReplacement(id){
    const correct = this.isFaultTarget(id);
    this.penalizeEarlyReplacement();
    if(!correct){this.penalties += 18; this.wrongParts = (this.wrongParts || 0) + 1;}
    else{
      if(this.components[id]) this.components[id].condition = 'healthy';
      if(this.repair?.procedure === 'sensor-bolt'){
        const proof = ['reference','ground','signal','continuity'].filter(x => this.evidence[x]).length;
        if(proof < 4) this.penalties += (4 - proof) * 5;
      }
    }
    this.replacements++;
    this.mark('repair');
    this.verified = false;
  }
  finishCircuit(circuitId){
    const correct = this.isFaultTarget(circuitId);
    this.penalizeEarlyReplacement();
    if(!correct){this.penalties += 18; this.wrongParts = (this.wrongParts || 0) + 1;}
    else if(this.circuits[circuitId]) this.circuits[circuitId].condition = 'healthy';
    this.replacements++;
    this.mark('repair');
    this.verified = false;
  }
  measure(mode, red, black, record = true){
    if(!red || !black) return {text:'— — —', value:null, unit:mode === 'ohm' ? 'Ω' : 'V', detail:'Connect both leads'};
    const a = this.voltage(red), b = this.voltage(black); let value, unit = 'V', detail = '';
    if(mode === 'amps'){
      if(!this.meterFuse) return {text:'FUSE', value:null, unit:'A', detail:'Meter current-input fuse is open'};
      if(Math.abs((a ?? 0) - (b ?? 0)) > 0.5){this.meterFuse = false; this.penalties += 5; return {text:'FUSE', value:null, unit:'A', detail:'Parallel current connection opened the meter fuse'};}
      return {text:'0.00', value:0, unit:'A', detail:'Current mode requires a series circuit'};
    }
    if(mode === 'ohm' || mode === 'continuity'){
      unit = 'Ω';
      if(this.key !== 'KEY OFF') return {text:'LIVE', value:null, unit, detail:'Switch KEY OFF before resistance testing'};
      value = this.resistance(red, black);
      if(value === null) return {text:'ISOLATE', value:null, unit, detail:this.spec?.kind === 'motorcycle' ? 'Disconnect the CDI plug to isolate the pickup wire' : 'Disconnect C101 and C200 to isolate the signal wire'};
      if(value < 1 && [red,black].includes('sig') && [red,black].includes('pcm') && record) this.note('continuity', `C101/2 → C200/21: ${value.toFixed(1)} Ω, isolated signal wire`);
      if(record && value !== null && value < 5 && [red,black].includes('gnd') && [red,black].some(x => ['ground','bat-'].includes(x))) this.note('ground', `Sensor ground ${this.spec?.pinLabels?.gnd || 'LOW REF'} to chassis: ${value.toFixed(1)} Ω`);
      detail = mode === 'continuity' && value < 10 ? 'Continuous tone' : 'Resistance';
    }else{
      value = a === null || b === null ? null : a - b;
      if(mode === 'ac') value = value === null ? null : this.rotating() && ['sig','cmp','pickup'].includes(red) && Math.abs(value) > 1 ? 2.48 : 0;
      if(record && value !== null){
        if(red === 'bat+' && black === 'bat-' && mode === 'dc') this.note(this.key === 'CRANKING' ? 'batteryCrank' : 'battery', `Battery: ${value.toFixed(2)} V${this.key === 'CRANKING' ? ' during crank' : ''}`);
        if(red === 'ref' && ['ground','bat-'].includes(black) && mode === 'dc' && this.key !== 'KEY OFF'){
          if(value > 4.5) this.note('reference', this.scenarioId === 'f150-ckp-01' ? `C101/1 reference: ${value.toFixed(2)} V, key on` : `5V reference: ${value.toFixed(2)} V, key on`);
          else this.note('refMissing', `5V reference missing: ${value.toFixed(2)} V, key on`);
        }
        if(red === 'gnd' && ['ground','bat-'].includes(black) && this.powered() && mode === 'dc') this.note('ground', this.scenarioId === 'f150-ckp-01' ? `C101/3 ground drop: ${value.toFixed(2)} V` : `Sensor ground drop: ${value.toFixed(2)} V`);
        if(red === 'sig' && ['gnd','ground','bat-'].includes(black) && this.rotating() && mode === 'ac'){
          const label = this.scenarioId === 'f150-ckp-01' ? 'CKP signal' : 'Sensor signal';
          this.note(value < 0.1 ? 'signal' : 'signalRestored', `${label}: ${value.toFixed(2)} V AC during ${this.key.toLowerCase()}`);
        }
        if(mode === 'dc' && this.powered()){
          if(red === 'glow') this.note('glow', `Glow supply: ${value.toFixed(2)} V`);
          if(red === 'ect') this.note('ect', `ECT signal: ${value.toFixed(2)} V (${this.ectC()} °C reported)`);
          if(red === 'map') this.note('map', `MAP signal: ${value.toFixed(2)} V (${this.mapKpa()} kPa reported)`);
          if(red === 'interlock') this.note('interlock', `Interlock sense: ${value.toFixed(2)} V`);
          if(red === 'resolver') this.note('resolver', `Resolver signal: ${value.toFixed(2)} V`);
          if(red === 'pickup') this.note('pickup', `Pickup coil: ${value.toFixed(2)} V`);
          if(red === 'cmp') this.note('cam', `Cam sensor: ${value.toFixed(2)} V${this.symptomNow('cmp') ? ' · signal drops out' : ''}`);
        }
      }
    }
    return {text:value === null ? 'OL' : Number.isFinite(value) ? value.toFixed(unit === 'Ω' ? 1 : 2) : 'OL', value, unit, detail};
  }
  waveform(red, black){
    if(!red || !black || !['ground','gnd','bat-'].includes(black)) return {active:false, connected:false, hz:0, peak:0};
    const voltage = this.voltage(red);
    const active = this.rotating() && this.powered() && voltage > 0.2 && ['sig','cmp','injector','coil','pickup'].includes(red);
    const rpm = red === 'cmp' ? (this.rotating() ? (this.key === 'RUNNING' ? this.num('idleRpm', 735) : this.num('crankRpm', 210)) : 0) : this.rpm();
    if(red === 'sig' && this.rotating()){
      if(this.scenarioId === 'f150-ckp-01') this.note(active ? 'signalRestored' : 'signal', active ? 'CKP waveform restored during rotation' : 'CKP signal flat during crank; scope grounded');
      else this.note(active ? 'signalRestored' : 'signal', active ? 'Sensor waveform present during rotation' : 'Sensor signal flat during crank; scope grounded');
    }
    return {active, connected:true, hz:active ? rpm / 60 * (red === 'sig' ? 35 : red === 'cmp' ? 3 : 0.5) : 0, peak:active ? ['coil','injector'].includes(red) ? 12 : 5 : 0};
  }
  scan(page, record = true){
    if(this.spec?.obd === 'none'){
      if(!this.obd || !this.powered()) return {connected:false, noEcm:true};
      if(record && page === 'codes') this.note('noEcm', 'No ECM on this carbureted model. Confirm spark, fuel, and compression on the tach.');
      if(record && (page === 'live' || page === 'codes') && this.key === 'CRANKING') this.note('rpm', this.rpm() === 0 ? 'Engine turns; tach reports 0 RPM' : `Tach reports ${this.rpm()} RPM while cranking`);
      if(record && (page === 'live' || page === 'codes') && this.key === 'RUNNING' && this.rpm() > 600) this.note('rpmRestored', `Engine idling; tach reports ${this.rpm()} RPM`);
      if(record) this.maybeVerifyNoEcm();
      return {connected:true, noEcm:true, dtc:false, rpm:this.rpm(), battery:this.battery(), fuel:this.fuel(), ready:this.verified};
    }
    if(!this.obd || !this.powered() || !this.connectors.pcm.connected){
      if(record && this.obd && page === 'codes') this.mark('scan');
      return {connected:false};
    }
    if(page === 'codes' && record){
      this.mark('scan');
      if(this.dtc) this.note('dtc', (this.scenario.codes || []).map(c => `${c.code} — ${c.description}`).join('; '));
      const ran = this.runTime >= 5000 && this.key === 'RUNNING' && this.evidence.rpmRestored && this.faultsCleared();
      const erased = !(this.scenario.codes || []).length || (this.cleared && this.runTime - this.clearRun >= 5000);
      if(ran && erased && this.relearnMissing() && !this.p0315){this.p0315 = true; this.log('Rescan: P0315 Crankshaft Position System Variation Not Learned. Run the Cam/Crank Variation Relearn (key ON, engine OFF).');}
      if(!this.dtc && ran && erased && !this.proofGaps().length && !this.relearnMissing() && !this.p0315){
        this.verified = true;
        this.note('verified', this.scenarioId === 'f150-ckp-01'
          ? 'Engine running, RPM verified, P0335 did not return after clearing and rescan'
          : 'Engine running, concern verified, codes did not return after the repair');
      }
    }
    if(record && page === 'freeze' && this.dtc && this.scenario.freeze){const f = this.scenario.freeze; this.note('freeze', `Freeze frame: ${f.dtc} at ${f.rpm}, coolant ${f.coolant}`);}
    if(record && page === 'live' && this.key === 'CRANKING'){
      if(this.rpm() === 0) this.note('rpm', 'Engine turns normally; scanner reports 0 RPM');
      else this.note('rpm', `Scanner reports ${this.rpm()} RPM while cranking`);
    }
    if(record && page === 'live' && this.key === 'RUNNING' && this.rpm() > 600) this.note('rpmRestored', `Engine idling; scanner reports ${this.rpm()} RPM`);
    const codes = [...(this.dtc ? (this.scenario.codes || []) : []), ...(this.p0315 ? [{code: 'P0315', description: 'Crankshaft Position System Variation Not Learned'}] : [])];
    return {connected:true, dtc:this.dtc || this.p0315, rpm:this.rpm(), battery:this.battery(), fuel:this.fuel(), ready:this.verified, codes};
  }
  clearCodes(){if(!this.scan('', false).connected && this.spec?.obd !== 'none') return 'Connect scanner and switch ignition on'; if(this.spec?.obd === 'none') return 'This model has no DTC memory'; this.dtc = false; this.p0315 = false; this.cleared = true; this.clearRun = this.runTime; this.verified = false; return this.log('DTC memory cleared. Run engine for 5 seconds, inspect live RPM and rescan.');}
  ipmOpen(){const out = new Set(this.openFuses instanceof Set ? this.openFuses : []); if(this.ipmPulled instanceof Set) for(const c of this.ipmPulled) out.add(c); return out;}
  ipmVoltage(pin){const m = /^ipm(\d+)([ab])$/.exec(pin); if(!m) return null; const c = Number(m[1]); const b = this.battery(); if(m[2] === 'a') return b; if(this.ipmPulled?.has?.(c)) return 0; return this.openFuses?.has?.(c) ? 0 : b;}
  setIpmFuse(cavity, open = true){const c = Number(cavity); if(!(this.openFuses instanceof Set)) this.openFuses = new Set(Array.isArray(this.openFuses) ? this.openFuses : []); if(open) this.openFuses.add(c); else this.openFuses.delete(c); return [...this.openFuses].sort((a,b)=>a-b);}
  ignition(key){
    if(key === 'KEY OFF'){this.key = key; this.crankTime = 0; return 'Ignition off';}
    if(!this.batteryConnected) return 'Battery disconnected';
    if(key === 'CRANKING' && fuseEffects(this.ipmOpen()).noCrank) return 'No crank — IPM starter/engine-module feed open';
    if(key === 'CRANKING'){
      if(this.key === 'RUNNING') return 'Engine already running';
      if(this.plugOut && this.components.relay.installed) return 'Remove fuel pump relay before cranking with spark plug removed';
      this.crankTime = 0;
      this.note('complaint', 'Starter turns engine normally');
    }
    if(!(this.key === 'RUNNING' && key === 'KEY ON')) this.key = key;
    return key === 'CRANKING' ? 'Starter engaged — release CRANK to return key' : 'Ignition on';
  }
  release(){if(this.key === 'CRANKING') this.key = this.canRun() && this.crankTime >= 1200 ? 'RUNNING' : 'KEY ON';}
  tick(dt){
    this.time += dt;
    if(this.key === 'CRANKING'){
      this.crankTime += dt;
      if(this.spec?.obd !== 'none' && (!this.sensorOK() || ((this.scenario.codes || []).length && !this.faultsCleared()))) this.dtc = true;
      if(this.canRun() && this.crankTime >= 1400){this.key = 'RUNNING'; this.runTime = 0;}
      else if(this.crankTime > 10000) this.release();
    }
    if(this.key === 'RUNNING'){
      this.runTime += dt;
      if(!this.canRun()){this.key = 'STALLED'; if(this.spec?.obd !== 'none') this.dtc = !this.sensorOK() || this.dtc; this.verified = false;}
      else if((this.scenario.codes || []).length && !this.faultsCleared()) this.dtc = true;
      else this.maybeVerifyNoEcm();
    }
  }
  maybeVerifyNoEcm(){
    if(this.spec?.obd !== 'none' || this.verified) return;
    if(this.key === 'RUNNING' && this.runTime >= 5000 && this.faultsCleared() && this.evidence.rpmRestored && !this.proofGaps().length){
      this.verified = true;
      this.note('verified', 'Engine running and the fault no longer reproduces.');
    }
  }
  act(target, tool){
    const off = this.key === 'KEY OFF';
    const conn = this.spec?.labels?.connector || 'C101';
    if(target === 'hood'){const bike = this.spec?.kind === 'motorcycle'; if(tool !== 'hand') return bike ? 'Use your hand on the seat latch' : 'Use your hand on the hood latch'; this.hood = !this.hood; return this.log(this.hood ? (bike ? 'Seat raised' : 'Hood raised') : (bike ? 'Seat lowered' : 'Hood lowered'));}
    if(target === 'ppe'){if(tool !== 'hand') return 'Use your hand to put the gloves and face shield on'; this.ppe = !this.ppe; if(!this.ppe) this.lockedOut = false; return this.log(this.ppe ? 'Class 0 gloves and face shield on' : 'HV PPE removed');}
    if(target === 'lockout'){if(!this.ppe) return 'Put HV gloves and a face shield on before the service plug'; if(!off) return 'Key OFF before pulling the service plug'; if(tool !== 'hand') return 'Pull the service plug by hand'; this.lockedOut = !this.lockedOut; return this.log(this.lockedOut ? 'Service plug pulled · HV locked out' : 'Service plug seated · HV live again');}
    if(target === 'hvCable' || target === 'inverter' || target === 'hvPack'){
      if(tool === 'hvTester') return this.readInsulation();
      if(!this.ppe) return 'Stop. Orange cable is high voltage. Put PPE on first.';
      if(!this.lockedOut) return 'Stop. Pull the service plug and wait before touching HV parts.';
      return this.log('HV area checked under lockout. The pack stays closed in this bay.');
    }
    if(target === 'injectorBank') return this.log('Do not crack a high-pressure fitting. Read the rail gauge and the FRP PID.');
    if(target === 'cdi') return this.log('CDI module. Confirm the kill switch and pickup before condemning it.');
    if(target === 'stator') return this.log('Stator cover. A dead charge circuit still lets a charged battery crank.');
    if(target === 'intake'){if(tool === 'smoke'){if(!this.hood) return this.spec?.kind === 'motorcycle' ? 'Raise the seat first' : 'Open the hood first'; this.note('smoke', 'Smoke machine: intake tract holds smoke. No external leak on this pass.'); return this.log('Smoke introduced at the intake.');} return this.log('Air intake. A shop smoke machine belongs on this opening.');}
    if(target === 'obd'){if(tool !== 'scanner' && tool !== 'scanPro') return 'Select scan tool, then plug its cable into this port'; const bike = this.spec?.kind === 'motorcycle'; this.obd = !this.obd; return this.log(this.obd ? (bike ? 'Tach lead seated' : 'OBD-II cable seated') : (bike ? 'Tach lead unplugged' : 'OBD-II cable unplugged'));}
    if(target === 'cover'){if(!this.hood) return 'Open hood first'; if(tool !== 'hand') return 'Lift the access cover by hand'; this.cover = !this.cover; return this.log(this.cover ? 'Access cover fitted' : 'Lower access area exposed');}
    if(target === 'fuseCover'){if(tool !== 'hand') return 'Use your hand to release the cover'; const bike = this.spec?.kind === 'motorcycle'; this.fuseCover = !this.fuseCover; return this.log(bike ? (this.fuseCover ? 'Seat panel closed' : 'Fuse and relay panel opened') : ('Fuse box cover ' + (this.fuseCover ? 'closed' : 'opened')));}
    if(target === 'lift'){this.lifted = !this.lifted; this.note('lift', this.lifted ? 'Two-post lift raised. The underbody is in reach.' : 'Lift lowered.'); return this.log(this.evidence.lift);}
    if(['connector','pcmConnector','bolt','sensor','fuse','relay','battery','coilBody','plug','servicePart','wireRepair'].includes(target) && !off) return 'Turn ignition OFF before disconnecting or removing parts';
    if(target === 'jumpNeg') target = 'battery';  // 300: remote negative jump post (battery is in the trunk)
    if(this.ckpUnder){const r = this.ckpUnderAct(target, tool, off, conn); if(r !== undefined) return r;}
    if(['connector','bolt','sensor'].includes(target) && !this.ckpUnder && (!this.hood || this.cover)) return this.spec?.kind === 'motorcycle' ? 'Lift the seat and remove the side cover first' : 'Open the hood and remove the access cover first';
    if(target === 'connector' || target === 'pcmConnector'){if(tool !== 'hand') return 'Use your hand to release the connector latch'; const c = this.connectors[target === 'connector' ? 'ckp' : 'pcm']; c.connected = !c.connected; this.verified = false; return this.log(`${c.id} ${c.connected ? 'reconnected' : 'disconnected'}`);}
    if(target === 'bolt'){
      if(tool !== 'socket8') return 'The retaining bolt needs an 8 mm socket';
      if(this.connectors.ckp.connected) return `Disconnect ${conn} before working on the retaining bolt`;
      if(!this.components.ckp.installed) return 'Install the sensor before fitting its bolt';
      this.bolt = Math.max(0, Math.min(3, this.bolt + (this.boltDirection === 'tighten' ? 1 : -1)));
      this.verified = false;
      return this.log(this.bolt === 0 ? 'Retaining bolt removed' : this.bolt === 3 ? 'Retaining bolt seated' : `Ratchet turned · ${this.boltDirection === 'tighten' ? this.bolt : 3 - this.bolt}/3`);
    }
    if(target === 'sensor'){
      if(this.connectors.ckp.connected) return `Release ${conn} connector first`;
      if(this.bolt > 0) return 'Remove retaining bolt with the 8 mm socket';
      if(this.components.ckp.installed){if(tool !== 'hand') return 'Pull the sensor out by hand'; this.components.ckp.installed = false; this.verified = false; return this.log('Sensor removed from bore');}
      if(tool !== 'replacement') return 'Choose a replacement sensor from the parts tray';
      this.components.ckp.installed = true;
      this.boltDirection = 'tighten';
      this.finishReplacement('ckp');
      return this.log('Replacement sensor seated; install retaining bolt');
    }
    if(target === 'servicePart'){
      const id = this.repair?.component;
      if(!id || !this.components[id]) return 'No service part is staged for this job';
      return this.serviceAct(id, tool);
    }
    if(SERVICE_NAMES[target] && this.components[target]) return this.serviceAct(target, tool);
    if(target === 'wireRepair'){
      if(tool !== 'replacement') return 'Install a repair jumper from the parts tray';
      const circuitId = (this.scenario.faults.find(f => f.circuit) || {}).circuit || 'signal';
      this.finishCircuit(circuitId);
      return this.log('Harness repair completed');
    }
    if(/^ipm\d+$/.test(target)){
      if(this.fuseCover) return 'Remove the IPM lid first';
      const c = Number(target.slice(3)); const f = getFuseByCavity(c); if(!f) return 'No documented fuse in that cavity';
      if(!(this.ipmPulled instanceof Set)) this.ipmPulled = new Set(Array.isArray(this.ipmPulled) ? this.ipmPulled : []);
      const tag = `IPM ${c} · ${f.amps}A ${f.description}`;
      if(!this.ipmPulled.has(c)){
        if(this.key !== 'KEY OFF') return 'Turn ignition OFF before pulling fuses';
        if(f.type === 'mini' && tool !== 'puller') return 'Use the fuse puller on mini fuses';
        if(tool !== 'puller' && tool !== 'hand') return 'Pull fuses with the fuse puller or by hand';
        this.ipmPulled.add(c); this.ipmInspected = c;
        const blown = this.openFuses?.has?.(c);
        return this.log(`${tag} pulled · ${blown ? 'element OPEN (blown)' : 'element intact'} — tap again to reinsert`);
      }
      if(tool !== 'puller' && tool !== 'hand') return 'Reinsert by hand or with the puller';
      this.ipmPulled.delete(c); this.ipmInspected = null;
      return this.log(`${tag} reinserted`);
    }
    if(target === 'fuse' || target === 'relay'){
      if(this.fuseCover) return 'Release fuse box cover first';
      const c = this.components[target];
      const name = target === 'fuse' ? (this.spec.labels?.fuseName || 'F27') : (this.spec.labels?.relayName || 'Fuel pump relay');
      if(c.installed){if(tool !== 'hand' && !(tool === 'puller' && target === 'fuse')) return 'Pull this part by hand'; c.installed = false; return this.log(`${name} removed`);}
      if(tool !== 'hand' && tool !== 'replacement') return 'Pull this part by hand';
      if(c.condition !== 'healthy' && tool !== 'replacement') return 'This part failed. Choose a replacement from the parts tray.';
      c.installed = true;
      if(tool === 'replacement') this.finishReplacement(target);
      return this.log(`${name} installed`);
    }
    if(target === 'battery'){
      if(tool === 'replacement'){
        if(this.batteryConnected) return 'Disconnect the negative clamp before replacing the battery';
        this.finishReplacement('battery');
        return this.log('Replacement battery installed');
      }
      if(tool !== 'wrench10') return 'Use a 10 mm wrench on the negative clamp';
      this.batteryConnected = !this.batteryConnected;
      return this.log(`Battery negative ${this.batteryConnected ? 'connected' : 'disconnected'}`);
    }
    // 300: one-piece engine cover hides the coils; it lifts off by hand (hood up first).
    if(target === 'engineCover'){if(!this.hood) return 'Open the hood first'; if(tool !== 'hand') return 'Lift the engine cover off by hand'; this.engineCover = this.engineCover === false; return this.log(this.engineCover ? 'Engine cover refitted' : 'Engine cover lifted off: coils exposed');}
    if(target === 'coilBody' && this.spec?.id === 'c300' && this.engineCover !== false) return 'Remove the engine cover first';
    if(target === 'coilBody'){
      if(tool === 'replacement' && this.repair?.component === 'coil'){
        if(!this.coilOut) return 'Lift the coil before replacing it';
        this.finishReplacement('coil');
        this.coilOut = false;
        return this.log('Replacement coil seated');
      }
      if(tool !== 'hand') return 'Lift the cylinder 1 coil by hand';
      this.coilOut = !this.coilOut;
      return this.log(this.coilOut ? 'Cylinder 1 coil lifted' : 'Cylinder 1 coil seated');
    }
    if(target === 'plug'){if(!this.coilOut) return 'Lift cylinder 1 coil first'; if(tool !== 'socket16') return 'Use a 16 mm spark-plug socket'; this.plugOut = !this.plugOut; return this.log(this.plugOut ? 'Spark plug removed' : 'Spark plug installed');}
    return 'Select a tool and work on a terminal or fastener';
  }
  ckpUnderAct(target, tool, off, conn){
    const access = () => !this.lifted ? 'Raise the car on the lift first; the CKP is reached from underneath' : this.bellyPan ? 'Remove the belly pan first' : this.heatShield ? 'Push back the CKP heat shield first' : null;
    if(target === 'panRetainer'){
      if(!this.lifted) return 'Raise the car on the lift first';
      if(tool !== 'hand') return 'Pop the push-pin retainers by hand';
      if(!this.bellyPan) return 'Fit the belly pan before its retainers';
      if(this.panRefit){this.panRetainers = Math.min(4, this.panRetainers + 1); if(this.panRetainers === 4) this.panRefit = false; return this.log(`Belly pan retainer fitted · ${this.panRetainers}/4`);}
      if(this.panRetainers === 0) return 'All belly pan retainers are out';
      this.panRetainers -= 1; return this.log(`Belly pan retainer removed · ${4 - this.panRetainers}/4`);
    }
    if(target === 'bellyPan'){
      if(!this.lifted) return 'Raise the car on the lift first';
      if(tool !== 'hand') return 'Handle the belly pan by hand';
      if(this.bellyPan){if(this.panRetainers > 0) return `Remove the ${this.panRetainers} remaining belly pan retainer${this.panRetainers > 1 ? 's' : ''} first`; this.bellyPan = false; return this.log('Belly pan removed');}
      if(!this.heatShield) return 'Reposition the CKP heat shield before fitting the belly pan';
      this.bellyPan = true; this.panRefit = true; this.verified = false; return this.log('Belly pan fitted; refit its 4 retainers');
    }
    if(target === 'heatShield'){
      if(!this.lifted || this.bellyPan) return access() || 'Remove the belly pan first';
      if(tool !== 'hand') return 'Push the heat shield back by hand';
      if(!this.heatShield && (this.connectors.ckp.connected === false || this.bolt < 3)) return 'Bolt the sensor and connect it before repositioning the heat shield';
      if(!this.heatShield && this.ckpReplaced && !this.ckpTorqued) return 'Torque the 10 mm bolt to 12 Nm (9 ft-lb) with the torque wrench before repositioning the heat shield';
      this.heatShield = !this.heatShield; return this.log(this.heatShield ? 'CKP heat shield repositioned' : 'CKP heat shield pushed back; sensor in view below the exhaust manifold');
    }
    if(target === 'harnessClip'){
      const a = access(); if(a) return a;
      if(tool !== 'hand') return 'Release the harness retainer by hand';
      this.harnessClip = !this.harnessClip; return this.log(this.harnessClip ? 'CKP harness retainer clipped' : 'CKP harness retainer released');
    }
    if(!['connector','bolt','sensor'].includes(target)) return undefined;
    if(!this.ckpReplaced && (target === 'sensor' || (target === 'bolt' && tool !== 'torque'))){const g = this.gateBlock(); if(g) return this.log(g);}
    const a = access(); if(a) return a;
    if(target === 'connector'){
      if(tool !== 'hand') return 'Use your hand to release the connector latch';
      const c = this.connectors.ckp;
      if(c.connected && this.batteryConnected) return 'Disconnect battery negative at the remote jump post first (10 mm wrench)';
      if(c.connected && this.harnessClip) return 'Release the harness retainer first';
      return undefined;
    }
    if(target === 'bolt' && tool === 'torque') return this.torqueCkp();
    if(target === 'bolt'){
      if(tool !== 'socket10') return 'The CKP retaining bolt needs a 10 mm socket';
      if(this.connectors.ckp.connected) return `Disconnect ${conn} before working on the retaining bolt`;
      if(!this.components.ckp.installed) return 'Install the sensor before fitting its bolt';
      if(this.boltDirection === 'tighten' && this.ckpSeat !== 'flush'){this.badSeat += 1; if(this.badSeat === 1) this.penalties += 10; return this.log('Sensor is NOT flush to the block. Tightening now would break its mounting tang. Rock and twist it until it seats flush.');}
      this.bolt = Math.max(0, Math.min(3, this.bolt + (this.boltDirection === 'tighten' ? 1 : -1))); this.verified = false;
      if(this.boltDirection === 'loosen') this.ckpTorqued = false;
      if(this.bolt === 3 && this.ckpReplaced && !this.ckpTorqued) return this.log('10 mm retaining bolt snug. Final torque: 12 Nm (9 ft-lb) with the torque wrench.');
      return this.log(this.bolt === 0 ? '10 mm retaining bolt removed' : this.bolt === 3 ? '10 mm retaining bolt snug' : `Ratchet turned · ${this.boltDirection === 'tighten' ? this.bolt : 3 - this.bolt}/3`);
    }
    if(target === 'sensor'){
      if(this.connectors.ckp.connected) return `Release ${conn} connector first`;
      if(this.bolt > 0) return 'Remove the retaining bolt with the 10 mm socket';
      const ckp = this.components.ckp;
      if(ckp.installed){
        if(tool !== 'hand') return 'Pull the sensor out by hand';
        if(this.ckpSeat !== 'flush'){this.ckpSeat = 'flush'; return this.log('Rocked and twisted: sensor now sits flush to the block');}
        ckp.installed = false; this.verified = false; this.oringOiled = false; this.boreClean = false; return this.log('Sensor rocked and pulled straight out of the bore');
      }
      if(tool === 'sandpaper'){this.boreClean = true; return this.log('Bore cleaned: fine sandpaper wrapped on a bolt, rust and old O-ring residue out');}
      if(tool === 'oil'){this.oringOiled = true; return this.log('New sensor O-ring inspected and lubed (engine oil or silicone paste)');}
      if(tool !== 'replacement') return 'Choose a replacement sensor from the parts tray';
      if(!this.boreClean) return 'Clean the bore first (sandpaper wrapped on a bolt), or the new sensor will not seat';
      if(!this.oringOiled) return 'Lube the new O-ring first (engine oil or silicone paste), or it can tear going in';
      ckp.installed = true; this.ckpSeat = 'cocked'; this.boltDirection = 'tighten'; this.finishReplacement('ckp');
      this.ckpReplaced = true; this.ckpTorqued = false; this.relearned = false;
      return this.log('Replacement sensor started in the bore; rock and twist it (hand) until it sits flush');
    }
  }
  // Click-type torque wrench on the 300 CKP bolt. Only 12 Nm (9 ft-lb) completes the step.
  torqueCkp(){
    if(!this.ckpUnder) return 'Nothing here calls for the torque wrench';
    if(!this.lifted || this.bellyPan || this.heatShield) return 'Reach the CKP bolt from underneath first (lift up, belly pan off, heat shield back)';
    if(this.connectors.ckp.connected) return 'Disconnect the CKP connector before torquing the bolt';
    if(!this.components.ckp.installed) return 'Install the sensor before torquing its bolt';
    if(this.ckpSeat !== 'flush') return 'Check the sensor sits flush to the block first (hand: rock and twist), or the tang breaks';
    if(this.bolt < 3) return 'Run the bolt down snug with the 10 mm ratchet first, then set the torque wrench';
    const nm = Number(this.torqueSetting), ft = Math.round(nm * 0.7376);
    if(!(nm > 0)) return 'Set the torque wrench first';
    if(nm < 12){this.ckpTorqued = false; return this.log(`Wrench clicked at ${nm} Nm (${ft} ft-lb): under spec. The bolt can work loose and the sensor air gap drifts. Spec is 12 Nm (9 ft-lb).`);}
    if(nm > 12){this.ckpTorqued = false; this.badTorque += 1; if(this.badTorque === 1) this.penalties += 5; return this.log(`Over spec: ${nm} Nm (${ft} ft-lb) can crack the sensor's plastic ear or pull the threads out of the aluminum block. Back off and re-torque to 12 Nm (9 ft-lb).`);}
    this.ckpTorqued = true; this.verified = false;
    return this.log('Torque wrench clicked at 12 Nm (9 ft-lb): CKP bolt at factory spec');
  }
  relearnCheck(){
    if(!this.ckpUnder) return 'No Cam/Crank Variation Relearn for this vehicle';
    if(!this.scan('', false).connected) return 'Connect the scan tool and switch the key ON';
    if(this.key !== 'KEY ON') return 'Relearn runs key ON, engine OFF';
    if(!this.components.ckp.installed || this.connectors.ckp.connected === false) return 'Install and connect the crank sensor before the relearn';
    return null;
  }
  relearn(){
    const bad = this.relearnCheck(); if(bad) return bad;
    this.relearned = true; this.verified = false;
    return this.log('Cam/Crank Variation Relearn complete');
  }
  relearnMissing(){return Boolean(this.ckpUnder && this.ckpReplaced && !this.relearned);}
  ckpReassembly(){
    if(!this.ckpUnder) return null;
    const left = [];
    if(this.ckpReplaced && !this.ckpTorqued) left.push('torque the CKP bolt to 12 Nm (9 ft-lb)');
    if(!this.heatShield) left.push('reposition the heat shield');
    if(!this.harnessClip) left.push('clip the harness retainer');
    if(!this.bellyPan || this.panRetainers < 4) left.push('refit the belly pan and its 4 retainers');
    if(this.lifted) left.push('lower the lift');
    if(!this.batteryConnected) left.push('reconnect battery negative');
    return left.length ? 'Finish reassembly: ' + left.join(', ') + '.' : null;
  }
  shopTool(id, ctx = {}){
    if(id === 'transducer' || id === 'railGauge'){
      const value = this.spec?.fuelSystem === 'diesel' ? this.railPsi() : this.fuel();
      const key = id === 'transducer' ? 'transducer' : 'railGauge';
      const label = id === 'transducer' ? 'Pressure transducer' : (this.spec?.fuelLabel || 'Fuel pressure');
      this.note(key, `${label}: ${Math.round(value ?? 0)} PSI`);
      return this.evidence[key];
    }
    if(id === 'scopePro'){
      if(!ctx.red || !ctx.black) return 'Attach the scope leads first';
      const active = this.rotating() && this.powered() && (this.voltage(ctx.red) || 0) > 0.2;
      const hz = active ? Math.round((this.rpm() || this.num('crankRpm', 200)) / 60 * 2) : 0;
      this.note('scopeDetail', `Lab scope: ${active ? '5.0' : '0.0'} V peak, ${hz} Hz, ${this.key}`);
      return this.evidence.scopeDetail;
    }
    if(id === 'scanPro'){
      const rows = this.pids().map(row => `${row[0]} ${row[1]}`).join('; ');
      this.note('scanDetail', `Enhanced scan: ${rows}`);
      return this.evidence.scanDetail;
    }
    if(id === 'lift') return this.act('lift', 'hand');
    if(id === 'hvTester') return this.readInsulation();
    if(id === 'smoke') return this.act('intake', 'smoke');
    return 'That shop tool is not on this bay';
  }
  pressure(kind, attached){
    if(!attached) return null;
    if(kind === 'fuel'){
      const value = this.spec?.fuelSystem === 'diesel' ? this.railPsi() : this.fuel();
      if(this.key !== 'KEY OFF') this.note('fuel', `${this.spec.fuelLabel || 'Fuel rail pressure'}: ${Math.round(value)} PSI, key on`);
      return value;
    }
    if(this.key === 'CRANKING' && this.plugOut && !this.components.relay.installed){
      const cap = this.compressionAvailable();
      this.compressionPeak = Math.max(this.compressionPeak, Math.min(cap, this.crankTime / 18));
      if(this.compressionPeak >= cap) this.note('compression', `Cylinder 1 compression: ${cap} PSI while cranking, fuel disabled`);
    }
    return this.compressionPeak;
  }
  spark(attached, ground){
    const connected = attached && ['ground','gnd','bat-'].includes(ground);
    if(!connected) return null;
    const active = this.rotating() && this.rpm() > 0 && !this.symptomNow('coil') && !this.symptomNow('killSwitch') && !this.symptomNow('pickup');
    if(this.rotating()) this.note('spark', active ? 'Spark pulses present during crank' : 'No spark during crank');
    return active;
  }
  score(){
    const keys = Object.keys(this.evidence).filter(x => !['batteryCrank','signalRestored'].includes(x)).length;
    const seq = this.sequence || [];
    const at = step => seq.indexOf(step);
    let bonus = 0;
    if(at('confirm') >= 0 && at('scan') > at('confirm')) bonus += 6;
    if(at('scan') >= 0 && at('measure') > at('scan')) bonus += 6;
    if(at('measure') >= 0 && at('repair') > at('measure')) bonus += 8;
    return Math.max(0, Math.min(100, keys * 7 + (this.verified ? 23 : 0) + bonus - this.penalties));
  }
  finish(){
    const re = this.ckpReassembly(); if(re) return re;
    const gaps = this.proofGaps();
    if(gaps.length){
      if(!this.proofPenalty){this.penalties += 15; this.proofPenalty = true;}
      return `Missing proof: ${gaps.join(', ')}. Close does not count until those tests are on the notes.`;
    }
    if(this.relearnMissing()) return 'Scan tool: run the Cam/Crank Variation Relearn (key ON, engine OFF), clear codes, then verify. A new CKP is not learned yet.';
    const codeOpen = this.spec?.obd !== 'none' && this.dtc;
    if(!this.verified || this.key !== 'RUNNING' || !this.canRun() || codeOpen){
      return this.spec?.obd === 'none'
        ? 'Start the engine, confirm tach RPM, and let it run 5 seconds before closing.'
        : 'Start engine, observe live RPM, clear DTCs, run 5 seconds and rescan before closing the order';
    }
    this.complete = true;
    return this.log('Repair verified · Work order closed');
  }
}
