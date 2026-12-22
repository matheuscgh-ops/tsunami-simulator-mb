import { chromium } from 'playwright';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { build } from '../../build.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const exe = process.env.CHROME || ['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'].find(existsSync); // undefined: the one Playwright installed
export const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, DESK = { viewport: { width: 1280, height: 720 } };
let server, browser, url;
export async function open(opt = PHONE, { html, storage, first = false } = {}) {
  if (!browser) browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  if (!server) { server = createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(pages[q.url] ?? pages['/']); }); await new Promise(f => server.listen(0, '127.0.0.1', f)); url = `http://127.0.0.1:${server.address().port}`; }
  pages['/'] ??= build({ test: true }); if (html) pages['/x'] = html;
  const ctx = await browser.newContext(opt), p = await ctx.newPage(); p.errors = [];
  p.on('pageerror', e => p.errors.push(process.env.STACK ? e.stack : e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|Failed to load resource|GL_CLOSE_PATH|software WebGL/i.test(m.text())) p.errors.push(m.text().slice(0, 600)); });
  await p.route(/fonts\.g/, r => r.abort()); if (!first) await p.addInitScript(() => { localStorage.setItem('tsunami.tutorial', '1'); localStorage.setItem('tsunami.tips', '1'); }); if (storage) await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); }, storage);
  await p.goto(url + (html ? '/x' : '/')); return p;
}
const pages = {};
export const ready = p => p.waitForFunction(() => T.res && T.GL, null, { timeout: 12e4 });
export async function go(p, site, vehicle, kind) {
  await p.evaluate(() => { if (T.HUM.phase !== 'menu') T.$(T.HUM.phase === 'end' ? 'gChange' : 'gQuit').click(); });
  if (await p.evaluate(i => T.S.site !== i, site)) { await p.evaluate(i => document.querySelector(`#sites [data-i="${i}"]`).click(), site); await ready(p); }
  await p.evaluate(([v, k]) => { document.querySelector('#modes [data-g="1"]').click(); document.querySelector(`#gVeh [data-w=${v}]`).click(); if (k) document.querySelector(`#gTrain [data-k=${k}]`).click(); }, [vehicle, kind]);
}
export const start = p => p.evaluate(() => { T.$('gStart').click(); T.$('hRun').click(); });
export const at = (p, km) => p.evaluate(q => { const k = [...T.HUM.pos].findIndex(v => v <= q); T.S.k = k; T.S.playing = false; T.dirty = true; return k; }, km);
export async function shot(p, name) { mkdirSync(join(root, 'dist/shots'), { recursive: true }); const f = join(root, 'dist/shots', name + '.png'); writeFileSync(f, await p.screenshot()); return f; }
export async function close() { await browser?.close(); server?.close(); browser = server = null; }
