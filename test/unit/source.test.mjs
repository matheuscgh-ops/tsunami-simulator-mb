import test from 'node:test'; import assert from 'node:assert/strict'; import { load, sites, src, solver } from '../load.mjs'; import { build, appFiles } from '../../build.mjs';
const { shaderSource, viewKey } = load(['gfx/sources.js'], 'shaderSource,viewKey'), S = sites(), { makeGrid } = solver();
const html = build();
test('the page is a single file with nothing left to fill in', () => { assert.ok(!/\{\{|\/\/#include/.test(html)); assert.ok(html.length < 9e5, 'size ' + html.length); });
test('no repeated id in the page', () => { const ids = [...html.split('<script>')[0].matchAll(/ id="([^"]+)"/g)].map(m => m[1]); assert.deepEqual(ids.filter((v, i) => ids.indexOf(v) !== i), []); });
test('every element the code looks up exists', () => { const ids = new Set([...html.matchAll(/id="([\w-]+)"/g)].map(m => m[1])), used = new Set(appFiles().flatMap(f => [...src('app/' + f).matchAll(/\$\('([\w-]+)'\)/g)].map(m => m[1]))); assert.deepEqual([...used].filter(i => !ids.has(i)), []); });
test('every button has a name for screen readers', () => { for (const m of src('page.html').matchAll(/<button([^>]*)>(.*?)<\/button>/g)) assert.ok(/aria-label/.test(m[1]) || m[2].replace(/<[^>]+>/g, '').trim() || /id="(pp|gStop)"/.test(m[1]), m[0].slice(0, 90)); });
for (let map = 0; map < 5; map++) for (const v of ['foot', 'rail', 'road', 'maglev', 'plane']) test(`program ${map}/${v}: balanced braces and complete #if blocks`, () => { const t = shaderSource(viewKey(map, v, false)).replace(/\/\/.*/g, ''), c = k => t.split(k).length; assert.equal(c('{'), c('}')); assert.equal(c('('), c(')')); assert.equal((t.match(/^\s*#if/gm) || []).length, (t.match(/^\s*#endif/gm) || []).length); });
for (const s of S) test(`map ${s.name}: complete and consistent data`, () => {
  const p = s.profile; for (let i = 1; i < p.length; i++) assert.ok(p[i][0] > p[i - 1][0], 'order at ' + p[i]); const [a, b] = [p[0][0], p.at(-1)[0]];
  for (const [k] of s.stops) assert.ok(k > a && k < 0); for (const m of s.marks) assert.ok(m[0] >= a && m[0] <= b, m[1]); for (const [i, v] of s.views.entries()) { assert.ok(v.a >= a - 6 && v.b <= b + 3, v.name); if (i !== 4) assert.ok(v.hi > v.lo); }
  assert.ok(s.presets[s.def]); assert.ok(s.stops[s.cityStop]); assert.ok(s.to > a && s.to < 0); assert.ok(s.dest); assert.equal(typeof s.verdict, 'function'); assert.equal(s.cmp.rows.length, 5);
  const g = makeGrid(p), i = g.x.findIndex(v => v > 0); assert.ok(g.z[i - 1] > 0 && g.z[i - 1] < 1.2, 'the sand starts dry: ' + g.z[i - 1]); assert.ok(g.z[i] < 0 && g.z[i] > -.6);
  if (s.bore) assert.ok(s.bore[0] > s.bore[1] && s.bore[1] > s.to);
});
test('bends are made by the rays, never by sliding the finished picture (that left ghosts of trees in the sky)', () => { const g = n => src(`shaders/${n}.glsl`); assert.ok(!/\bbg\[|\bbn\b/.test(g('post')), 'post.glsl'); assert.match(g('view'), /void aim\(float D\)/); for (const n of ['landscape', 'real', 'japan', 'marks']) assert.ok(!/(field|jcity|jmarks)\([^)]*float u,/.test(g(n)), n + ' takes the ray from aim()'); });
