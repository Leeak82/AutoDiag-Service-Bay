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
  const mood = ['smile', 'worried', 'angry', 'neutral', 'talk'].includes(expression) ? expression : 'neutral';
  const mouth = {
    smile: 'M38 78 Q48 90 58 78',
    angry: 'M38 86 Q48 76 58 86',
    worried: 'M38 84 Q48 80 58 86',
    talk: 'M40 80 Q48 88 56 80 Q48 84 40 80',
    neutral: 'M40 82 H56'
  }[mood];
  const brow = mood === 'angry'
    ? 'M30 48 L40 54 M66 48 L56 54'
    : mood === 'worried'
      ? 'M28 56 Q36 46 46 54 M50 54 Q60 46 68 56'
      : 'M32 50 H44 M52 50 H64';
  const eyes = mood === 'angry' ? 'M36 62 H42 M54 62 H60' : 'M36 60 H42 M54 60 H60';
  return `<span class="face" data-mood="${mood}" aria-hidden="true"><svg viewBox="0 0 96 120" width="84" height="104">
    <path d="M18 78 Q16 112 48 116 Q80 112 78 78 Q70 96 48 98 Q26 96 18 78Z" fill="hsl(${hue} 28% 28%)"/>
    <circle cx="48" cy="58" r="28" fill="hsl(${hue} 36% 46%)" stroke="hsl(${hue} 24% 72%)" stroke-width="2"/>
    <path d="M24 50 Q48 18 72 50 Q64 36 48 34 Q32 36 24 50Z" fill="hsl(${hue} 22% 18%)"/>
    <circle cx="48" cy="62" r="20" fill="hsl(${hue} 32% 74%)"/>
    <path d="${brow}" fill="none" stroke="#1c2428" stroke-width="2" stroke-linecap="round"/>
    <path d="${eyes}" fill="none" stroke="#1c2428" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${mouth}" fill="none" stroke="#1c2428" stroke-width="2" stroke-linecap="round"/>
  </svg></span>`;
}

const DIALOGUE = {
  'f150-ckp-01': {
    when: 'It stalled once yesterday. This morning it would not catch at all.',
    light: 'Yes. A light came on after the stall. I did not write anything down.',
    crank: 'It still turns over at a normal speed. It just will not fire.',
    again: 'Yesterday it came back once. Today it will not start at all.'
  },
  'f150-fuse-02': {
    when: 'Right after a jump-start in the parking lot. It has been dead since.',
    light: 'The dash is dim. I am not sure a warning lamp even had power.',
    crank: 'It barely acts alive. The scan tool at the parts store could not talk to it.',
    again: 'No. Since the jump it has stayed dead.'
  },
  'f150-filter-03': {
    when: 'Power fell off all week. This morning it would not start.',
    light: 'No light that I noticed.',
    crank: 'It cranks at a normal speed. It just will not catch.',
    again: 'It got steadily worse. It is not a now-and-then thing.'
  },
  'f150-cmp-04': {
    when: 'The light came on during the last stall. Since then it cranks and never fires.',
    light: 'Yes. A light came on. I did not write the code down.',
    crank: 'The tach flickers while it turns, then nothing. It never stays running.',
    again: 'It comes and goes. Once it almost fired, then it was dead again.'
  },
  'f150-ground-05': {
    when: 'It has been a few days. A parts store said the battery was fine.',
    light: 'Yes. A light came on. They told me it was a crank-sensor code.',
    crank: 'It cranks hard. It just will not start.',
    again: 'No. Once it quit, it stayed quit.'
  },
  'civic-ckp-01': {
    when: 'It stalled in traffic and the light has been on since.',
    light: 'Yes. A light came on. I did not write the code down.',
    crank: 'It still turns over. It just will not fire.',
    again: 'It died once in traffic and has not started since.'
  },
  'civic-coil-02': {
    when: 'This week. It almost catches, then it just cranks.',
    light: 'The light flashes. I did not read a code.',
    crank: 'It cranks, and once I smelled raw fuel.',
    again: 'It almost starts, then it quits. That part repeats.'
  },
  'civic-filter-03': {
    when: 'The long crank showed up after I bought it. Now it will not start.',
    light: 'No light that I noticed.',
    crank: 'It turns a long time and never catches.',
    again: 'It has been getting longer to crank. Not a flicker.'
  },
  'civic-map-04': {
    when: 'Fuel economy fell off last month. The surge showed up after that.',
    light: 'Yes. A light came on. I did not write the code down.',
    crank: 'It starts and idles. The trouble is the surge after that.',
    again: 'It comes and goes. One minute it feels fine, then the surge is back.'
  },
  'civic-ground-05': {
    when: 'Another shop already sold me a sensor. It still will not start.',
    light: 'Yes. A light came on. The other shop said the code was still there.',
    crank: 'It cranks. It will not fire, same as before the other shop touched it.',
    again: 'No. It has not started since the first stall.'
  },
  'duramax-glow-01': {
    when: 'Only this morning, and it is cold. Yesterday afternoon it ran.',
    light: 'Yes. A light came on during the long crank.',
    crank: 'It cranks a long time and will not light off while it is cold.',
    again: 'It comes and goes with the temperature. Warm, it ran. Cold, it will not.'
  },
  'duramax-ckp-02': {
    when: 'It stalled pulling a grade. The tach sat on zero after that.',
    light: 'Yes. A light came on at the stall.',
    crank: 'It cranks with a good battery. The tach never moves.',
    again: 'It died once on the grade and has not fired since.'
  },
  'duramax-rings-03': {
    when: 'It has been hard to keep running for weeks. Oil level is normal.',
    light: 'No light that I noticed.',
    crank: 'It spins fast, pops once, and dies.',
    again: 'The pop is every start now. It is not a one-time noise.'
  },
  'duramax-frp-04': {
    when: 'After the other shop put a lift pump on it. It still will not start.',
    light: 'Yes. A light came on. They said the pump was the whole job.',
    crank: 'It cranks. It never lights off.',
    again: 'No. It has not run since the pump was replaced.'
  },
  'duramax-fuse-05': {
    when: 'The morning after I drove it through deep water.',
    light: 'The scan tool shows no response. I am not sure the module is awake.',
    crank: 'It will not command the injectors. The starter is not the story I came in for.',
    again: 'Since the water it has stayed silent.'
  },
  'prius-12v-01': {
    when: 'After three weeks in an airport lot. The displays flicker.',
    light: 'The screens dim and flicker. I did not get a normal warning I could read.',
    crank: 'It never goes to READY. I do not hear the gas engine join in.',
    again: 'It has been like this since I got back to the car.'
  },
  'prius-interlock-02': {
    when: 'The day I picked it up from the body shop.',
    light: 'The hybrid warning is on.',
    crank: 'It will not READY. Nobody at the body shop opened the high-voltage battery.',
    again: 'It has not READIED since the body shop.'
  },
  'prius-rings-03': {
    when: 'When the gas engine is asked to run. It has felt uneven for a month.',
    light: 'No new light that I noticed.',
    crank: 'The gas engine cranks and will not start. The tailpipe pulse feels uneven.',
    again: 'Every time it tries the gas engine, it does the same thing.'
  },
  'prius-resolver-04': {
    when: 'At a light. The warning came on and it has not READIED since.',
    light: 'Yes. The hybrid warning came on. I did not write a code down.',
    crank: 'The gas engine does not crank. It just refuses READY.',
    again: 'It happened once at the light and has stayed that way.'
  },
  'prius-ect-05': {
    when: 'Fuel use climbed this summer. Cold starts smell rich even when it is hot out.',
    light: 'Yes. A light came on.',
    crank: 'It will READY and drive. It just runs rich.',
    again: 'It comes and goes. Some trips the smell is gone, then it is back.'
  },
  'prius-isolation-06': {
    when: 'After it sat in standing water. It has not gone to READY since.',
    light: 'Yes. A warning lamp is on. I did not open any orange parts.',
    crank: 'It will not READY. I left the high-voltage parts alone.',
    again: 'Since the water it has not READIED once.'
  },
  'dr650-kill-01': {
    when: 'After I dropped it on the right side last weekend.',
    light: 'It has a carburetor. There is no warning lamp to read.',
    crank: 'It cranks on the button and will not fire.',
    again: 'It comes and goes. Once it coughed, then the spark felt gone again.'
  },
  'dr650-carb-02': {
    when: 'It sat with fuel in it all winter. The bowl smells like varnish.',
    light: 'No lamp. It is a carbureted single.',
    crank: 'It cranks and it has spark. It still will not run.',
    again: 'It has not run since I tried it this spring.'
  },
  'dr650-pickup-03': {
    when: 'It died on a washboard road.',
    light: 'No warning lamp on this bike.',
    crank: 'It cranks. The tach never flicks, and a plug-out test showed no spark.',
    again: 'It died on the road and has not sparked since.'
  },
  'dr650-rings-04': {
    when: 'After a carb cleaning. It still only coughs. The last owner said it uses a little oil.',
    light: 'No lamp.',
    crank: 'Spark is strong and the fuel is fresh. It coughs and quits.',
    again: 'Every start ends in the same cough.'
  },
  'dr650-battery-05': {
    when: 'It used to start. Now the lamp dims and it will not spin fast enough.',
    light: 'The lamp just goes dim. There is no check-engine light.',
    crank: 'It clicks and turns too slowly to fire.',
    again: 'It has been weaker every morning this week.'
  }
};

export function talk(scenario, asked = []) {
  const askedSet = new Set(asked);
  const complaint = scenario?.complaint || 'Something is wrong and I need it to run.';
  const script = DIALOGUE[scenario?.id] || {
    when: 'It showed up recently and has not fixed itself.',
    light: (scenario?.codes || []).length ? 'Yes. A light came on. I did not write the code down.' : 'No light that I noticed.',
    crank: /will not start|won't start|no start|will not fire|will not READY|will not go to READY/i.test(complaint)
      ? 'It still turns over. It just will not catch and stay running.'
      : 'It does start. The trouble shows up after that.',
    again: 'It comes and goes. One minute it feels fine, then it is back.'
  };
  const choices = [];
  if (!askedSet.has('when')) choices.push({id: 'when', label: 'When did it start?'});
  if (!askedSet.has('light')) choices.push({id: 'light', label: 'Any warning light?'});
  if (!askedSet.has('crank')) choices.push({id: 'crank', label: 'Does it crank normally?'});
  if ((scenario?.comeback || script.again) && !askedSet.has('again')) choices.push({id: 'again', label: 'Does it come and go?'});
  const lines = [complaint];
  if (askedSet.has('when')) lines.push(script.when);
  if (askedSet.has('light')) lines.push(script.light);
  if (askedSet.has('crank')) lines.push(script.crank);
  if (askedSet.has('again')) lines.push(script.again);
  return {lines, choices};
}
