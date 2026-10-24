// Original material library for the service-bay illustrations.
// No third-party art. Gradients and filters stand in for metal, rubber, and plastic.

export const materialDefs = `<defs>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d5dee2"/><stop offset=".18" stop-color="#8b9ca3"/><stop offset=".45" stop-color="#5c7178"/><stop offset=".72" stop-color="#8ea0a6"/><stop offset="1" stop-color="#2c3e46"/></linearGradient>
<linearGradient id="aluminum" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f2f6f6"/><stop offset=".22" stop-color="#b7c4c6"/><stop offset=".5" stop-color="#7e9296"/><stop offset=".78" stop-color="#c5d0d2"/><stop offset="1" stop-color="#3e555c"/></linearGradient>
<linearGradient id="blue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6ea3b0"/><stop offset=".35" stop-color="#2f6272"/><stop offset=".7" stop-color="#3d7c8c"/><stop offset="1" stop-color="#163844"/></linearGradient>
<linearGradient id="black" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3c4e56"/><stop offset=".4" stop-color="#1a282e"/><stop offset="1" stop-color="#0a1216"/></linearGradient>
<linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4f7f8"/><stop offset=".4" stop-color="#aebcbf"/><stop offset="1" stop-color="#3e4e54"/></linearGradient>
<linearGradient id="green" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#9ec48a"/><stop offset=".45" stop-color="#3f6844"/><stop offset="1" stop-color="#173024"/></linearGradient>
<linearGradient id="teal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b7ebe2"/><stop offset=".4" stop-color="#2f7c78"/><stop offset="1" stop-color="#12383c"/></linearGradient>
<linearGradient id="orange" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0c27a"/><stop offset=".45" stop-color="#c46a32"/><stop offset="1" stop-color="#3a2418"/></linearGradient>
<linearGradient id="rubber" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2a3338"/><stop offset=".5" stop-color="#12181c"/><stop offset="1" stop-color="#2c241c"/></linearGradient>
<linearGradient id="plastic" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2c3a40"/><stop offset="1" stop-color="#121a1e"/></linearGradient>
<linearGradient id="coolant" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3a6a58"/><stop offset="1" stop-color="#1a3028"/></linearGradient>
<linearGradient id="hv" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffb067"/><stop offset=".5" stop-color="#e07030"/><stop offset="1" stop-color="#8a3a16"/></linearGradient>
<radialGradient id="tire" cx=".35" cy=".35"><stop stop-color="#3a464c"/><stop offset=".72" stop-color="#101618"/><stop offset="1" stop-color="#2a3338"/></radialGradient>
<radialGradient id="boltHead" cx=".35" cy=".3"><stop stop-color="#e7ecec"/><stop offset=".55" stop-color="#8b9898"/><stop offset="1" stop-color="#2c3838"/></radialGradient>
<radialGradient id="glass" cx=".4" cy=".35"><stop stop-color="#d7eef2" stop-opacity=".55"/><stop offset="1" stop-color="#123038" stop-opacity=".2"/></radialGradient>
<radialGradient id="lcd" cx=".5" cy="0"><stop stop-color="#1d5a48"/><stop offset=".45" stop-color="#0c241c"/><stop offset="1" stop-color="#06110e"/></radialGradient>
<pattern id="floor" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="56" fill="#1a2428"/><path d="M0 56H56M56 0V56" fill="none" stroke="#2c3c44" stroke-width="1"/><path d="M0 0H56V56" fill="none" stroke="#12181c" stroke-width="8"/></pattern>
<pattern id="mesh" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6V0H6" fill="none" stroke="#6a7c78" stroke-opacity=".45"/></pattern>
<pattern id="fins" width="5" height="8" patternUnits="userSpaceOnUse"><path d="M0 0H5" stroke="#243038" stroke-width="2"/></pattern>
<filter id="shadow" x="-20%" y="-20%" width="150%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="8" flood-color="#000" flood-opacity=".45"/></filter>
<filter id="soft" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="3" stdDeviation="2" flood-opacity=".35"/></filter>
</defs>`;

export const bolt = (x, y, r = 5) => `<g class="decor"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#boltHead)" stroke="#1c2424" stroke-width=".7"/><path d="M${x - r * .55} ${y} H${x + r * .55}" stroke="#2a3030" stroke-width="1.1"/></g>`;

export const hose = (d, color = '#141c18', width = 10) => `<g class="decor"><path d="${d}" fill="none" stroke="#070b0c" stroke-width="${width + 4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="${Math.max(1.5, width * .22)}" stroke-linecap="round"/></g>`;

export const loom = d => hose(d, '#1a140c', 7);

export function radiator(x, y, w, h) {
  const bars = Array.from({length: Math.floor(h / 7)}, (_, i) => `<path d="M${x + 6} ${y + 8 + i * 7} H${x + w - 6}" stroke="#1a3038" stroke-width="3"/>`).join('');
  return `<g class="decor"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#243038" stroke="#8aa0a4" stroke-width="3"/>${bars}<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="6" fill="#4a6870" opacity=".7"/></g>`;
}

export function batteryCase(x, y, w, h) {
  return `<g class="decor">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="url(#black)" stroke="#6a7c78"/>
    <rect x="${x + 8}" y="${y + 16}" width="${w - 16}" height="${h - 28}" rx="3" fill="#243028" stroke="#3a5248"/>
    <rect x="${x + w * .28}" y="${y - 8}" width="10" height="12" rx="2" fill="#c5ccd0"/>
    <rect x="${x + w * .62}" y="${y - 8}" width="10" height="12" rx="2" fill="#c46a32"/>
    <path d="M${x + 6} ${y + h * .35} H${x + w - 6}" stroke="#3a4a44" stroke-width="2"/>
    <path d="M${x + 6} ${y + h * .62} H${x + w - 6}" stroke="#3a4a44" stroke-width="2"/>
  </g>`;
}

export function cop(x, y, lifted) {
  const dy = lifted ? -26 : 0;
  return `<g class="decor" transform="translate(0 ${dy})">
    <rect x="${x}" y="${y + 16}" width="36" height="22" rx="4" fill="#1a120e"/>
    <rect x="${x + 6}" y="${y}" width="24" height="22" rx="3" fill="#2a241c" stroke="#6a5848"/>
    <rect x="${x + 10}" y="${y + 4}" width="16" height="8" rx="2" fill="#14100c" stroke="#c46a32"/>
    <rect x="${x + 4}" y="${y - 8}" width="14" height="10" rx="2" fill="#1c2428" stroke="#8aa"/>
  </g>`;
}
