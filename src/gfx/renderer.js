/**
 * Owns the WebGL canvas: programs, the off-screen picture, the finishing pass, and recovery when the card is reset.
 * Each kind of picture (cut, view, tunnel) has its own budget of pixels, because they cost very different amounts.
 */
class Renderer {
  constructor(canvas, sources, { guard, governor = () => new FrameGovernor(), onChange = () => {} }) {
    Object.assign(this, { canvas, sources, guard, onChange }); this.gl = null; this.lost = 0; this.lastLost = 0; this.cap = 1;
    this.gov = { cut: governor('cut'), view: governor('view'), tunnel: governor('tunnel') };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.onLost(); });
    canvas.addEventListener('webglcontextrestored', () => { this.start(); this.onChange('start'); });
    this.start();
  }
  get alive() { return !!this.gl && !this.gl.isContextLost(); }
  start() {
    if (this.guard.level >= 3) return; let g = null;
    try { g = this.canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch { /* refused */ }
    if (!g || g.isContextLost()) return;
    this.gl = g; this.store = new ShaderStore(g); this.fb = null; this.fences = []; this.textures = new Map(); this.texSize = {}; this.noise(); // everything on the card is gone after a reset
    for (const k of ['cut', 'post']) this.request(k);
  }
  /** Table of random corners for the noise every shader uses: cheaper than working each one out in every pixel, and much less code to compile. */
  static noiseTable(n = 289) {
    const fr = v => v - Math.floor(v), hash = (x, y) => { let a = fr(x * .1234 + .13), b = fr(y * .4562 + .71); const d = a * (b + 45.32) + b * (a + 45.32); a += d; b += d; return fr(a * b * 43.7); }, h = new Uint8Array(n * n), t = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = Math.min(255, hash(x, y) * 256);
    for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++) { const x1 = (x + 1) % n, y1 = (y + 1) % n; t[o++] = h[y * n + x]; t[o++] = h[y * n + x1]; t[o++] = h[y1 * n + x]; t[o++] = h[y1 * n + x1]; }
    return t;
  }
  noise() { const g = this.gl; g.activeTexture(g.TEXTURE1); this.texture('noise'); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 289, 289, 0, g.RGBA, g.UNSIGNED_BYTE, Renderer.noiseTable()); g.activeTexture(g.TEXTURE0); }
  onLost() {
    this.gl = null; this.lost++; const now = performance.now(), again = now - this.lastLost < 6e4; this.lastLost = now; for (const k in this.gov) this.gov[k].reset(this.gov[k].budget * .4);
    if (again && this.guard.level < 2) this.guard.setLevel(this.guard.level + 1); this.guard.release(); this.onChange('lost');
  }
  /** The player asked for the full picture again after the safe mode turned it off. */
  retry() { this.guard.setLevel(1); if (!this.gl) this.start(); }
  /** key: "cut", "post", "tunnel" or "view:map:vehicle:light" */
  request(key) { if (!this.alive || this.store.has(key)) return; this.guard.arm(key); this.store.request(key, () => this.sources(key)); }
  ready(key) { return this.alive && !!this.store.get(key) && !!this.store.get('post') && !!this.store.get('cut'); }
  failed(key) { return this.alive && this.store.map.get(key)?.state === 'failed'; }
  /** The first of these programs that is ready; if none is, the one worth waiting for. A program that fails or takes over 20 s gives way to the next. */
  choose(keys) { if (!this.alive) return keys[0]; let best = null; for (const k of keys) { if (this.ready(k)) return k; const e = this.store.map.get(k); if (!best && !(e?.state === 'failed')) best = k; if (!e || e.state === 'compiling' && performance.now() - e.t0 < 2e4) break; } return best ?? keys.at(-1); }
  /** Asks for the programs of the list, one after the other as the earlier ones let it down. */
  ask(keys) { for (const k of keys) { this.request(k); const e = this.store?.map.get(k); if (!e || e.state === 'ready' || e.state === 'compiling' && performance.now() - e.t0 < 2e4) return; } }
  /** Once per frame: follow the compilation and learn which programs have drawn safely. */
  update() {
    if (!this.alive) return; const g = this.gl; this.store.pollAll();
    for (const e of this.store.map.values()) if (e.state === 'ready' && !e.safe) { e.safe = true; this.guard.disarm(e.key); } // compiled without harm; its first drawing is watched on its own
    else if (e.state === 'failed' && !e.told) { e.told = true; this.guard.disarm(e.key); console.warn('shader', e.key, e.error); this.onChange('failed'); }
    this.fences = this.fences.filter(f => { const s = g.clientWaitSync(f.sync, 0, 0); if (s !== g.ALREADY_SIGNALED && s !== g.CONDITION_SATISFIED) return true; g.deleteSync(f.sync); this.guard.disarm(f.key); return false; });
  }
  texture(kind) {
    if (this.textures.has(kind)) return this.textures.get(kind); const g = this.gl, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    this.textures.set(kind, t); return t;
  }
  /** Gets a program ready to draw a w x h area. Upload uniforms with the returned locations, then call finish. */
  begin(kind, key, w, h, data) {
    const g = this.gl, e = this.store.get(key), gov = this.gov[kind], s = gov.size(w, h, this.cap); if (!e.drawn) { e.drawn = true; this.guard.arm(key); } this.now = { kind, key, e, gov, s };
    this.fit(s.w, s.h, w, h); g.useProgram(e.program); g.viewport(0, 0, s.w, s.h); if (e.u.NZ) g.uniform1i(e.u.NZ, 1);
    if (data) { g.bindTexture(g.TEXTURE_2D, this.texture(kind)); const size = data.w + 'x' + data.h, was = this.texSize[kind]; if (was === size) g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, data.w, data.h, g.RGBA, g.FLOAT, data.array); else { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, data.w, data.h, 0, g.RGBA, g.FLOAT, data.array); this.texSize[kind] = size; } }
    return { g, u: e.u, dpr: s.scale };
  }
  fit(cw, ch, w, h) {
    const g = this.gl, k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.7e6 / Math.max(1, w * h))), W2 = Math.round(w * k), H2 = Math.round(h * k), el = this.canvas;
    if (el.width !== W2 || el.height !== H2) { el.width = W2; el.height = H2; }
    if (!this.fb) this.fb = { f: g.createFramebuffer(), x: g.createTexture(), w: 0, h: 0 };
    const fb = this.fb;
    if (fb.w !== cw || fb.h !== ch) { fb.w = cw; fb.h = ch; g.bindTexture(g.TEXTURE_2D, fb.x); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, cw, ch, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
      g.bindFramebuffer(g.FRAMEBUFFER, fb.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, fb.x, 0); }
    g.bindFramebuffer(g.FRAMEBUFFER, fb.f);
  }
  /** Draws the prepared picture, in pieces when it is slow, and finishes it on the visible canvas. */
  finish(uniforms) {
    const g = this.gl, { s, gov, key } = this.now, n = gov.strips;
    if (n > 1) { g.enable(g.SCISSOR_TEST); for (let i = 0; i < n; i++) { const a = Math.floor(s.h * i / n), b = Math.floor(s.h * (i + 1) / n); g.scissor(0, a, s.w, b - a); g.drawArrays(g.TRIANGLES, 0, 3); g.flush(); } g.disable(g.SCISSOR_TEST); } else g.drawArrays(g.TRIANGLES, 0, 3);
    const p = this.store.get('post'), el = this.canvas; g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(p.program); g.bindTexture(g.TEXTURE_2D, this.fb.x); g.generateMipmap(g.TEXTURE_2D); g.viewport(0, 0, el.width, el.height);
    g.uniform2f(p.u.Rs, el.width, el.height); g.uniform2f(p.u.Ri, this.fb.w, this.fb.h); uniforms(g, p.u); g.drawArrays(g.TRIANGLES, 0, 3);
    for (const k of [key, 'post']) if (this.guard.pending.has(k) && !this.fences.some(f => f.key === k)) this.fences.push({ key: k, sync: g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0) });
  }
  /** Tell the governor how long this kind of picture is taking. */
  pace(kind, ms) { return this.gov[kind].sample(ms); }
}
