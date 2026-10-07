// Guards against code accidentally swallowed by a trailing // comment (bay2 bugs: `, by = y + 0.06;` and `eng.add(fb);`
// both ended up inside comments, so the 300 scene crashed / the IPM fuse box silently vanished).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src = readFileSync(new URL('../public/stage3d.js', import.meta.url), 'utf8');
// Strip comments (line + block) but keep strings intact enough for these checks.
const code = src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => { const i = l.search(/(^|[^:'"`\\])\/\//); return i < 0 ? l : l.slice(0, i + 1); }).join('\n');
test('no trailing comment swallows code', () => {
  const bad = [];
  src.split('\n').forEach((l, n) => {
    const i = l.search(/[;,)]\s+\/\/ /); if (i < 0) return;
    const c = l.slice(l.indexOf('//', i));
    if (/[;=]\s*\w|\b\w+\.\w+\(.*\);|\b(else|if|return)\b[^.]*\w\(.*\);|\b(const|let|var)\s+\w/.test(c) && /;\s*$|\)\s*;|=\s*[\w(]/.test(c)) bad.push(`${n + 1}: ${c.slice(0, 90)}`);
  });
  assert.deepEqual(bad, [], 'comments that look like they contain code');
});
test('engine bay adds battery, IPM and declares battery coords in live code', () => {
  assert.match(code, /const bx = [^;]*, bz = [^;]*, by = y \+ [\d.]+;/);
  assert.match(code, /const fb = buildIpm\(\);[\s\S]{0,400}?\n\s*eng\.add\(fb\);/);
  assert.match(code, /eng\.add\(register\(bat, 'part', 'battery'/);
  assert.match(code, /probePoint\(eng, 'bat\+'/);
  assert.match(code, /if \(penta\) \{? ?at\(fb, [^;]*\);[^\n]*else at\(fb, /);  // non-300 IPM placement (was swallowed by a comment)
  assert.match(code, /if \(penta\) applyC300Bay\(eng\)/);
});
test('stageConfig has no trailing comment that swallows a closing brace/comma', () => {
  const cfg = readFileSync(new URL('../public/stageConfig.js', import.meta.url), 'utf8');
  const bad = cfg.split('\n').map((l, n) => [n + 1, l]).filter(([, l]) => /\/\/ .*[}\]],?\s*$|^\s*\{id:.*\/\/(?!.*\},?\s*$)/.test(l) && !/^\s*\/\//.test(l));
  assert.deepEqual(bad, []);
});
