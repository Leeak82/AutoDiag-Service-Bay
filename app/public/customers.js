// Original customer portraits and follow-up lines. Clues never name the failed part.

export function expressionFor(satisfaction) {
  const n = Number(satisfaction);
  if (!Number.isFinite(n)) return 'neutral';
  if (n >= 80) return 'smile';
  if (n >= 45) return 'neutral';
  if (n >= 20) return 'worried';
  return 'angry';
}

function hueOf(name) {
  let hash = 0;
  for (const ch of String(name || 'Customer')) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  return hash % 360;
}

export function portraitSvg(name, expression) {
  const hue = hueOf(name);
  const mood = ['smile', 'worried', 'angry', 'neutral'].includes(expression) ? expression : 'neutral';
  const mouth = mood === 'smile' ? 'M16 30 Q24 38 32 30' : mood === 'angry' ? 'M16 34 Q24 27 32 34' : mood === 'worried' ? 'M16 32 Q24 30 32 34' : 'M17 31 H31';
  const brow = mood === 'angry' ? 'M14 16 L21 19 M34 16 L27 19' : mood === 'worried' ? 'M13 20 Q18 14 23 19 M25 19 Q30 14 35 20' : 'M14 17 H22 M26 17 H34';
  const eyes = mood === 'angry' ? 'M18 23 H22 M26 23 H30' : 'M18 22 H22 M26 22 H30';
  return `<span class="face" data-mood="${mood}" aria-hidden="true"><svg viewBox="0 0 48 48" width="36" height="36">
    <circle cx="24" cy="24" r="22" fill="hsl(${hue} 38% 42%)" stroke="hsl(${hue} 30% 72%)" stroke-width="2"/>
    <circle cx="24" cy="26" r="14" fill="hsl(${hue} 32% 72%)"/>
    <path d="${brow}" fill="none" stroke="#1c2428" stroke-width="1.6" stroke-linecap="round"/>
    <path d="${eyes}" fill="none" stroke="#1c2428" stroke-width="2" stroke-linecap="round"/>
    <path d="${mouth}" fill="none" stroke="#1c2428" stroke-width="1.7" stroke-linecap="round"/>
  </svg></span>`;
}

export function talk(scenario, asked = []) {
  const askedSet = new Set(asked);
  const complaint = scenario?.complaint || 'Something is wrong and I need it to run.';
  const choices = [];
  if (!askedSet.has('when')) choices.push({id: 'when', label: 'When did it start?'});
  if (!askedSet.has('light')) choices.push({id: 'light', label: 'Any warning light?'});
  if (!askedSet.has('crank')) choices.push({id: 'crank', label: 'Does it crank normally?'});
  if (scenario?.comeback && !askedSet.has('again')) choices.push({id: 'again', label: 'Does it come and go?'});
  const lines = [complaint];
  if (askedSet.has('when')) {
    lines.push(scenario?.category === 'mechanical'
      ? 'It got worse over a few days. It was not one sudden click.'
      : 'It showed up on a cold morning and has been worse since.');
  }
  if (askedSet.has('light')) {
    lines.push((scenario?.codes || []).length
      ? 'Yes. A light came on. I did not write the code down.'
      : 'No light that I noticed.');
  }
  if (askedSet.has('crank')) {
    lines.push(/crank|turn/i.test(complaint)
      ? 'It still turns over. It just will not catch and stay running.'
      : 'Sometimes it turns, and sometimes the dash acts strange first.');
  }
  if (askedSet.has('again') && scenario?.comeback) {
    lines.push('It comes and goes. One minute it feels fine, then the surge is back.');
  }
  return {lines, choices};
}
