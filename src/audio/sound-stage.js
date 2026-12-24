/**
 * All the sound of the game, made in the browser: no recordings. One object per page.
 * update(state) is called on every picture; each voice eases toward the state, so everything grows and fades with the speed.
 * state: { veh: 'foot' | 'car' | 'train' | 'plane', kind, v (km/h), a (km/h per s), max, pace, moving, tunnel, water 0-1, surf 0-1, rain, thr 0-1, air, stall, under }
 */
const CAR_SOUND = { // cylinders, idle and top rpm, top speed of each gear, how open the exhaust is, turbo whistle
  hb20: { cyl: 3, idle: 850, red: 6300, g: [44, 80, 118, 150, 188], raw: .25, vol: .50 }, corolla: { cyl: 4, idle: 750, red: 6400, g: [50, 84, 120, 156, 190, 226], raw: .12, vol: .42 },
  corvette: { cyl: 8, idle: 650, red: 6500, g: [66, 108, 150, 196, 246, 300, 350], raw: .75, vol: .62 }, gallardo: { cyl: 10, idle: 950, red: 8400, g: [98, 146, 192, 238, 284, 334], raw: .62, vol: .62 },
  veyron: { cyl: 16, idle: 800, red: 6500, g: [104, 156, 208, 262, 318, 372, 425], raw: .45, vol: .60, turbo: 1 } };
// motor whine: note at full speed (Hz) and loudness; inv: the stepped notes of the power electronics when pulling away; joint: metres between rail joints (0 = welded); wind, roll: loudness at full speed
const TRAIN_SOUND = {
  maglev: { mag: 1, wind: .95, roll: .5 }, n700: { whine: 1250, wv: .07, inv: .10, wind: .75, roll: .42 }, acela: { whine: 820, wv: .10, blower: .13, wind: .60, roll: .55, joint: 60, jv: .18 }, javelin: { whine: 1500, wv: .11, inv: .16, wind: .50, roll: .50 },
  tic: { whine: 980, wv: .12, inv: .20, wind: .30, roll: .52, joint: 40, jv: .25 }, cptm: { whine: 640, wv: .16, inv: .26, wind: .16, roll: .80, joint: 22, jv: .60 }, metro: { whine: 760, wv: .17, inv: .32, wind: .12, roll: .80, joint: 36, jv: .35 } };
class SoundStage {
  constructor(ctx, out = ctx.destination) {
    this.A = ctx; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .006; comp.release.value = .25;
    this.master = ctx.createGain(); this.master.gain.value = .74; this.under = this.filter('lowpass', 11500); this.bus = ctx.createGain(); this.dry = ctx.createGain(); this.dry.connect(this.bus); this.bus.connect(this.under).connect(comp).connect(this.master).connect(out);
    // the tunnel: short echoes that feed back, switched in only inside it
    this.echo = ctx.createGain(); this.echo.gain.value = 0; for (const [t, k] of [[.043, .50], [.071, .46], [.113, .40]]) { const d = ctx.createDelay(.3), f = ctx.createGain(), q = this.filter('lowpass', 2400); d.delayTime.value = t; f.gain.value = k; this.echo.connect(d); d.connect(q).connect(f).connect(d); q.connect(this.bus); } this.dry.connect(this.echo);
    this.white = this.noise(3, 0); this.brown = this.noise(5, .97); this.nextStep = this.nextJoint = this.nextBreath = 0; this.side = 1; this.gear = 0; this.voices = {}; this.seen = null;
  }
  filter(type, f, q = .7) { const b = this.A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  noise(sec, k) { const A = this.A, len = Math.round(A.sampleRate * sec), b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0); let l = 0, m = 0; for (let i = 0; i < len; i++) { l = l * k + (Math.random() * 2 - 1) * (1 - k); d[i] = l; m = Math.max(m, Math.abs(l)); } const f = Math.min(4000, len >> 2); for (let i = 0; i < f; i++) { const u = i / f; d[i] = d[i] * Math.sqrt(u) + d[len - f + i] * Math.sqrt(1 - u); } for (let i = 0; i < len; i++) d[i] /= m; return this.trim(b, len - f); }
  trim(b, len) { const o = this.A.createBuffer(1, len, this.A.sampleRate); o.getChannelData(0).set(b.getChannelData(0).subarray(0, len)); return o; } // the end was blended into the start: no click when it repeats
  // a looping noise through a chain of filters, silent until asked
  hiss(name, buf, ...chain) { return this.voices[name] ??= this.voice(() => { const s = this.A.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * buf.duration); return s; }, chain); }
  tone(name, wave, f, ...chain) { return this.voices[name] ??= this.voice(() => { const o = this.A.createOscillator(); if (typeof wave === 'string') o.type = wave; else o.setPeriodicWave(this.cycle(...wave)); o.frequency.value = f; o.start(); return o; }, chain); }
  // a source, its filters ([type, Hz, Q], or a number for distortion) and its volume. Built the first time it is asked for
  voice(make, chain) { const s = make(), g = this.A.createGain(), f = chain.map(c => typeof c === 'number' ? this.drive(c) : this.filter(...c)); g.gain.value = 0; f.reduce((n, c) => n.connect(c), s).connect(g).connect(this.dry); return { s, f, g: g.gain, o: s.frequency, out: g }; }
  to(p, v, k = .08) { p.setTargetAtTime(v, this.A.currentTime, k); }
  // one engine cycle as harmonics. Even firing leaves only multiples of the cylinder count; raw engines leak the ones between
  cycle(cyl, raw) { const H = 96, re = new Float32Array(H), im = new Float32Array(H); for (let k = 1; k < H; k++) { const main = k % cyl === 0, half = k % (cyl / 2) === 0, a = (main ? 1 : half ? .28 + raw * .5 : .05 + raw * .22) / (1 + (k / (cyl * 2.2)) ** 1.25), ph = k * k * 2.399; re[k] = a * Math.cos(ph); im[k] = a * Math.sin(ph); } return this.A.createPeriodicWave(re, im); }
  drive(k) { const s = this.A.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * k) / Math.tanh(k); s.curve = c; return s; }
  hit(t, f, q, vol, len, type = 'bandpass') { const A = this.A, s = A.createBufferSource(), b = this.filter(type, f, q), g = A.createGain(); s.buffer = this.white; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b).connect(g).connect(this.dry); s.start(t, Math.random() * 2, len + .05); }
  thump(t, f0, f1, vol, len) { const A = this.A, o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .7); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(this.dry); o.start(t); o.stop(t + len + .02); }
  update(s, ahead = .15) {
    const id = s.veh + ':' + (s.kind || ''); if (this.seen !== id) { this.hush(true); this.seen = id; }
    this.water(s); this.to(this.under.frequency, s.under ? 320 : 11500, .12); this.to(this.echo.gain, s.tunnel ? .75 : 0, .15);
    if (s.veh === 'foot') this.foot(s, ahead); else if (s.veh === 'bike') this.bike(s, ahead); else if (s.veh === 'car') this.car(s); else if (s.veh === 'train') this.train(s, ahead); else this.plane(s);
    this.last = s;
  }
  // running: two noises per step (heel and toe) and the weight of the body. Faster means more steps, harder steps and heavier breath
  foot({ pace, moving, under }, ahead) {
    const T = this.A.currentTime, r = Math.min(1, pace / 28), w = this.hiss('air', this.white, ['bandpass', 500, .5]); this.to(w.g, moving ? .10 * r * r : 0, .3); this.to(w.f[0].frequency, 350 + 700 * r, .3);
    if (!moving || pace < .5 || under) { this.nextStep = 0; return; }
    const gap = 1 / (1.55 + 1.75 * Math.min(1, pace / 18) + .5 * r), walk = pace < 7; if (this.nextStep < T - .2) this.nextStep = T + .03;
    while (this.nextStep < T + ahead) { const t = this.nextStep, v = (walk ? .48 : .70 + .40 * r) * (.85 + .3 * Math.random()), p = this.side = -this.side; this.hit(t, 1700 + 220 * p + 300 * Math.random(), .8, v * .75, walk ? .07 : .055); this.hit(t + (walk ? .10 : .038), 850 + 90 * p, .9, v * .8, .09); this.hit(t, 260, .8, v * 1.3, .10); this.thump(t, 165, 62, v * .75, .10); this.nextStep += gap * (.98 + .04 * Math.random()); }
    this.breath(walk, r, ahead);
  }
  breath(walk, r, ahead) {
    const T = this.A.currentTime; if (this.nextBreath < T - .5) this.nextBreath = T + 1.2; const every = walk ? 3.4 : 2.1 - 1.15 * r;
    while (this.nextBreath < T + ahead) { const t = this.nextBreath, A = this.A, k = walk ? .025 : .05 + .15 * r; for (const [dt, f, len, a] of [[0, 1900, every * .34, .6], [every * .46, 1050, every * .42, 1]]) { const n = A.createBufferSource(), q = this.filter('bandpass', f, 1.1), g = A.createGain(); n.buffer = this.white; g.gain.setValueAtTime(0.0001, t + dt); g.gain.linearRampToValueAtTime(k * a, t + dt + len * .35); g.gain.linearRampToValueAtTime(0.0001, t + dt + len); n.connect(q).connect(g).connect(this.dry); n.start(t + dt, Math.random(), len + .02); } this.nextBreath += every; }
  }
  // bicycle: tyres, wind in the ears, chain while pedalling, the ticking freewheel while coasting, and breath that gives away the effort
  bike(s, ahead) {
    const v = s.moving ? s.v : 0, go = v > 1 ? 1 : 0, on = s.watts > 30, u = Math.min(1.4, v / 50); this.road(go * (.05 + .16 * u), 700 + 500 * u, .34 * u ** 1.7, 450 + 700 * u);
    const h = this.tone('hub', 'sawtooth', 40, ['highpass', 2600], ['peaking', 4200, 2]); this.to(h.o, Math.max(4, v / 3.6 / 2.1 * 24), .04); this.to(h.g, go && !on ? .22 : 0, .03); const c = this.hiss('chain', this.white, ['bandpass', 3400, 3]), T = this.A.currentTime; this.to(c.g, go && on ? .05 + .07 * Math.min(1, s.watts / 500) * (1 + .5 * Math.sin(T * 2 * Math.PI * 3)) : 0, .05);
    if (go && !s.under) this.breath(false, Math.min(1, s.watts / 520 + .35 * (s.tired || 0)), ahead); else this.nextBreath = 0;
  }
  rpmOf(c, v, a) { let i = c.g.findIndex(g => v < g * .97); if (i < 0) i = c.g.length - 1; if (this.gear > i && v > c.g[i] * .90) i = Math.min(this.gear, c.g.length - 1); const shift = i !== this.gear; this.gear = i; const r = c.red * v / c.g[i], slip = i === 0 && a > .5 ? c.idle + (c.red * .42 - c.idle) * Math.min(1, a / 9) : c.idle; return { rpm: Math.min(c.red, Math.max(slip, r)), shift }; }
  car(s) {
    const c = CAR_SOUND[s.kind], T = this.A.currentTime, { rpm, shift } = this.rpmOf(c, s.v, s.a), u = rpm / c.red, load = s.a < -.8 ? .12 : Math.min(1, .38 + .62 * Math.max(0, s.a) / 7 + .30 * s.v / s.max), k = s.v / 100;
    const e = this.tone('eng', [c.cyl, c.raw], 10, 1.2 + c.raw * 2.6, ['peaking', 220, 1.1], ['peaking', 900, .9], ['lowpass', 900, .8]); e.f[1].gain.value = 7; e.f[2].gain.value = 6;
    if (shift && s.v > 8) this.cut = T + .13; const vol = c.vol * .34 * (.30 + .45 * u + .40 * load) * (T < (this.cut || 0) ? .35 : 1); this.to(e.o, rpm / 120, .06); this.to(e.g, vol, .05); this.to(e.f[3].frequency, 380 + 1500 * u + (1400 + 3200 * c.raw) * load * u, .06);
    const mech = this.hiss('mech', this.white, ['bandpass', 2600, .8]); this.to(mech.g, .02 + .05 * u * load, .1); this.to(mech.f[0].frequency, 1500 + 2600 * u, .1);
    if (c.turbo) { const w = this.tone('turbo', 'sine', 2000); this.to(w.o, 2200 + 6200 * u * Math.max(.3, load), .25); this.to(w.g, .035 * load * u, .2); }
    this.road(.10 * Math.min(1.6, k) + (s.moving && s.v > 1 ? .03 : 0), 420 + 260 * k, Math.min(.42, .12 * k ** 1.6), 700 + 420 * k);
    const brake = this.tone('tyre', 'sawtooth', 900, ['bandpass', 1150, 6]); this.to(brake.g, s.a < -14 && s.v > 12 ? .05 : 0, .05);
  }
  road(roll, f, wind, fw) { const r = this.hiss('roll', this.white, ['bandpass', 500, .6], ['lowpass', 2200]); this.to(r.g, Math.min(.8, roll), .15); this.to(r.f[0].frequency, f, .15); const w = this.hiss('wind', this.white, ['bandpass', 700, .45]); this.to(w.g, Math.min(.8, wind), .2); this.to(w.f[0].frequency, Math.min(2600, fw), .2); }
  train(s, ahead) {
    if (s.buzz && Math.random() < .10) { const t = this.A.currentTime + Math.random() * .1; this.hit(t, 3200, 2, .10, .03); this.hit(t + .02, 120, 4, .30, .16); if (Math.random() < .3) this.hit(t + .05, 5200, 1, .16, .05, 'highpass'); } // lamps failing
    const c = TRAIN_SOUND[s.kind], T = this.A.currentTime, u = Math.min(1, s.v / s.max), go = s.v > .3 ? 1 : 0, pull = Math.min(1, Math.max(0, s.a) / 2.4), brk = Math.min(1, Math.max(0, -s.a) / 2), work = Math.max(pull, brk * .8), tn = s.tunnel ? 1.5 : 1;
    if (c.mag) { // rubber wheels up to 150 km/h, then it lifts and only the field and the air are left
      const lift = Math.min(1, Math.max(0, (s.v - 135) / 30)), f = s.v / 3.6 / 2.7; const h = this.tone('field', [6, .5], 60, ['lowpass', 900]); this.to(h.o, 14 + f * .5, .1); this.to(h.g, .10 + .26 * u + .10 * work, .15); this.to(h.f[0].frequency, 500 + 1500 * u, .2);
      const w = this.tone('coil', 'triangle', 200); this.to(w.o, 180 + f * 9, .12); this.to(w.g, go * (.035 + .06 * work), .2); this.road(go * (1 - lift) * c.roll * (.25 + s.v / 200), 260 + 2.4 * s.v, (.04 + c.wind * u ** 1.6) * go * .62 * tn, 380 + 1500 * u); if (this.last && this.last.v < 150 && s.v >= 150) this.thump(T, 90, 38, .7, .5); return; }
    const m = this.tone('motor', 'triangle', 200), m2 = this.tone('motor2', 'sine', 300); this.to(m.o, 60 + c.whine * u, .08); this.to(m2.o, (60 + c.whine * u) * 1.51, .08); this.to(m.g, go * c.wv * (.35 + .65 * work) * (.4 + .6 * u), .12); this.to(m2.g, go * c.wv * .4 * work, .12);
    if (c.inv) { // the electronics sing in steps at low speed: fixed notes first, then notes tied to the wheels, each lower than the last
      const steps = [[5, 0, 392], [9, 0, 466], [14, 0, 523], [22, 0, 587], [34, 45, 0], [48, 27, 0], [66, 15, 0], [90, 9, 0]], z = steps.find(q => s.v < q[0]), f = z ? z[2] || Math.min(1500, s.v * .62 * z[1]) : s.v * 3.4; const i = this.tone('inv', 'square', 392, ['lowpass', 1900]); i.o.setTargetAtTime(Math.max(60, f), T, .012); this.to(i.g, go * c.inv * work * (z ? 1 : .3) * .55, .06); }
    if (c.blower) { const b = this.tone('blower', 'sawtooth', 230, ['lowpass', 700]); this.to(b.g, c.blower * .5, .3); this.to(b.o, 175 + 90 * work, .5); const n = this.hiss('fan', this.white, ['bandpass', 900, .8]); this.to(n.g, c.blower * (.5 + .5 * work), .4); }
    this.road(go * c.roll * (.12 + .55 * u) * tn, 300 + 5 * Math.min(220, s.v), go * c.wind * u ** 1.8 * .60 * tn, 500 + 1300 * u); const steel = this.hiss('steel', this.white, ['bandpass', 2900, 2.4]); this.to(steel.g, go * c.roll * .16 * u, .2);
    if (brk > .3 && s.v < 30) { const q = this.tone('brake', 'sawtooth', 1900, ['bandpass', 2300, 9]); this.to(q.g, .05 * go, .1); } else if (this.voices.brake) this.to(this.voices.brake.g, 0, .1);
    if (c.joint && s.v > 4) { const vm = s.v / 3.6; if (this.nextJoint < T - .5) this.nextJoint = T + .05; while (this.nextJoint < T + ahead) { for (const d of [0, 2.3, 5.6, 7.9]) { const t = this.nextJoint + d / vm, v = c.jv * (.35 + .5 * Math.min(1, s.v / 70)); this.hit(t, 1500, 1.1, v * .55, .045); this.hit(t, 420, 1.2, v, .07); this.thump(t, 130, 70, v * .5, .08); } this.nextJoint += c.joint / vm; } } else this.nextJoint = 0;
  }
  // fans whistle, exhausts roar. The airliner is mostly fan; the fighter with afterburner is mostly a low tearing roar that crackles
  jet(s) {
    const f22 = s.kind === 'f22', t = s.thr ?? 0, n1 = .24 + .76 * t ** .7, fan = this.tone('eng', 'sawtooth', 300, ['bandpass', 900, 1.2]), whine = this.tone('whine', 'sine', 2000); this.to(fan.o, (f22 ? 210 : 95) + (f22 ? 260 : 205) * n1, .5); this.to(fan.f[0].frequency, 500 + 1300 * n1, .4); this.to(fan.g, (f22 ? .05 : .12) * n1 ** 2, .4); this.to(whine.o, (f22 ? 2300 : 1500) + 2100 * n1, .5); this.to(whine.g, (f22 ? .014 : .026) * (1.15 - .6 * t), .4);
    const core = this.hiss('mech', this.brown, ['bandpass', 260, .5], ['peaking', 500, .8]); this.to(core.g, (f22 ? 1.25 : .55) * (.12 + .88 * t * t), .3); this.to(core.f[0].frequency, 150 + (f22 ? 330 : 260) * t, .3); const jet = this.hiss('jet', this.white, ['bandpass', 900, .5]); this.to(jet.g, (f22 ? .30 : .15) * (.10 + .90 * t * t), .3); this.to(jet.f[0].frequency, 500 + 1100 * t, .3);
    if (f22 && t > .8 && Math.random() < .5) this.hit(this.A.currentTime + Math.random() * .05, 300 + 700 * Math.random(), .9, .10 + .16 * Math.random(), .06);
    const u = s.v / (f22 ? 1100 : 480); this.road(s.air ? 0 : .22 * Math.min(1, s.v / 260), 260 + s.v * .8, .34 * Math.min(1.3, u) ** 1.5, 600 + 1100 * u); const h = this.tone('horn', 'square', 420, ['bandpass', 1300, 1.2]); this.to(h.g, s.stall ? .15 : 0, .03);
  }
  // four cylinders turning a two-blade propeller: the same note from both, 90 times a second at full power
  plane(s) {
    if (s.kind === 'a320' || s.kind === 'f22') return this.jet(s);
    const thr = s.thr ?? 0, rpm = 750 + 1950 * thr ** .8 + s.v * .9, u = rpm / 2750, e = this.tone('eng', [4, .55], 12, 2.6, ['peaking', 260, 1], ['lowpass', 1200, .7]); e.f[1].gain.value = 6; this.to(e.o, rpm / 120, .18); this.to(e.g, .07 + .13 * thr, .15); this.to(e.f[2].frequency, 500 + 2300 * thr, .2);
    const p = this.tone('prop', [1, 0], 50, ['highpass', 160], ['lowpass', 1500]); this.to(p.o, rpm / 30, .18); this.to(p.g, .05 + .22 * u * u * thr, .15); const n = this.hiss('mech', this.white, ['bandpass', 1300, .6]); this.to(n.g, .03 + .08 * thr, .2);
    this.road(s.air ? 0 : .22 * Math.min(1, s.v / 90), 240 + s.v, .30 * Math.min(1.4, s.v / 190) ** 1.7, 500 + 3 * s.v); const h = this.tone('horn', 'square', 760, ['bandpass', 1500, 1.6]); this.to(h.g, s.stall ? .16 : 0, .03);
  }
  // the wave: first a low rumble from far away, then the roar, then the hiss of the foam on top of you
  water({ water, surf, rain, gale = 0 }) {
    const w = this.hiss('gale', this.white, ['bandpass', 420, 1.6], ['lowpass', 1800]); this.to(w.g, .55 * gale ** 1.3 * (.75 + .25 * Math.sin(this.A.currentTime * 1.7) * Math.sin(this.A.currentTime * .63)), .4); this.to(w.f[0].frequency, 260 + 620 * gale, .6);
    const a = this.hiss('low', this.brown, ['lowpass', 240]), b = this.hiss('roar', this.brown, ['bandpass', 420, .5]), c = this.hiss('foam', this.white, ['bandpass', 1500, .5]); this.to(a.g, 1.0 * water ** .8, .25); this.to(a.f[0].frequency, 130 + 260 * water, .3); this.to(b.g, 1.7 * water ** 1.05, .25); this.to(b.f[0].frequency, 260 + 520 * water, .3); this.to(c.g, .55 * water ** 2.4 + .11 * surf, .3); this.to(c.f[0].frequency, 900 + 900 * water, .4);
    const r = this.hiss('rain', this.white, ['highpass', 2200], ['lowpass', 9000]); this.to(r.g, rain ? .025 + .10 * rain : 0, .4);
  }
  slosh(p) { const t = this.A.currentTime; this.hit(t, 700, .5, .25 + .7 * p, .5 + .6 * p); this.hit(t + .04, 2600, .6, .12 + .35 * p, .35 + .3 * p); this.hit(t, 160, .8, .5 + .9 * p, .5 + .5 * p); for (let i = 0; i < 5; i++) this.hit(t + .3 + Math.random() * 1.1, 500 + 900 * Math.random(), 5, .10 + .12 * p, .06 + .05 * Math.random()); } // a body falling in water, then bubbles
  thunder(t = this.A.currentTime + .4 + Math.random() * 1.6) { const A = this.A; for (const [f, v, len, d] of [[1400, .5, .5, 0], [420, 1.1, 1.6, .05], [130, 1.6, 3.4, .1]]) { const s = A.createBufferSource(), q = this.filter('lowpass', f), g = A.createGain(); s.buffer = this.brown; g.gain.setValueAtTime(.0001, t + d); g.gain.linearRampToValueAtTime(v, t + d + .03); g.gain.exponentialRampToValueAtTime(v * .35, t + d + len * .4); g.gain.exponentialRampToValueAtTime(.001, t + d + len); s.connect(q).connect(g).connect(this.bus); s.start(t + d, Math.random() * 2, len + .1); } }
  // everything quiet: between rounds, and when the vehicle changes (then its voices are thrown away)
  hush(drop) { for (const k in this.voices) this.to(this.voices[k].g, 0, .06); this.nextStep = this.nextJoint = this.nextBreath = 0; this.gear = 0; this.last = null; if (drop) { const old = this.voices; this.voices = {}; for (const k in old) { const n = old[k]; n.s.stop(this.A.currentTime + .5); n.s.onended = () => n.out.disconnect(); } } }
}
