const STAGES = [
  {
    id: 'confirm',
    title: 'Confirm',
    detail: 'Reproduce the complaint before diagnosing.',
    action: () => document.querySelector('#orderButton')?.click()
  },
  {
    id: 'test',
    title: 'Test',
    detail: 'Use connected tools and build evidence before replacing parts.',
    action: () => document.querySelector('#notesButton')?.click()
  },
  {
    id: 'repair',
    title: 'Repair',
    detail: 'Carry out the justified repair physically in the bay.',
    action: () => {
      document.querySelector('[data-view="under"]')?.click();
      document.querySelector('[data-tool="hand"]')?.click();
    }
  },
  {
    id: 'verify',
    title: 'Verify',
    detail: 'Prove the fix with the running engine. OBD cars need a clean rescan. The carbureted bike needs a steady tach.',
    action: () => {
      document.querySelector('[data-tool="scanner"]')?.click();
      document.querySelector('[data-view="interior"]')?.click();
    }
  }
];

export function deriveWorkflow(vehicle = {}) {
  const evidence = vehicle.evidence || {};
  const has = key => Boolean(evidence[key]);
  const proofCount = ['reference', 'ground', 'signal', 'continuity'].filter(has).length;

  let confirm = vehicle.proof?.confirm
    ? vehicle.proof.confirm.every(has)
    : Boolean(has('complaint') || has('rpm'));
  let test = vehicle.proof?.test
    ? vehicle.proof.test.every(has)
    : Boolean(has('dtc') && has('rpm') && proofCount === 4);
  let repair;
  if (vehicle.repair?.procedure === 'circuit') {
    const faults = vehicle.scenario?.faults || [];
    repair = Number(vehicle.replacements || 0) > 0 && faults.every(f => !f.circuit || vehicle.circuits?.[f.circuit]?.condition === 'healthy');
  } else if (vehicle.repair?.component) {
    const part = vehicle.components?.[vehicle.repair.component];
    repair = Number(vehicle.replacements || 0) > 0 && part?.installed === true && part?.condition === 'healthy';
    if (vehicle.repair.needsBolt) repair = repair && vehicle.bolt === 3;
    if (vehicle.repair.needsConnector) repair = repair && vehicle.connectors?.[vehicle.repair.needsConnector]?.connected === true;
  } else {
    repair = Number(vehicle.replacements || 0) > 0 && vehicle.components?.ckp?.installed === true && vehicle.components?.ckp?.condition === 'healthy' && vehicle.bolt === 3 && vehicle.connectors?.ckp?.connected === true;
  }
  let verify = Boolean(vehicle.verified || vehicle.complete);

  if (vehicle.complete) confirm = test = repair = verify = true;

  const status = { confirm, test, repair, verify };
  const current = STAGES.find(stage => !status[stage.id])?.id || 'complete';
  const completed = Object.values(status).filter(Boolean).length;

  return { ...status, current, completed, proofCount, title: vehicle.jobTitle || '' };
}

function readVehicle() {
  try {
    return JSON.parse(localStorage.getItem('autodiag-v1') || '{}').vehicle || {};
  } catch {
    return {};
  }
}

function render() {
  const rail = document.querySelector('#workflowRail');
  if (!rail) return;

  const snapshot = deriveWorkflow(readVehicle());
  const label = rail.querySelector('[data-workflow-progress]');
  const focus = rail.querySelector('[data-workflow-focus]');

  if (label) label.textContent = snapshot.current === 'complete' ? '4/4 complete' : `${snapshot.completed}/4 complete`;
  const title = rail.querySelector('[data-workflow-title]');
  if (title && snapshot.title) title.textContent = snapshot.title;

  for (const stage of STAGES) {
    const button = rail.querySelector(`[data-workflow-stage="${stage.id}"]`);
    if (!button) continue;
    const done = snapshot[stage.id];
    const current = snapshot.current === stage.id;

    button.classList.toggle('done', done);
    button.classList.toggle('current', current);
    button.setAttribute('aria-current', current ? 'step' : 'false');
    button.querySelector('.workflow-status').textContent = done ? '✓' : current ? '→' : '·';
  }

  const currentStage = STAGES.find(stage => stage.id === snapshot.current);
  if (focus) {
    focus.textContent = currentStage
      ? `Current focus: ${currentStage.detail}`
      : 'Workflow complete: diagnosis, repair, and verification are recorded.';
  }
}

function init() {
  const rail = document.querySelector('#workflowRail');
  if (!rail) return;

  for (const stage of STAGES) {
    rail.querySelector(`[data-workflow-stage="${stage.id}"]`)?.addEventListener('click', stage.action);
  }

  render();
  setInterval(render, 750);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) render();
  });
}

if (typeof document !== 'undefined') init();
