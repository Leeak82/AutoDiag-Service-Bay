// Layered shop audio. Oscillators only — no recorded samples.
import {CUES} from './game.js';

export const ENGINE_RECIPES = {
  v6: {idleHz: 36, crankHz: 12, clatter: 0.05, whine: 0.12, thump: 0.4, label: 'V6'},
  i4: {idleHz: 42, crankHz: 14, clatter: 0.12, whine: 0.18, thump: 0.35, label: 'inline-4'},
  diesel: {idleHz: 28, crankHz: 10, clatter: 0.85, whine: 0.04, thump: 0.55, label: 'diesel'},
  hybrid: {idleHz: 90, crankHz: 16, clatter: 0, whine: 0.9, thump: 0.12, label: 'hybrid'},
  single: {idleHz: 22, crankHz: 8, clatter: 0.08, whine: 0, thump: 1, label: 'single'}
};

export function familyFor(spec) {
  if (spec?.engineFamily && ENGINE_RECIPES[spec.engineFamily]) return spec.engineFamily;
  if (spec?.id === 'duramax' || spec?.fuelSystem === 'diesel') return 'diesel';
  if (spec?.id === 'civic') return 'i4';
  if (spec?.id === 'prius' || spec?.platform === 'hybrid') return 'hybrid';
  if (spec?.id === 'dr650' || spec?.kind === 'motorcycle') return 'single';
  return 'v6';
}

export function createShopAudio() {
  let ctx = null;
  let muted = false;
  let engine = null;
  let room = null;

  function ac() {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function stopNodes(bag) {
    if (!bag) return;
    for (const node of bag) {
      try { node.stop?.(); } catch {}
      try { node.disconnect?.(); } catch {}
    }
  }

  function tone(freq, dur, type, gain) {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  }

  function playEngine(family, state) {
    const alive = state === 'CRANKING' || state === 'RUNNING' || state === 'KEY ON';
    if (muted || !alive) {
      stopNodes(engine?.nodes);
      engine = null;
      return;
    }
    const recipe = ENGINE_RECIPES[family] || ENGINE_RECIPES.v6;
    if (engine && engine.family === family && engine.state === state) return;
    stopNodes(engine?.nodes);
    const c = ac();
    const master = c.createGain();
    master.gain.value = state === 'KEY ON' ? 0.012 : 0.045;
    master.connect(c.destination);
    const nodes = [master];
    const base = state === 'CRANKING' ? recipe.crankHz : state === 'RUNNING' ? recipe.idleHz : recipe.crankHz * 0.35;
    const add = (type, hz, amount) => {
      if (!amount) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = hz;
      g.gain.value = amount;
      o.connect(g);
      g.connect(master);
      o.start();
      nodes.push(o, g);
    };
    add('sawtooth', base, 0.45);
    add('triangle', base * 2, recipe.thump);
    add('square', base * 7, recipe.clatter * 0.22);
    add('sine', state === 'RUNNING' ? 420 : 180, recipe.whine * 0.2);
    if (state === 'CRANKING') add('sine', 90, 0.4);
    engine = {family, state, nodes};
  }

  return {
    setMuted(flag) {
      muted = Boolean(flag);
      if (muted) {
        stopNodes(engine?.nodes);
        engine = null;
        stopNodes(room);
        room = null;
      }
    },
    ambience() {
      if (muted || room) return;
      const c = ac();
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = 70;
      g.gain.value = 0.007;
      o.connect(g);
      g.connect(c.destination);
      o.start();
      room = [o, g];
    },
    blip(name) {
      if (muted) return;
      const cue = CUES[name];
      if (!cue) return;
      try { tone(cue.freq, cue.dur, cue.type, cue.gain); } catch {}
    },
    syncEngine(family, state) {
      try { playEngine(family, state); } catch {}
    }
  };
}
