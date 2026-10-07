import test from 'node:test';import assert from 'node:assert';import {readFileSync} from 'node:fs';
// Per-vehicle 2D path maps must fall back, or a new car (the 300) renders <path d="undefined">.
test('scene.js per-vehicle path/title maps have a fallback',()=>{const s=readFileSync(new URL('../public/scene.js',import.meta.url),'utf8');for(const m of s.matchAll(/const (\w+)=\{f150:[^}]*\}\[id\](\|\|)?/g))assert.ok(m[2],`${m[1]} map has no fallback`);});
