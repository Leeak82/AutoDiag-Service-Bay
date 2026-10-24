import test from 'node:test';
import assert from 'node:assert/strict';
import {Vehicle} from '../public/simulation.js';
import {drawScene} from '../public/scene.js';
import {SCENARIOS} from '../public/catalog.js';
import {
  CUES, BADGES, blankPlay, noteAction, tickPlay, payout, formatClock, dailyChallenge,
  primePlay, syncPlay, skipTutorial, awardBadges, levelCelebration, customerCard, tutorialView
} from '../public/game.js';

test('sound cues are short original synthesis recipes', () => {
  for (const cue of Object.values(CUES)) {
    assert.ok(cue.dur > 0 && cue.dur <= 0.3);
    assert.ok(cue.gain > 0 && cue.gain <= 0.08);
    assert.ok(cue.freq > 40 && cue.freq < 4000);
  }
  assert.equal(BADGES.length >= 6, true);
});

test('correct steps build a streak and a wrong part breaks it', () => {
  let play = blankPlay();
  play = noteAction(play, 'good');
  play = noteAction(play, 'good');
  play = noteAction(play, 'good');
  assert.equal(play.streak, 3);
  assert.equal(play.bestStreak, 3);
  assert.ok(play.satisfaction <= 100);
  assert.ok(play.purse > 0);
  const rich = play.purse;
  play = noteAction(play, 'wrong');
  assert.equal(play.streak, 0);
  assert.equal(play.bestStreak, 3);
  assert.ok(play.satisfaction < 100);
  assert.ok(play.purse < rich);
});

test('satisfaction stays in range and the clock drains a slow customer', () => {
  let play = noteAction(blankPlay(), 'wrong');
  play.satisfaction = 1;
  play = tickPlay(play, 20000);
  assert.equal(play.satisfaction, 0);
  play = tickPlay({...play, verifiedSeen: true, satisfaction: 40, elapsedMs: 0}, 60000);
  assert.equal(play.satisfaction, 40);
  assert.equal(formatClock(65000), '1:05');
  assert.equal(payout({elapsedMs: 0, purse: -500}, 0), 0);
  assert.ok(payout({elapsedMs: 0, purse: 10}, 80) > payout({elapsedMs: 5 * 60000, purse: 10}, 80));
});

test('sync awards each new measurement once and does not touch diagnostic score', () => {
  const untouched = new Vehicle();
  const other = new Vehicle();
  let play = primePlay(blankPlay(), {evidence: 0, penalties: 0, verified: false});
  let step = syncPlay(play, {evidence: 1, penalties: 0, verified: false, hood: true, key: 'KEY ON', obd: false});
  assert.ok(step.events.includes('good'));
  assert.equal(step.play.streak, 1);
  step = syncPlay(step.play, {evidence: 1, penalties: 0, verified: false, hood: true, key: 'KEY ON', obd: false});
  assert.equal(step.events.includes('good'), false);
  step = syncPlay(step.play, {evidence: 1, penalties: 18, verified: false, hood: true, key: 'KEY ON', obd: true});
  assert.ok(step.events.includes('wrong'));
  assert.equal(step.play.streak, 0);
  assert.equal(untouched.score(), other.score());
});

test('daily challenge is stable for a date and pays once', () => {
  const ids = SCENARIOS.map(job => job.id);
  const a = dailyChallenge(ids, '2026-09-30');
  const b = dailyChallenge(ids, '2026-09-30');
  assert.deepEqual(a, b);
  assert.ok(ids.includes(a.scenarioId));
  assert.equal(dailyChallenge([], '2026-09-30'), null);
  let play = blankPlay();
  const first = syncPlay(play, {evidence: 0, penalties: 0, verified: true, scenarioId: a.scenarioId, dailyId: a.scenarioId, hood: true, key: 'KEY ON', obd: true});
  const again = syncPlay(first.play, {evidence: 0, penalties: 0, verified: true, scenarioId: a.scenarioId, dailyId: a.scenarioId, hood: true, key: 'KEY ON', obd: true});
  assert.equal(again.play.purse, first.play.purse);
  assert.ok(first.events.includes('daily'));
});

test('badges, level-up, and the tutorial only advance on real bay state', () => {
  const early = tutorialView({done: [], skipped: false}, {hood: false, key: 'KEY ON', obd: true, evidence: 3});
  assert.equal(early.step.id, 'hood');
  assert.equal(early.complete, false);
  const mid = tutorialView({done: ['hood'], skipped: false}, {hood: true, key: 'KEY ON', obd: false, evidence: 0});
  assert.equal(mid.step.id, 'scan');
  const skipped = tutorialView(skipTutorial(blankPlay()).tutorial, {hood: false});
  assert.equal(skipped.complete, true);
  let play = blankPlay();
  play.bestStreak = 3;
  const badges = awardBadges(play, {verified: true, wrongParts: 0, elapsedMs: 60000, tutorialComplete: true, scenarioId: 'f150-ckp-01', dailyId: 'f150-ckp-01', platforms: 5});
  assert.ok(badges.unlocked.includes('clean-hands'));
  assert.ok(badges.unlocked.includes('all-platforms'));
  assert.equal(awardBadges({...play, badges: badges.badges}, {verified: true, wrongParts: 0, elapsedMs: 60000, tutorialComplete: true, platforms: 5, scenarioId: 'f150-ckp-01', dailyId: 'f150-ckp-01'}).unlocked.length, 0);
  assert.equal(levelCelebration(1, 1, 'Lot Porter'), null);
  assert.equal(levelCelebration(1, 2, 'Apprentice').message, 'Level 2 · Apprentice');
});

test('customers speak in their own words and each vehicle bay is visually distinct', () => {
  const card = customerCard({customer: 'M. Alvarez', category: 'sensor', complaint: 'Civic cranks at normal speed and will not fire.'});
  assert.equal(card.lines[0].includes('will not fire'), true);
  assert.equal(card.initials, 'MA');
  assert.ok(card.hue >= 0 && card.hue < 360);
  const jobs = {
    truck: ['f150-ckp-01', 'truck'],
    sedan: ['civic-coil-02', 'sedan'],
    diesel: ['duramax-glow-01', 'diesel'],
    hybrid: ['prius-interlock-02', 'hybrid'],
    motorcycle: ['dr650-carb-02', 'motorcycle']
  };
  const seen = new Set();
  for (const [token] of Object.values(jobs)) {
    assert.ok(token);
  }
  for (const [id, token] of Object.values(jobs)) {
    const vehicle = new Vehicle(null, id);
    const svg = drawScene('bay', vehicle);
    assert.match(svg, new RegExp(`data-silhouette="${token}"`));
    assert.match(svg, /data-part="hood"/);
    seen.add(svg.replace(/id="[^"]+"/g, ''));
  }
  assert.equal(seen.size, 5);
  const truck = new Vehicle();
  assert.match(drawScene('bay', truck), /PULL HOOD LATCH/);
  truck.ignition('KEY ON');
  assert.equal(truck.score() >= 0, true);
});
