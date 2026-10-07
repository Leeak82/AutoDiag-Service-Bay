import test from 'node:test';import assert from 'node:assert';import {readFileSync} from 'node:fs';
test('scene-controls cluster passes taps through its gaps (phone pcm pin regression)',()=>{const c=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');assert.match(c,/\.scene-controls\{pointer-events:none\}/);assert.match(c,/\.scene-controls > \*\{pointer-events:auto\}/);});
