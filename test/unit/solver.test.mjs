import test from 'node:test'; import assert from 'node:assert/strict'; import { solver } from '../load.mjs';
const { makeSolver, makeGrid, quakeFault, landCover, dragOf, runScenario } = solver();
const flat = (n, dx, z) => ({ n, x: Float64Array.from({ length: n }, (_, i) => (i + .5) * dx - n * dx / 2), dx: new Float64Array(n).fill(dx), z: Float64Array.from({ length: n }, (_, i) => z(i)) });
test('a sea at rest stays at rest, even over an uneven floor', () => { const g = flat(300, 100, i => -50 + 30 * Math.sin(i / 9)), s = makeSolver(g, { H: 0, T: 1 }); s.step(600); let m = 0; for (let i = 0; i < g.n; i++) m = Math.max(m, Math.abs(s.h[i] + g.z[i]), Math.abs(s.q[i])); assert.ok(m < 1e-6, 'drift ' + m); });
test('the dam break matches the exact solution', () => {
  const g = flat(800, 10, () => -10), s = makeSolver(g, { H: 0, T: 1 }); for (let i = 0; i < 800; i++) s.h[i] = g.x[i] < 0 ? 10 : 5; s.step(20);
  // Stoker: middle depth for 10 m over 5 m is 7.27 m; checked early, before friction matters
  const mid = g.x.findIndex(v => v > 40); assert.ok(Math.abs(s.h[mid] - 7.27) < .06, 'depth ' + s.h[mid]);
});
test('water depth is never negative and never NaN', () => { const g = makeGrid([[-20, 60], [-1, 3], [0, .04], [.1, -.5], [40, -900]]), s = makeSolver(g, { H: 80, T: 600 }); s.step(3000); for (const v of s.h) assert.ok(v >= 0 && Number.isFinite(v)); });
test('a larger earthquake breaks a larger fault and slips more', () => { const a = quakeFault({ dist: 50, depth: 25, M: 8 }), b = quakeFault({ dist: 50, depth: 25, M: 9 }); assert.ok(b.L > a.L && b.slip > a.slip); });

test('drag: a city holds the water more than a field, and deep water feels it less', () => { const field = dragOf(3, .045, 0, 0), city = dragOf(3, .045, .06, 9); assert.ok(city > field * 5); for (let h = 1, last = 9; h < 1000; h *= 1.3) { const c = dragOf(h, .045, .06, 9); assert.ok(c > 0 && Number.isFinite(c)); if (h > 30) assert.ok(c <= last + 1e-9, 'at ' + h); last = c; } });
// Sendai plain, 2011: about 10 m of water at the coast, up to 5 km inland, 8 m/s at most in the first kilometre and about 3 m/s near 4 km
test('the Sendai plain in 2011 comes out as it was measured', () => {
  const plain = { profile: [[-12, 25], [-8, 11], [-6, 5], [-5, 3.6], [-4, 2.6], [-3, 2], [-2, 1.6], [-1, 1.4], [-.5, 2.2], [-.25, 2.6], [-.12, 1.6], [0, .04], [.1, -.6], [1, -8], [5, -20], [15, -40], [40, -130], [80, -300], [120, -900], [180, -3500], [230, -6000]], towns: [[-1.4, -.5, -1, 9, 7, .35, 1]], veg: [[-.5, -.1, 12]] };
  const g = makeGrid(plain.profile); g.cover = landCover(g, plain); const front = [], { r, go } = runScenario(g, { H: 2, T: 1200 }, 3, (k, h) => { let i = 0; while (i < g.n && h[i] < .3) i++; front.push(g.x[i] / 1000); }, { gate: null, stops: [-1] }); for (const _ of go());
  const at = q => front.findIndex(f => f <= q), v = (a, b) => (a - b) * 1000 / ((at(b) - at(a)) * 5); assert.ok(r.beach > 9 && r.beach < 12, 'coast ' + r.beach); assert.ok(r.reach > 4 && r.reach < 6, 'reach ' + r.reach); const near = v(-.1, -1), far = v(-2, -4); assert.ok(near > 4 && near < 8.5, 'near ' + near); assert.ok(far > 1.5 && far < 3.6 && far < near, 'far ' + far); });
