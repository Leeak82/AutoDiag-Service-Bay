// OEM reference data ported from Leeak82/AUTO-SIM-REBUILD branch feat/oem-reference-rebuild
// (commits ef2b783 "Ground IPM fuse layer", 380f81a "Connect IPM fuse state", electricalReference.js).
// Source: 2012 Chrysler 300 owner's guide (IPM table) and Chrysler service info (F855/F856 networks).
// Only documented cavities are modeled; no connector cavity numbers are invented here.
export const IPM_FUSES = Object.freeze([
  {cavity:4, amps:30, type:'cartridge', description:'Starter', effect:'no-crank'},
  {cavity:28, amps:25, type:'mini', description:'Fuel Pump', effect:'crank-no-start'},
  {cavity:31, amps:25, type:'mini', description:'Engine Module', effect:'no-crank'},
]);
export const IPM = Object.freeze({name:'Integrated Power Module', vehicle:'2012 Chrysler 300', location:'Engine compartment, right-hand side near washer-fluid reservoir'});
export function getFuseByCavity(c){return IPM_FUSES.find(f => f.cavity === Number(c)) || null;}
// Shared PCM 5 V reference networks (named Chrysler circuit IDs).
export const REFERENCE_NETWORKS = Object.freeze({
  F855:{source:'PCM', volts:5, members:['ckp','oilPressure','throttleBody','acPressure','app1']},
  F856:{source:'PCM', volts:5, members:['cmp','map','app2']},
});
export function referenceNetworkFor(part){return Object.keys(REFERENCE_NETWORKS).find(id => REFERENCE_NETWORKS[id].members.includes(part)) || null;}
export function sharedReferenceLoads(part){const id = referenceNetworkFor(part); return id ? REFERENCE_NETWORKS[id].members.filter(m => m !== part) : [];}
// Behavior of open IPM fuses: open starter/engine-module => no crank; open fuel pump => cranks, won't run.
export function fuseEffects(openFuses){
  const list = openFuses && typeof openFuses[Symbol.iterator] === "function" ? [...openFuses] : Array.isArray(openFuses?.list) ? openFuses.list : [];
  const s = new Set(list.map(Number));
  return {noCrank: s.has(4) || s.has(31), noRun: s.has(28) || s.has(31), fuelPumpPowered: !s.has(28) && !s.has(31), pcmPowered: !s.has(31)};
}
