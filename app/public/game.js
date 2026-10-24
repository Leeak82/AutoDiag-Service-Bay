// Shop-floor game layer. Scoring in simulation.js is unchanged.
// Sounds are cue recipes for the Web Audio API, synthesized in the page.
// Art stays original SVG in scene.js. Nothing here is borrowed from another trainer.

export const CUES = {
  click: {freq: 240, dur: 0.045, type: 'square', gain: 0.04},
  good: {freq: 680, dur: 0.09, type: 'sine', gain: 0.05},
  deny: {freq: 130, dur: 0.14, type: 'sawtooth', gain: 0.03},
  crank: {freq: 58, dur: 0.22, type: 'triangle', gain: 0.05},
  start: {freq: 196, dur: 0.28, type: 'sine', gain: 0.05},
  spark: {freq: 1480, dur: 0.03, type: 'square', gain: 0.03},
  relay: {freq: 96, dur: 0.07, type: 'square', gain: 0.05},
  level: {freq: 523, dur: 0.2, type: 'triangle', gain: 0.06},
  meter: {freq: 880, dur: 0.04, type: 'square', gain: 0.03},
  ui: {freq: 520, dur: 0.035, type: 'sine', gain: 0.03},
  starter: {freq: 90, dur: 0.18, type: 'sawtooth', gain: 0.04},
  tool: {freq: 340, dur: 0.05, type: 'square', gain: 0.03},
  clack: {freq: 180, dur: 0.06, type: 'triangle', gain: 0.04}
};

export const UPGRADES = [
  {id: 'smoke', name: 'Smoke machine', cost: 120, detail: 'Pressurizes the intake on every vehicle here. The scope stays in the starter kit.'},
  {id: 'scope-pro', name: 'Lab scope upgrade', cost: 180, detail: 'A second, finer trace on the starter scope. It does not replace the free scope.'},
  {id: 'transducer', name: 'Pressure transducer', cost: 160, detail: 'Reads fuel, rail, or carb feed on whichever vehicle is in the bay.'},
  {id: 'scan-pro', name: 'Enhanced scan tool', cost: 200, detail: 'Adds a fuller data list. The starter scan tool still does codes and tach.'},
  {id: 'lift', name: 'Two-post lift', cost: 240, detail: 'Raises the vehicle so the underbody is in reach on every platform, including the bike.'},
  {id: 'rail-gauge', name: 'Fuel and rail gauge', cost: 140, detail: 'A dedicated pressure gauge for gas rail, diesel rail, and carb feed.'},
  {id: 'hv-tester', name: 'HV insulation tester', cost: 220, detail: 'Reads insulation on the orange hybrid system after gloves and the service plug.'}
];

export const BADGES = [
  {id: 'walkthrough', name: 'First latch', detail: 'Finish the bay walkthrough.'},
  {id: 'first-pay', name: 'Clocked out', detail: 'Verify a repair and close the order.'},
  {id: 'clean-hands', name: 'Clean hands', detail: 'Verify a job without replacing the wrong part.'},
  {id: 'quick-bay', name: 'Quick bay', detail: 'Verify a job in under eight minutes.'},
  {id: 'streak-3', name: 'On a roll', detail: 'Land three correct measurements in a row.'},
  {id: 'daily-done', name: 'Daily board', detail: 'Verify the daily challenge job.'},
  {id: 'all-platforms', name: 'Five bays', detail: 'Verify a job on every platform.'}
];

export const TUTORIAL_STEPS = [
  {id: 'hood', title: 'Open the hood', text: 'Drag the hood latch up, or tap it, and look into the bay.'},
  {id: 'key', title: 'Turn the key', text: 'Switch the key on. Hold crank only when you mean to spin the engine.'},
  {id: 'scan', title: 'Plug in the scan tool', text: 'Choose the scan tool, open the cabin, and connect the cable to the port.'},
  {id: 'measure', title: 'Take a measurement', text: 'Drag a meter lead onto a terminal, or read fuel, spark, or a sensor voltage. A complaint or a code read does not count.'}
];

export function blankPlay() {
  return {
    elapsedMs: 0,
    satisfaction: 100,
    purse: 0,
    wallet: 0,
    streak: 0,
    bestStreak: 0,
    evidenceSeen: 0,
    penaltySeen: 0,
    verifiedSeen: false,
    dailyClaimed: '',
    badges: [],
    tutorial: {done: [], skipped: false},
    muted: false,
    motionChoice: null,
    owned: [],
    comebackHeard: '',
    volume: 0.7,
    board: null,
    returnId: '',
    jobOffer: 0,
    jobComeback: false
  };
}

export function normalizePlay(raw) {
  const base = blankPlay();
  if (!raw || typeof raw !== 'object') return base;
  const tutorial = raw.tutorial && typeof raw.tutorial === 'object' ? raw.tutorial : {};
  return {
    ...base,
    elapsedMs: Math.max(0, Math.floor(Number(raw.elapsedMs) || 0)),
    satisfaction: clamp(raw.satisfaction, 0, 100, 100),
    purse: Math.round(Number(raw.purse) || 0),
    wallet: Math.round(Number(raw.wallet) || 0),
    streak: Math.max(0, Math.floor(Number(raw.streak) || 0)),
    bestStreak: Math.max(0, Math.floor(Number(raw.bestStreak) || 0)),
    evidenceSeen: Math.max(0, Math.floor(Number(raw.evidenceSeen) || 0)),
    penaltySeen: Math.max(0, Math.floor(Number(raw.penaltySeen) || 0)),
    verifiedSeen: Boolean(raw.verifiedSeen),
    dailyClaimed: typeof raw.dailyClaimed === 'string' ? raw.dailyClaimed : '',
    badges: Array.isArray(raw.badges) ? raw.badges.filter(id => BADGES.some(b => b.id === id)) : [],
    tutorial: {
      done: Array.isArray(tutorial.done) ? tutorial.done.filter(id => TUTORIAL_STEPS.some(s => s.id === id)) : [],
      skipped: Boolean(tutorial.skipped)
    },
    muted: Boolean(raw.muted),
    motionChoice: raw.motionChoice === 'reduce' || raw.motionChoice === 'full' ? raw.motionChoice : null,
    owned: Array.isArray(raw.owned) ? raw.owned.filter(id => UPGRADES.some(item => item.id === id)) : [],
    comebackHeard: typeof raw.comebackHeard === 'string' ? raw.comebackHeard : '',
    volume: clamp(Math.round((Number(raw.volume) || 0.7) * 100), 0, 100, 70) / 100,
    board: normalizeBoard(raw.board),
    returnId: typeof raw.returnId === 'string' ? raw.returnId : '',
    jobOffer: Math.max(0, Math.round(Number(raw.jobOffer) || 0)),
    jobComeback: Boolean(raw.jobComeback)
  };
}

function normalizeBoard(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const queue = Array.isArray(raw.queue) ? raw.queue.filter(card => card && typeof card.scenarioId === 'string').map(card => ({
    scenarioId: card.scenarioId,
    customer: String(card.customer || 'Customer'),
    title: String(card.title || 'Waiting job'),
    vehicleId: String(card.vehicleId || ''),
    tier: ['intro', 'medium', 'hard'].includes(card.tier) ? card.tier : 'intro',
    pay: Math.max(0, Math.round(Number(card.pay) || 0)),
    arrived: Math.max(0, Math.round(Number(card.arrived) || 0)),
    patience: Math.max(0, Math.round(Number(card.patience) || 0)),
    maxPatience: Math.max(1, Math.round(Number(card.maxPatience) || Number(card.patience) || 1)),
    list: Math.max(0, Math.round(Number(card.list) || Number(card.pay) || 0)),
    comeback: Boolean(card.comeback),
    mood: card.comeback ? 'angry' : 'neutral'
  })) : [];
  return {
    now: Math.max(0, Math.round(Number(raw.now) || 0)),
    nextArrival: Math.max(0, Math.round(Number(raw.nextArrival) || 0)),
    queue
  };
}

function clamp(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function noteAction(play, kind) {
  const next = {...play};
  if (kind === 'good') {
    next.streak += 1;
    next.bestStreak = Math.max(next.bestStreak, next.streak);
    next.satisfaction = Math.min(100, next.satisfaction + 3);
    next.purse += 6 + next.streak * 2;
  } else if (kind === 'wrong') {
    next.streak = 0;
    next.satisfaction = Math.max(0, next.satisfaction - 14);
    next.purse -= 10;
  } else if (kind === 'verified') {
    next.satisfaction = Math.min(100, next.satisfaction + 8);
    next.purse += 50 + next.streak * 5;
  }
  return next;
}

export function tickPlay(play, ms) {
  const add = Math.max(0, Math.floor(Number(ms) || 0));
  const before = Math.floor(play.elapsedMs / 20000);
  const elapsedMs = play.elapsedMs + add;
  const drops = Math.max(0, Math.floor(elapsedMs / 20000) - before);
  const satisfaction = play.verifiedSeen ? play.satisfaction : Math.max(0, play.satisfaction - drops);
  return {...play, elapsedMs, satisfaction};
}

export function spendable(play) {
  return Math.max(0, Math.round((Number(play?.wallet) || 0) + (Number(play?.purse) || 0)));
}

export function bankJob(play, score) {
  const minutes = Math.floor((Number(play?.elapsedMs) || 0) / 60000);
  const offer = Math.round(Number(play?.jobOffer) || 0);
  const numericScore = Number(score) || 0;
  const timeCut = minutes * 3;
  const scoreBump = Math.round((numericScore - 70) * 0.4);
  const paid = offer > 0
    ? Math.max(0, offer + scoreBump - timeCut)
    : Math.max(0, Math.round(numericScore * 2 - timeCut));
  return {
    ...play,
    wallet: Math.max(0, (Number(play.wallet) || 0) + paid),
    lastPayout: {
      offer,
      score: numericScore,
      scoreBump: offer > 0 ? scoreBump : 0,
      minutes,
      timeCut,
      paid,
      comeback: Boolean(play?.jobComeback)
    }
  };
}

export function localDateId(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function payout(play, score) {
  const minutes = Math.floor(play.elapsedMs / 60000);
  return Math.max(0, Math.round((Number(score) || 0) * 2 + play.purse - minutes * 3));
}

export function formatClock(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function dailyChallenge(ids, dateStr) {
  const list = Array.isArray(ids) ? ids.filter(Boolean) : [];
  if (!list.length) return null;
  const key = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : '1970-01-01';
  let hash = 0;
  for (const ch of key) hash = (Math.imul(hash, 33) + ch.charCodeAt(0)) >>> 0;
  return {date: key, scenarioId: list[hash % list.length], bonus: 40};
}

export function countedEvidence(snap) {
  if (snap && Object.prototype.hasOwnProperty.call(snap, 'measured')) return Math.max(0, snap.measured | 0);
  return Math.max(0, snap?.evidence | 0);
}

export function primePlay(play, snap) {
  return {
    ...play,
    evidenceSeen: countedEvidence(snap),
    penaltySeen: Math.max(0, snap?.penalties | 0),
    verifiedSeen: Boolean(snap?.verified)
  };
}

function stepReady(id, world) {
  if (id === 'hood') return Boolean(world?.hood);
  if (id === 'key') return Boolean(world?.key && world.key !== 'KEY OFF');
  if (id === 'scan') return Boolean(world?.obd);
  if (id === 'measure') return countedEvidence(world) > 0;
  return false;
}

export function tutorialView(progress, world) {
  const skipped = Boolean(progress?.skipped);
  const done = [];
  if (!skipped) {
    for (const step of TUTORIAL_STEPS) {
      if ((progress?.done || []).includes(step.id) || stepReady(step.id, world)) done.push(step.id);
      else break;
    }
  }
  const step = skipped ? null : TUTORIAL_STEPS.find(item => !done.includes(item.id)) || null;
  return {
    done: skipped ? TUTORIAL_STEPS.map(item => item.id) : done,
    step,
    index: step ? TUTORIAL_STEPS.indexOf(step) : TUTORIAL_STEPS.length,
    total: TUTORIAL_STEPS.length,
    complete: skipped || !step
  };
}

export function syncPlay(play, snap) {
  let next = {...play, tutorial: {done: [...(play.tutorial?.done || [])], skipped: Boolean(play.tutorial?.skipped)}};
  const events = [];
  const evidence = countedEvidence(snap);
  const penalties = Math.max(0, snap?.penalties | 0);
  if (evidence > next.evidenceSeen) {
    const gain = evidence - next.evidenceSeen;
    for (let i = 0; i < gain; i++) next = noteAction(next, 'good');
    next.evidenceSeen = evidence;
    events.push(next.streak >= 3 ? 'streak' : 'good');
  }
  if (penalties > next.penaltySeen) {
    next = noteAction(next, 'wrong');
    next.penaltySeen = penalties;
    events.push('wrong');
  }
  if (snap?.verified && !next.verifiedSeen) {
    next = noteAction(next, 'verified');
    next.verifiedSeen = true;
    if (snap.dailyId && snap.scenarioId === snap.dailyId && next.dailyClaimed !== snap.dailyId) {
      next.purse += 40;
      next.dailyClaimed = snap.dailyId;
      events.push('daily');
    }
    events.push('verified');
  }
  const tutorial = tutorialView(next.tutorial, snap);
  if (!next.tutorial.skipped && tutorial.done.length > next.tutorial.done.length) events.push('tutorial');
  next.tutorial = {done: tutorial.done, skipped: next.tutorial.skipped};
  return {play: next, events, tutorial};
}

export function skipTutorial(play) {
  return {...play, tutorial: {done: TUTORIAL_STEPS.map(step => step.id), skipped: true}};
}

export function awardBadges(play, ctx) {
  const have = new Set(play.badges || []);
  const unlocked = [];
  const consider = (id, ok) => {
    if (ok && !have.has(id)) {
      have.add(id);
      unlocked.push(id);
    }
  };
  consider('walkthrough', ctx.tutorialComplete);
  consider('first-pay', ctx.verified);
  consider('clean-hands', ctx.verified && (ctx.wrongParts | 0) === 0);
  consider('quick-bay', ctx.verified && ctx.elapsedMs > 0 && ctx.elapsedMs < 8 * 60 * 1000);
  consider('streak-3', play.bestStreak >= 3);
  consider('daily-done', ctx.verified && ctx.scenarioId && ctx.scenarioId === ctx.dailyId);
  consider('all-platforms', (ctx.platforms | 0) >= 5);
  return {badges: [...have], unlocked};
}

export function levelCelebration(beforeLevel, afterLevel, title) {
  if (!(afterLevel > beforeLevel)) return null;
  return {level: afterLevel, title: title || '', message: `Level ${afterLevel} · ${title || 'Tech'}`};
}

export function customerCard(scenario) {
  const name = scenario?.customer || 'Customer';
  let hash = 0;
  for (const ch of name) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  const complaint = scenario?.complaint || 'Something is wrong and I need it to run.';
  const follow = 'Tell me what you find. I would rather pay for a test than for the wrong part.';
  const initials = name.split(/\s+/).filter(Boolean).map(word => word[0]).join('').slice(0, 2).toUpperCase() || 'C';
  return {name, hue: hash % 360, initials, lines: [complaint, follow]};
}

const OPENING_IDS = ['f150-filter-03', 'civic-coil-02', 'duramax-rings-03', 'dr650-carb-02'];

export function offerFor(job) {
  const tier = difficultyTier(job);
  const base = tier === 'hard' ? 180 : tier === 'medium' ? 120 : 80;
  return base + Math.round((Number(job?.xp) || 100) / 10);
}

const BOARD_PATIENCE = 1200000;
const COMEBACK_PATIENCE = 720000;

function boardCard(job, arrived, comeback) {
  const tier = difficultyTier(job);
  const list = offerFor(job);
  const patience = comeback ? COMEBACK_PATIENCE : BOARD_PATIENCE;
  return {
    scenarioId: job.id,
    customer: job.customer || 'Customer',
    title: job.title || 'Waiting job',
    vehicleId: job.vehicleId || '',
    tier,
    list,
    pay: comeback ? Math.round(list * 0.6) : list,
    arrived,
    patience,
    maxPatience: patience,
    comeback: Boolean(comeback),
    mood: comeback ? 'angry' : 'neutral'
  };
}

export function freshBoard(jobs, now = 0) {
  const list = Array.isArray(jobs) ? jobs : [];
  const byId = Object.fromEntries(list.map(job => [job.id, job]));
  const queue = OPENING_IDS.map(id => byId[id]).filter(Boolean).map((job, index) => boardCard(job, now - index * 4000, false));
  return {now, nextArrival: now + 45000, queue};
}

export function advanceBoard(board, jobs, dt = 0) {
  const list = Array.isArray(jobs) ? jobs : [];
  const step = Math.max(0, Math.round(Number(dt) || 0));
  const now = Math.max(0, Math.round(Number(board?.now) || 0)) + step;
  let nextArrival = Math.max(0, Math.round(Number(board?.nextArrival) || now + 45000));
  let queue = (board?.queue || []).map(card => ({...card, patience: card.patience - step})).filter(card => card.patience > 0);
  const seen = () => new Set(queue.map(card => card.scenarioId));
  while (now >= nextArrival && queue.length < 6) {
    const job = list.find(item => !seen().has(item.id));
    if (!job) break;
    queue.push(boardCard(job, now, false));
    nextArrival += 40000;
  }
  return {now, nextArrival, queue};
}

export function takeFromBoard(board, scenarioId) {
  return {...(board || {now: 0, nextArrival: 0, queue: []}), queue: (board?.queue || []).filter(card => card.scenarioId !== scenarioId)};
}

export function abandonToBoard(play, scenario) {
  if (!scenario?.id) return play;
  const board = play.board || {now: 0, nextArrival: 45000, queue: []};
  if ((board.queue || []).some(card => card.scenarioId === scenario.id && card.comeback)) return play;
  const card = boardCard(scenario, board.now || 0, true);
  return {
    ...play,
    wallet: Math.max(0, (Number(play.wallet) || 0) - 25),
    satisfaction: Math.max(0, (Number(play.satisfaction) || 0) - 18),
    returnId: scenario.id,
    board: {...board, queue: [card, ...(board.queue || [])].slice(0, 6)}
  };
}

export function buyUpgrade(play, id) {
  const item = UPGRADES.find(entry => entry.id === id);
  if (!item) return {play, ok: false, reason: 'Unknown tool'};
  const owned = Array.isArray(play.owned) ? play.owned : [];
  if (owned.includes(id)) return {play, ok: false, reason: 'Already in the box'};
  const purse = Number(play.purse) || 0;
  const wallet = Number(play.wallet) || 0;
  if (purse + wallet < item.cost) return {play, ok: false, reason: 'Not enough shop pay'};
  const fromPurse = Math.min(Math.max(purse, 0), item.cost);
  return {play: {...play, purse: purse - fromPurse, wallet: wallet - (item.cost - fromPurse), owned: [...owned, id]}, ok: true, reason: `${item.name} unlocked`};
}

export function pinchZoom(startZoom, startDist, dist) {
  if (!(startDist >= 8)) return startZoom;
  const next = startZoom * (dist / startDist);
  if (!Number.isFinite(next)) return startZoom;
  return Math.min(2.6, Math.max(0.8, next));
}

export function packProgress(data) {
  return JSON.stringify({
    kind: 'autodiag-progress',
    version: 1,
    exportedAt: data?.at || new Date().toISOString(),
    career: data?.career || null,
    play: data?.play || null,
    bay: data?.bay || null
  });
}

export function unpackProgress(text) {
  const data = JSON.parse(text);
  if (!data || data.kind !== 'autodiag-progress' || data.version !== 1) throw new Error('Not an AutoDiag progress file');
  return {career: data.career || null, play: data.play || null, bay: data.bay || null};
}

export function comebackLine(scenario, elapsedMs) {
  if (!scenario?.comeback) return null;
  const t = Number(elapsedMs) || 0;
  if (t < 12000 || t > 20000) return null;
  return 'It just did it again — the symptom comes and goes.';
}

export function difficultyTier(job) {
  const label = String(job?.difficulty || '');
  if (/lead|master|foreman/i.test(label)) return 'hard';
  if (/tech/i.test(label)) return 'medium';
  return 'intro';
}

export function motionReduced(play, prefersReduced) {
  if (play?.motionChoice === 'reduce') return true;
  if (play?.motionChoice === 'full') return false;
  return Boolean(prefersReduced);
}
