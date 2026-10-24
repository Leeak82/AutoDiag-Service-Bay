// Career layer adapted from the user's GearShift Garage ideas:
// an XP curve, shop titles, and level gates for vehicles and jobs.
// No accounts, desktop windows, or scripted step lists — the bay remains the trainer.

export const TITLES = [
  'Lot Porter',
  'Apprentice',
  'Service Tech',
  'Diagnostic Tech',
  'Lead Tech',
  'Master Tech',
  'Shop Foreman'
];

/** XP required to advance FROM level L to L+1. Same shape as GearShift: 150, 250, 350… */
export function costForLevel(level) {
  return 150 + (level - 1) * 100;
}

export function levelInfo(xp) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(Number(xp) || 0));
  while (remaining >= costForLevel(level)) {
    remaining -= costForLevel(level);
    level += 1;
  }
  const span = costForLevel(level);
  return {
    level,
    title: TITLES[Math.min(level - 1, TITLES.length - 1)],
    intoLevel: remaining,
    span,
    pct: Math.round((remaining / span) * 100),
    toNext: span - remaining
  };
}

export function blankCareer() {
  return {xp: 0, mode: 'self', completed: {}, history: []};
}

export function normalizeCareer(raw) {
  const base = blankCareer();
  if (!raw || typeof raw !== 'object') return base;
  const completed = raw.completed && typeof raw.completed === 'object' ? {...raw.completed} : {};
  const history = Array.isArray(raw.history) ? raw.history.slice(-30) : [];
  return {
    xp: Math.max(0, Math.floor(Number(raw.xp) || 0)),
    mode: raw.mode === 'instructor' ? 'instructor' : 'self',
    completed,
    history
  };
}

export function vehicleUnlocked(career, vehicle) {
  const c = normalizeCareer(career);
  if (c.mode === 'instructor') return true;
  return levelInfo(c.xp).level >= (vehicle?.minLevel || 1);
}

export function scenarioUnlocked(career, scenario, vehicle) {
  const c = normalizeCareer(career);
  if (c.mode === 'instructor') return true;
  if (!vehicleUnlocked(c, vehicle)) return false;
  return levelInfo(c.xp).level >= (scenario?.minLevel || 1);
}

/**
 * Record a finished attempt. Workshop XP is awarded once, the first time a job is verified.
 * Later attempts keep the best score and still append history.
 */
export function recordResult(career, result) {
  const next = normalizeCareer(career);
  const score = Math.max(0, Math.round(Number(result.score) || 0));
  const verified = Boolean(result.verified);
  next.history = [...next.history, {
    scenarioId: result.scenarioId,
    title: result.title,
    vehicleName: result.vehicleName,
    score,
    verified,
    mode: next.mode,
    at: result.at || Date.now()
  }].slice(-30);
  if (verified && result.scenarioId) {
    if (next.completed[result.scenarioId] == null) next.xp += Math.max(0, Math.round(Number(result.xp) || 0));
    next.completed[result.scenarioId] = Math.max(next.completed[result.scenarioId] || 0, score);
  }
  return next;
}
