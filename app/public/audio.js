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
  let volume = 0.7;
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

  function noise(seconds) {
    const c = ac();
    const length = Math.max(1, Math.floor(c.sampleRate * seconds));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  function playEngine(family, state) {
    const alive = state === 'CRANKING' || state === 'RUNNING' || state === 'KEY ON';
    if (muted || !alive || volume <= 0.01) {
      stopNodes(engine?.nodes);
      engine = null;
      return;
    }
    const recipe = ENGINE_RECIPES[family] || ENGINE_RECIPES.v6;
    if (engine && engine.family === family && engine.state === state) {
      if (engine.master) engine.master.gain.value = (state === 'KEY ON' ? 0.012 : 0.05) * volume;
      return;
    }
    stopNodes(engine?.nodes);
    const c = ac();
    const master = c.createGain();
    master.gain.value = (state === 'KEY ON' ? 0.012 : 0.05) * volume;
    master.connect(c.destination);
    const nodes = [master];
    const base = state === 'CRANKING' ? recipe.crankHz : state === 'RUNNING' ? recipe.idleHz : recipe.crankHz * 0.35;
    const add = (type, hz, amount, detune = 0) => {
      if (!amount) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = hz;
      if (detune) o.detune.value = detune;
      g.gain.value = amount;
      o.connect(g);
      g.connect(master);
      o.start();
      nodes.push(o, g);
    };
    add('sawtooth', base, family === 'single' ? 0.2 : 0.34);
    add('sawtooth', base * 1.5, 0.16, family === 'v6' ? 8 : -6);
    add('triangle', base * (family === 'single' ? 0.5 : 2), recipe.thump * (family === 'single' ? 0.9 : 0.55));
    add('square', base * (family === 'diesel' ? 6.2 : 3.4), recipe.clatter * 0.28);
    if (family === 'diesel') {
      const src = c.createBufferSource();
      src.buffer = noise(1.2);
      src.loop = true;
      const g = c.createGain();
      g.gain.value = 0.22;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start();
      nodes.push(src, g, filter);
    }
    if (family === 'hybrid') {
      add('sine', state === 'RUNNING' ? 620 : 240, recipe.whine * 0.45);
      add('sine', state === 'RUNNING' ? 1240 : 180, 0.12, 14);
      if (state === 'RUNNING') add('triangle', recipe.idleHz * 0.35, 0.18);
    } else {
      add('sine', state === 'RUNNING' ? 280 : 140, recipe.whine * 0.25);
    }
    if (family === 'i4') add('square', base * 4, 0.08, 18);
    if (state === 'CRANKING') {
      add('sawtooth', 62, 0.42);
      add('triangle', 124, 0.16, 10);
    }
    engine = {family, state, nodes, master};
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
    setVolume(value) {
      const next = Math.min(1, Math.max(0, Number(value) || 0));
      volume = next;
      if (engine?.master) engine.master.gain.value = (engine.state === 'KEY ON' ? 0.012 : 0.05) * volume;
      if (room?.gain) room.gain.gain.value = 0.02 * volume;
    },
    ambience() {
      if (muted || room || volume <= 0.01) return;
      const c = ac();
      const master = c.createGain();
      master.gain.value = 0.02 * volume;
      master.connect(c.destination);
      const hum = c.createOscillator();
      const humGain = c.createGain();
      hum.type = 'sine';
      hum.frequency.value = 58;
      humGain.gain.value = 0.35;
      hum.connect(humGain);
      humGain.connect(master);
      hum.start();
      const air = c.createBufferSource();
      air.buffer = noise(2);
      air.loop = true;
      const airGain = c.createGain();
      airGain.gain.value = 0.18;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 400;
      air.connect(filter);
      filter.connect(airGain);
      airGain.connect(master);
      air.start();
      const tick = c.createOscillator();
      const tickGain = c.createGain();
      tick.type = 'square';
      tick.frequency.value = 2.2;
      tickGain.gain.value = 0.04;
      tick.connect(tickGain);
      tickGain.connect(master);
      tick.start();
      room = [hum, humGain, air, airGain, filter, tick, tickGain, master];
      room.gain = master;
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
