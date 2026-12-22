import test from 'node:test'; import assert from 'node:assert/strict'; import { solver } from '../load.mjs';
const { makeSolver, makeGrid, quakeFault } = solver();
const flat = (n, dx, z) => ({ n, x: Float64Array.from({ length: n }, (_, i) => (i + .5) * dx - n * dx / 2), dx: new Float64Array(n).fill(dx), z: Float64Array.from({ length: n }, (_, i) => z(i)) });
test('a sea at rest stays at rest, even over an uneven floor', () => { const g = flat(300, 100, i => -50 + 30 * Math.sin(i / 9)), s = makeSolver(g, { H: 0, T: 1 }); s.step(600); let m = 0; for (let i = 0; i < g.n; i++) m = Math.max(m, Math.abs(s.h[i] + g.z[i]), Math.abs(s.q[i])); assert.ok(m < 1e-6, 'drift ' + m); });
test('the dam break matches the exact solution', () => {
  const g = flat(800, 10, () => -10), s = makeSolver(g, { H: 0, T: 1 }); for (let i = 0; i < 800; i++) s.h[i] = g.x[i] < 0 ? 10 : 5; s.step(20);
  // Stoker: middle depth for 10 m over 5 m is 7.27 m; checked early, before friction matters
  const mid = g.x.findIndex(v => v > 40); assert.ok(Math.abs(s.h[mid] - 7.27) < .06, 'depth ' + s.h[mid]);
});
test('water depth is never negative and never NaN', () => { const g = makeGrid([[-20, 60], [-1, 3], [0, .04], [.1, -.5], [40, -900]]), s = makeSolver(g, { H: 80, T: 600 }); s.step(3000); for (const v of s.h) assert.ok(v >= 0 && Number.isFinite(v)); });
test('a larger earthquake breaks a larger fault and slips more', () => { const a = quakeFault({ dist: 50, depth: 25, M: 8 }), b = quakeFault({ dist: 50, depth: 25, M: 9 }); assert.ok(b.L > a.L && b.slip > a.slip); });
