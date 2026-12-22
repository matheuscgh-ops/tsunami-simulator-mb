import test, { after } from 'node:test'; import assert from 'node:assert/strict'; import { open, ready, close } from './browser.mjs';
after(close);
test('all 40 first-person programs compile, full and light', async () => {
  const p = await open(); await ready(p);
  const bad = await p.evaluate(async () => { const R = T.R3, out = []; for (let m = 0; m < 4; m++) for (let v = 0; v < 5; v++) for (const l of [0, 1]) { const k = `view:${m}:${v}:${l}`; R.request(k); const e = R.store.map.get(k); while (R.store.poll(e) === 'compiling') await new Promise(f => setTimeout(f, 5)); if (e.state !== 'ready') out.push(k + ' ' + e.error.slice(0, 200)); R.guard.disarm(k); } return out; });
  assert.deepEqual(bad, []); await p.context().close();
});
