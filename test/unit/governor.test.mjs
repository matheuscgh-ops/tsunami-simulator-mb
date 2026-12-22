import test from 'node:test'; import assert from 'node:assert/strict'; import { load } from '../load.mjs';
const { FrameGovernor } = load(['gfx/frame-governor.js'], 'FrameGovernor');
// a pretend graphics card: ms per million pixels, shown on a screen with a fixed rhythm
const play = (g, cost, frames = 900, screen = 1000 / 60) => { for (let i = 0; i < frames; i++) g.sample(Math.max(screen, Math.ceil(g.budget / 1e6 * cost / screen) * screen)); return g; };
test('starts small and grows to the maximum on a fast card', () => { const g = new FrameGovernor({ start: 4e5, max: 2e6 }); assert.equal(g.budget, 4e5); assert.equal(play(g, 3).budget, 2e6); });
test('on a slow card it shrinks until the frame fits', () => { const g = play(new FrameGovernor({ start: 5e5, min: 1e5 }), 80); assert.ok(g.budget * 80 / 1e6 <= 17.5 * 1.6, 'budget ' + g.budget); });
test('never leaves its limits', () => { for (const c of [.1, 5, 50, 900]) { const g = play(new FrameGovernor({ min: 1e5, max: 1e6 }), c); assert.ok(g.budget >= 1e5 && g.budget <= 1e6); } });
test('a screen locked to 30 frames does not lower the quality', () => { const g = play(new FrameGovernor({ start: 5e5, min: 1e5, max: 1e6 }), 4, 1200, 1000 / 30); assert.ok(g.budget >= 4.5e5, 'budget ' + g.budget); });
test('ignores the return of a sleeping tab', () => { const g = new FrameGovernor(); g.sample(9e5); assert.equal(g.mean, null); });
test('a very slow frame is split into strips', () => { const g = new FrameGovernor(); assert.equal(g.strips, 1); g.mean = 100; assert.equal(g.strips, 4); g.mean = 400; assert.equal(g.strips, 8); });
test('the size respects the sharpness cap and the budget', () => { const g = new FrameGovernor({ start: 1e6 }), a = g.size(1920, 1080, 1.5), b = g.size(300, 200, 1.5); assert.ok(a.w * a.h < 1.01e6); assert.equal(b.scale, 1.5); });
