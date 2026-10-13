// Logs the six 300 CKP gate items through real sim readings (no hand-set evidence).
export function proveCkp(v){
  const key=v.key,obd=v.obd;v.obd=true;
  v.ignition('KEY ON');v.scan('codes');v.scan('freeze');
  v.measure('dc','ref','ground');
  v.ignition('CRANKING');v.tick?.(200);v.scan('live');v.measure('ac','sig','ground');v.release();
  v.ignition('KEY OFF');v.measure('ohm','gnd','ground');
  v.obd=obd;if(key!=='KEY OFF')v.ignition(key);
  return v.evidenceGate();
}
