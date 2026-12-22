// on a train you stand at the rear window of the last car (or in the front cab when looking ahead)
const eyeKm = () => { const q = humanAt(S.k); return HUM.veh === 'train' && HUM.dir > 0 ? Math.min(isCar() ? -.005 : -.03, q + RAIL.len) : q; };
const povF = () => .72 * Math.max(W, Math.min(Hh * 1.05, W * 1.15));
function project(D, Y, z) { const F = povF(), a = HUM.yaw, d = D * Math.cos(a) + Y * Math.sin(a); return d < .3 ? null : [W / 2 + (Y * Math.cos(a) - D * Math.sin(a)) / d * F, Hh / 2 + (PIT() - z / d) * F]; }
// leading edge of the water in the open, smoothed between the 5 s steps
const frontSmooth = () => { const k = clampN(S.k, 0, N - 1), i = Math.floor(k), a = frontKm(i), b = frontKm(i + 1); return a == null ? b : b == null ? a : a + (b - a) * (k - i); };
// distance in metres from the water to your back (the last car, on a train), or null when nothing has moved yet
function waveGap() {
  const tr = HUM.veh === 'train', me = tr ? Math.min(0, humanAt(S.k) + RAIL.len) : humanAt(S.k), f = frontSmooth();
  if (tr && portalKm != null && me <= portalKm && me > RAIL.top) { if (bore && boreAt(bore.L) > 3) return { d: (boreFront() - me) * 1000, tunnel: true }; return f == null ? null : { d: (Math.max(f, portalKm) - me) * 1000 }; }
  return f == null ? null : { d: (f - me) * 1000 };
}
function gateBanner() {
  if (HUM.veh !== 'train' || HUM.phase !== 'run' || HUM.runK == null || portalKm == null) return; const q = povOn() ? eyeKm() : humanAt(S.k), v = HUM.spd ? HUM.spd[clampN(Math.floor(S.k), 0, N)] / 3600 : 0, span = Math.max(.12, v * 3 * HUM.rate), t = q <= portalKm && q > portalKm - span ? 'Entrou no túnel' : q <= exitKm && q > exitKm - span ? 'Saiu do túnel' : ''; if (!t) return;
  c.font = '700 24px "Barlow Condensed","Arial Narrow",sans-serif'; const w = c.measureText(t).width + 36, y = 84; c.fillStyle = '#ffb020'; c.beginPath(); c.roundRect(W / 2 - w / 2, y, w, 42, 9); c.fill(); c.fillStyle = '#3a1509'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, y + 22); c.textAlign = 'left';
}
const NUM = p => `700 ${p}px "Barlow Condensed","Arial Narrow",sans-serif`, TXT = p => `600 ${p}px Barlow,sans-serif`; let crest = null;
const lit = f => { c.shadowColor = 'rgba(0,18,26,.85)'; c.shadowBlur = 5; f(); c.shadowBlur = 0; };
function shade() { let g = c.createLinearGradient(0, 0, 0, 130); g.addColorStop(0, 'rgba(3,22,31,.72)'); g.addColorStop(1, 'rgba(3,22,31,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 130); g = c.createLinearGradient(0, Hh - BI - 190, 0, Hh); g.addColorStop(0, 'rgba(3,22,31,0)'); g.addColorStop(1, 'rgba(3,22,31,.70)'); c.fillStyle = g; c.fillRect(0, Hh - BI - 190, W, BI + 190); }
// the chase: you at the left end, the water closing in from the right (each step of the bar is a fixed ratio of distance)
function chase(a, lv, d) {
  if (HUM.phase !== 'run') return;
  const w = Math.min(280, W - 120), x = (W - w) / 2, y = 60, col = ['#5fe0f0', '#ffc65a', '#ff6257'][lv], f = clampN(Math.log(Math.max(d, 10) / 10) / Math.log(2e4), 0, 1), xf = x + 14 + (w - 14) * f, t = performance.now() / 1000;
  lit(() => { c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; c.font = NUM(lv === 2 ? 34 + (still ? 0 : Math.sin(t * 7)) : 32); c.fillText(a, W / 2, 41); });
  c.fillStyle = 'rgba(255,255,255,.30)'; c.beginPath(); c.roundRect(x, y, w, 6, 3); c.fill(); if (xf < x + w - 2) { c.fillStyle = col; c.beginPath(); c.roundRect(xf, y, x + w - xf, 6, 3); c.fill(); }
  c.fillStyle = col; c.beginPath(); c.moveTo(xf - 7, y + 6); c.quadraticCurveTo(xf - 1, y + 4, xf + 1, y - 3); c.quadraticCurveTo(xf - 8, y - 5, xf - 9, y + 1); c.quadraticCurveTo(xf - 7, y - 12, xf + 5, y - 9); c.quadraticCurveTo(xf + 13, y - 6, xf + 14, y + 6); c.fill();
  c.fillStyle = '#fff'; c.strokeStyle = '#06222e'; c.lineWidth = 2; c.beginPath(); c.arc(x + 1, y + 3, 6.5, 0, 7); c.fill(); c.stroke();
}
function gauge(x, y, R, v, mx, big, unit, col) {
  const A = 2.36, B = 7.07, e = A + (B - A) * clampN(v / mx, 0, 1); c.fillStyle = 'rgba(6,34,46,.62)'; c.beginPath(); c.arc(x, y, R + 5, 0, 7); c.fill(); c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(x, y, R - 3, A, B); c.stroke(); if (v > mx * .004) { c.strokeStyle = col; c.beginPath(); c.arc(x, y, R - 3, A, e); c.stroke(); } c.lineCap = 'butt';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = NUM(Math.round(R * .72)); c.fillText(big, x, y - 1); c.fillStyle = '#cfe6ec'; c.font = TXT(13); c.fillText(unit, x, y + R * .62);
}
function stats(y0) {
  if (HUM.phase !== 'run') return; const tr = HUM.veh === 'train', k = Math.min(N - 1, Math.floor(S.k)), q = humanAt(S.k), R = 42, gy = y0 - R - 16, v = tr ? HUM.spd ? HUM.spd[k] + (HUM.spd[k + 1] - HUM.spd[k]) * (S.k - k) : 0 : HUM.pos ? Math.abs(HUM.pos[k + 1] - HUM.pos[k]) * 3600 / FRAME : 0;
  gauge(W - R - 16, gy, R, v, tr ? TR().max : swept() ? Math.max(40, v) : 40, nf(v), 'km/h', '#5fe0f0');
  if (tr && bore) { const p = boreAt(bore.P); if (p >= .5 || boreAt(bore.L) >= 5) gauge(W - R * 3 - 24, gy + 8, R - 8, p, 100, nf(p, p < 10 ? 1 : 0), 'bar', '#ffc65a'); }
  const far = Math.max(0, (tr ? RAIL.from : START) - q), rows = [[nf(Math.max(0, tr ? railZ(q) : lin(q))) + ' m', 'altitude'], [far < 1 ? nf(far * 1000) + ' m' : nf(far, 1) + ' km', 'percorridos']]; if (povOn() && crest && HUM.dir > 0 && !(tr && inTunnel(eyeKm()))) rows.unshift([nf(crest[0], crest[0] < 10 ? 1 : 0) + ' m', 'crista à vista']);
  lit(() => { c.textAlign = 'left'; c.textBaseline = 'alphabetic'; rows.forEach(([a, b], i) => { const y = y0 - 16 - (rows.length - 1 - i) * 27; c.fillStyle = '#fff'; c.font = NUM(25); c.fillText(a, 16, y); const w = c.measureText(a).width; c.fillStyle = '#d6e9ee'; c.font = TXT(14); c.fillText(b, 23 + w, y); }); });
}
function waveChip() {
  gateBanner();
  if (HUM.phase === 'menu' || !res) return; const tr = HUM.veh === 'train', k = S.k, run = HUM.runK != null && k >= HUM.runK, hit = run ? HUM.caught : HUM.idle, g = waveGap(), secs = hit == null ? null : (hit - k) * FRAME; let a, b, col;
  if (plane()) { const cr = FL && g ? Math.max(...[0, .3, .6, 1, 1.5, 2].map(q => topWater(humanAt(k) + Math.max(0, g.d / 1000) + q))) : null, sp = FL ? (FL.v * (orbiting() ? 0 : 1) + (FL.gust?.u || 0)) : 0, i = clampN(Math.floor(k), 0, N - 13), f1 = frontKm(i), f2 = frontKm(i + 12), cw = f1 != null && f2 != null ? Math.max(0, (f1 - f2) * 1000 / 60) : 0, m = cr != null ? FL.h - cr : null;
    a = !g ? 'Onda: longe' : g.d < 0 ? 'Água embaixo' : `Onda: ${g.d < 1000 ? nf(Math.round(g.d / 10) * 10) + ' m' : nf(g.d / 1000, 1) + ' km'}`; if (!FL) { b = `chega em ${mmss(Math.max(0, HUM.arr - k) * FRAME)}`; col = '#8a5a0b'; } else if (g && g.d < 0) { b = `${nf(Math.max(0, FL.h - topWater(FL.x)))} m abaixo de você`; col = '#1d6b3f'; } else if (!g || cw <= sp + 1) { b = 'ficando para trás'; col = '#1d6b3f'; } else { const t = g.d / (cw - sp); b = m > 30 ? `passa ${nf(m)} m abaixo em ${mmss(t)}` : `te alcança em ${mmss(t)}`; col = m > 30 ? '#1d6b3f' : t < 120 ? '#a3161c' : '#8a5a0b'; } }
  else
  if (hit != null && k >= hit) { a = 'Onda: 0 m'; b = tr ? 'alcançou o trem' : 'te alcançou'; col = '#a3161c'; }
  else { a = !g ? 'Onda: longe' : g.d < 0 && tr ? 'Água embaixo' : `Onda: ${g.d < 1000 ? nf(Math.max(0, Math.round(g.d / 10) * 10)) + ' m' : nf(g.d / 1000, 1) + ' km'}`;
    if (secs == null) { b = run && tr && HUM.endK != null && k >= HUM.endK ? 'você chegou' : 'não te alcança'; col = '#1d6b3f'; } else { b = `${run ? 'te alcança' : 'chega'} em ${mmss(secs)}`; col = secs < 120 ? '#a3161c' : '#8a5a0b'; } }
  { const d = hit != null && k >= hit && !plane() ? 0 : g ? Math.max(0, g.d) : 2e5; chase(a.replace('Onda: ', ''), d < 500 ? 2 : d < 3000 ? 1 : 0, d); }
}
function boreLabel() {}
// the lights of the tunnel when the water gets in: decided once per round. In a third of them nothing fails; sometimes the whole line trips after a while
const drawLots = () => { const fails = Math.random() < .67; return { fails, seed: Math.floor(Math.random() * 200), trip: fails && Math.random() < .45 ? 15 + Math.random() * 90 : 1e9 }; };
const waterIn = () => { let k = Math.floor(S.k); while (k > 0 && bore.L[k] > 1) k--; return (S.k - k) * FRAME; }; // seconds since the water entered
function windowFrame() {}
// the station name board, hung over the platform
function signs(x0) { const q = x0 < RAIL.to / 2 ? RAIL.to + .12 : -.12, D = (q - x0) * HUM.dir * 1000; if (D < 4 || D > 900) return; const car = isCar(), z = car ? 6.2 : 1.0, a = project(D, car ? -3.4 : -7, z), b = project(D, car ? 3.4 : -2.6, z), h = project(D, 0, z + (car ? 1.7 : .8)); if (!a || !b || !h) return; const w = b[0] - a[0], t = a[1] - h[1]; if (w < 10) return; c.fillStyle = car ? '#0b6b3a' : '#17324d'; c.beginPath(); c.roundRect(a[0], h[1], w, t, t * .12); c.fill(); c.strokeStyle = '#eef3f5'; c.lineWidth = Math.max(1, t * .05); c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const nm = q > -5 ? site.beach : DEST(); let f = t * .62; c.font = `700 ${f}px Barlow,sans-serif`; const m = c.measureText(nm).width; if (m > w * .9) c.font = `700 ${f * w * .9 / m}px Barlow,sans-serif`; c.fillText(nm, a[0] + w / 2, h[1] + t * .53); c.textAlign = 'left'; }
const relCache = {}; function relief(q) { const i = Math.round(q * 5), key = S.site + ':' + i; if (relCache[key] == null) { let a = 1e9, b = -1e9; for (let p = i / 5 - 1.5; p <= i / 5 + 1.5; p += .25) { const e = lin(clampN(p, km[0], km[n - 1])); a = Math.min(a, e); b = Math.max(b, e); } relCache[key] = q > -.5 ? 0 : clampN((b - a) * .8 - 12, 0, 420); } return relCache[key]; }
const SKIES = {
  dia: { n: 'Dia limpo', S: [.30, .62, 1], sun: [3.1, 2.85, 2.45], zen: [.085, .23, .60], hor: [.50, .66, .84], amb: [.36, .46, .60], cover: .46, rain: 0, night: 0, ex: .80, tint: [1.02, 1, .98] },
  baixo: { n: 'Sol baixo', S: [.26, .135, 1], sun: [4.3, 2.5, 1.15], zen: [.12, .22, .46], hor: [.96, .60, .34], amb: [.36, .37, .44], cover: .52, rain: 0, night: 0, ex: .86, tint: [1.03, .99, .95] },
  chuva: { n: 'Tempestade', S: [.30, .50, 1], sun: [.42, .45, .48], zen: [.055, .070, .085], hor: [.155, .185, .205], amb: [.20, .235, .27], cover: .94, rain: 1, night: 0, ex: 1.15, tint: [.95, 1, 1.03] },
  noite: { n: 'Noite de lua', S: [-.24, .36, 1], sun: [.19, .24, .36], zen: [.006, .011, .030], hor: [.030, .044, .078], amb: [.030, .042, .072], cover: .42, rain: 0, night: 1, ex: 1.75, tint: [.96, 1, 1.05] } };
for (const k of Object.values(SKIES)) { const m = Math.hypot(...k.S); k.S = k.S.map(v => v / m); }
const TURN = ['baixo', 'dia', 'chuva', 'noite']; let skyPick = 'auto', skyTurn = 0, light = guard.level > 0, bolt = 0, boltAt = 0, wetLens = 0; const SKY = () => SKIES[skyPick === 'auto' ? TURN[skyTurn % 4] : skyPick];
// towers by city: position along the line (m, negative = inland), lateral, half width, height (m, negative = glass)
const TOWERS = {
  osaka: [[-700, 330, 26, -256], [-900, -420, 20, -201], [-1150, 260, 20, -200], [-420, -190, 16, 70], [-560, 160, 17, 86], [-1500, -210, 16, 92], [-7750, 210, 21, -187], [-8150, -190, 27, -173], [-8020, 330, 19, -190], [-7900, -340, 20, 176], [-8300, 170, 19, -188], [-8450, -320, 20, -177], [-8600, 380, 19, 160], [-7500, -170, 18, 150], [-7300, 300, 21, -199], [-7100, -260, 20, -200], [-6800, 170, 18, 209], [-6500, -340, 18, 140], [-7000, 620, 26, -300], [-8900, -160, 17, 126], [-9300, 240, 17, 98], [-10800, -190, 18, 110], [-11400, 160, 19, 122], [-11800, -260, 17, 88]],
  hokusetsu: [[-14700, 150, 16, 92], [-15100, -180, 17, 108], [-15400, 230, 15, 70], [-22300, -160, 16, 84], [-22700, 170, 16, 96], [-22950, -240, 15, 62], [-28100, 170, 17, 118], [-28450, -150, 17, 138], [-28700, 230, 16, 104], [-28950, -280, 16, 76], [-29300, 150, 15, 58]],
  mbeach: [[-170, 74, 13, 58], [-230, -92, 14, 66], [-300, 150, 13, 88], [-330, -190, 15, 102], [-420, 96, 14, 74], [-470, -140, 13, 60], [-520, 240, 15, 120], [-560, -300, 16, 134], [-640, 130, 13, 66], [-760, -110, 14, 52], [-840, 320, 15, 98], [-900, -420, 16, 110]],
  miami: [[-6250, -330, 16, -252], [-6380, 180, 17, -249], [-6500, -520, 18, -240], [-6640, 260, 19, -233], [-6420, -150, 15, -221], [-6700, 420, 16, -214], [-6950, 520, 15, -213], [-6820, -260, 16, -213], [-6560, 90, 18, -197], [-6150, -640, 16, 198], [-7050, 150, 15, 168], [-6980, -130, 16, -176], [-7200, -420, 17, 150], [-7350, 260, 17, 142], [-6100, 420, 15, 186], [-7500, -90, 16, 118], [-7620, 120, 17, 96], [-7850, -240, 16, 84], [-6300, 700, 16, 172], [-6050, -240, 14, 160], [-6750, -760, 17, 190], [-7100, 720, 16, 145]],
  naples: [[-176900, 230, 14, 44], [-177200, -260, 15, 52], [-177500, 340, 14, 60], [-177700, -380, 15, 56]],
  venice: [[-240, 130, 12, 22], [-330, -160, 13, 26], [-450, 210, 12, 18], [-640, -240, 14, 24]],
  dtla: [[-21900, 210, 20, -335], [-22350, -170, 19, -310], [-22050, -260, 19, -262], [-22480, 190, 20, -229], [-22280, 130, 19, -228], [-22600, -300, 19, -224], [-22150, 380, 18, -221], [-22700, 120, 19, -213], [-21700, -120, 17, -203], [-21600, 330, 18, 172], [-22420, 420, 18, -191], [-21480, -310, 17, 160], [-22820, -140, 18, -186], [-21350, 150, 16, 138], [-22950, 280, 18, 128], [-21250, -220, 16, 112], [-23100, -240, 17, 104], [-22550, -520, 18, -170], [-21950, 560, 18, 156], [-22250, -640, 17, 148]], bertioga: [[-190, 62, 11, 38], [-240, -75, 12, 32], [-330, 118, 13, 44], [-420, -130, 12, 30], [-520, 60, 10, 24], [-610, -66, 12, 36], [-760, 140, 13, 40], [-900, -110, 11, 28], [-1050, 75, 12, 34], [-1250, -150, 14, 30], [-150, 210, 13, 42], [-170, -230, 13, 36], [-280, 300, 14, 45], [-360, -330, 13, 40]],
  suzano: [[-40900, 90, 11, 52], [-41050, -110, 12, 61], [-41200, 45, 10, 44], [-41350, -48, 11, 70], [-41500, 160, 12, 58], [-41620, -190, 12, 48], [-41850, 80, 13, 66], [-42000, -85, 11, 74], [-42300, 230, 14, 55], [-42500, -260, 13, 60], [-40780, 210, 10, 36], [-40760, -170, 11, 33], [-42900, 40, 14, 80], [-43200, -140, 14, 68], [-43500, 190, 13, 62]],
  shores: [[-180, 90, 17, 15], [-230, -110, 20, 18], [-330, 150, 18, 14], [-160, -260, 19, 16], [-420, 260, 17, 13]],
  seattle: [[-224250, -420, 25, -284], [-224180, -60, 22, -258], [-224160, 130, 20, -235], [-224420, 40, 21, -226], [-224330, -540, 21, -220], [-224120, -250, 20, -176], [-224060, 330, 18, -150], [-224480, 420, 20, -165], [-223960, -130, 19, 122], [-223940, 480, 17, 118], [-224010, -690, 19, 140], [-224500, -180, 22, -186], [-223900, 230, 18, 88], [-223890, -380, 19, 76], [-224050, 640, 17, 128], [-224150, 820, 18, 121], [-224390, 990, 18, 104], [-223880, 700, 16, 62], [-223870, -560, 18, 58], [-224600, 250, 21, -158], [-224560, -760, 20, 116], [-223930, 940, 17, 84]] };
// the finishing pass: motion blur, drops on the lens, tint; kind: 0 side view, 1 first person, 2 tunnel
function finish(time, kind) {
  const k = SKY(), game = HUM.on, v = speedNow(), side = kind === 0, near = side || !HUM.on ? 0 : clampN((roarV - .25) * 1.4, 0, .8); wetLens += (Math.max(near, game && k.rain && kind === 1 ? .55 : 0) - wetLens) * .05;
  R3.finish((g, u) => {
    g.uniform1f(u.t, time % 100); g.uniform2f(u.vp, .5 - Math.tan(HUM.yaw) * povF() / W, .5 - PIT() * povF() / Hh); g.uniform1f(u.mb, side || still ? 0 : clampN((v - 12) / 900, 0, .10) * Math.min(3, S.playing ? HUM.rate : 0));
    g.uniform1f(u.wetL, side || plane() && !k.rain ? 0 : wetLens); g.uniform1f(u.rain, game && kind === 1 ? k.rain : 0); g.uniform1f(u.vig, side ? .20 : .36); g.uniform1f(u.flash, kind === 1 && game ? bolt : 0);
    g.uniform3fv(u.tint, side && game && SKY().night ? [.30, .38, .58] : side && game && k.rain ? [.66, .72, .78] : side && game && skyNow() === 'baixo' ? [1.08, .92, .78] : kind === 1 && game ? k.tint : [1, 1, 1]); g.uniform2f(u.bs, side ? .90 : kind === 2 ? .62 : .80, side ? .10 : .20);
  });
}
const skyNow = () => skyPick === 'auto' ? TURN[skyTurn % 4] : skyPick;
const speedNow = () => { if (!HUM.on || HUM.runK == null) return 0; if (plane()) return FL ? FL.v * .25 : 0; const k = clampN(Math.floor(S.k), 0, N - 1); return HUM.spd ? HUM.spd[k] / 3.6 : HUM.pos ? Math.abs(HUM.pos[k + 1] - HUM.pos[k]) * 1000 / FRAME : 0; };
function drawPov(time) {
  const x0 = eyeKm(), k0 = Math.min(N, Math.floor(S.k)), k1 = frames.length > (k0 + 1) * n ? k0 + 1 : k0, tk = k1 > k0 ? S.k - k0 : 0, M = 160, A = {}, B = {}, C = {}, fr = res ? frontSmooth() : null;
  for (let j = 0; j < M; j++) { const D = .6 * Math.exp(j / (M - 1) * 12.7), q = clampN(x0 + HUM.dir * D / 1000, km[0], km[n - 1]), i = cellOf(q), s = clampN((q - km[i]) / (km[i + 1] - km[i]), 0, 1); let bed = lin(q, i), vel = 0; if (HUM.veh === 'train' && q < -.3 && q > RAIL.to - .4 && !inTunnel(q)) bed = Math.min(bed, railZ(q) - 1.4); if (fx) for (let e = 0; e <= 3; e++) { const c = frames[k0 * n + Math.min(n - 1, i + e)] > .05 ? i + e : frames[k0 * n + Math.max(0, i - e)] > .05 ? i - e : -1; if (c >= 0 && c < n) { vel = fx.vel[k0 * n + c] / 80; break; } }
    const mv = vel * FRAME / 1000; waterAt(k0 * n, q - mv * tk, i, bed, A); let h = A.d; if (tk > 0) { waterAt(k1 * n, q + mv * (1 - tk), i, bed, B); h = A.d * (1 - tk) + B.d * tk; } if (fr != null && k0 > 2) { const s = (q - fr) * 1000; if (s < 260) { waterAt(0, q, i, bed, C); const m = clampN(s / clampN(h * 1.6, 25, 240), 0, 1); h = C.d + (h - C.d) * (h > C.d ? m * (2 - m) : 1); } } const c = k0 * n + i, c2 = k1 * n + i; shp[j * 4] = bed + h; shp[j * 4 + 1] = bed; shp[j * 4 + 2] = fx ? Math.max(fx.foam[c], fx.foam[c + 1], fx.foam[c2]) / 255 : 0; shp[j * 4 + 3] = fx ? Math.max(fx.mud[c], fx.mud[c2]) / 255 : 0; }
  for (let j = 0; j < M; j++) { const o = j * 4, a = Math.max(0, j - 1) * 4, b = Math.min(M - 1, j + 1) * 4, d = jj => .6 * Math.exp(jj / (M - 1) * 12.7), sl = (Math.max(shp[b], shp[b + 1]) - Math.max(shp[a], shp[a + 1])) / (d(b / 4) - d(a / 4)), o2 = o + M * 4, wet = shp[o] - shp[o + 1] > .05; shp[o2] = wet ? sl : 0; shp[o2 + 1] = relief(clampN(x0 + HUM.dir * d(j) / 1000, km[0], km[n - 1])); shp[o2 + 2] = wet ? shp[o + 2] * clampN(sl * 5, 0, 1) : 0; }
  // the steepest line of sight that can still touch land, trees, water or spray: above it there is only sky, and the search is skipped
  const eyeZ = eyeOf(x0); let vtop = -1; for (let j = 0; j < M; j++) { const o = j * 4, D = .6 * Math.exp(j / (M - 1) * 12.7), h = shp[o] - shp[o + 1], room = h > .05 ? 1 + shp[o + 2] * 4.2 + Math.max(0, shp[o]) * .2 + (shp[o + M * 4 + 2] > .003 ? 70 : 0) : 1 + shp[o + M * 4 + 1] + (S.site > 1 && D > 110 ? S.site === 4 ? 46 : 18 : 0); vtop = Math.max(vtop, (Math.max(shp[o], shp[o + 1]) + room - eyeZ - 6.727e-8 * D * D) / D); }
  R3.cap = Math.min(1.5, devicePixelRatio || 1); const { g, u, dpr } = R3.begin('view', viewNow(), W, Hh, { array: shp, w: M, h: 2 });
  const run = HUM.runK != null && S.k >= HUM.runK && S.playing && (HUM.caught == null || S.k < HUM.caught), tw = site.streets ? site.streets[0] : site.towns.reduce((a, o) => { const d = t => Math.max(0, t[0] - x0, x0 - t[1]); return d(o) < d(a) ? o : a; });
  soundTick();
  g.uniform2f(u.R, W, Hh); g.uniform1f(u.t, time); g.uniform1f(u.dpr, dpr); g.uniform1f(u.vtop, vtop + .004); g.uniform1f(u.eye, eyeZ + (run && HUM.veh === 'foot' ? .05 * Math.abs(Math.sin(time * 8)) : 0)); g.uniform1f(u.xp, x0 * 1000); g.uniform1f(u.tA, tw[0] * 1000); g.uniform1f(u.tB, tw[1] * 1000); g.uniform1f(u.tH, tw[3] * .6); const near = roar(), sh = still ? 0 : near * .012; g.uniform1f(u.yaw, HUM.yaw + sh * Math.sin(time * 41)); g.uniform1f(u.pit, PIT() + sh * Math.sin(time * 53)); g.uniform1f(u.dir, HUM.dir);
  { const K = SKY(), D = HUM.dir, tr = HUM.veh === 'train', car = isCar(); g.uniform3f(u.S, K.S[0] * D, K.S[1], K.S[2] * D); g.uniform3fv(u.sunC, K.sun); g.uniform3fv(u.zen, K.zen); g.uniform3fv(u.hor, K.hor); g.uniform3fv(u.amb, K.amb); g.uniform1f(u.cover, K.cover); g.uniform1f(u.rain, K.rain); g.uniform1f(u.night, K.night); g.uniform1f(u.expo, K.ex); { let m = 0; for (let j = 0; j < M; j++) if (shp[j * 4] - shp[j * 4 + 1] > .3 && .6 * Math.exp(j / (M - 1) * 12.7) < 9000) m = Math.max(m, shp[j * 4]); g.uniform1f(u.crest, m); }
    if (K.rain && !still) { if (time > boltAt) { bolt = 1; boltAt = time + 5 + Math.random() * 11; thunder(); } bolt *= Math.random() < .2 ? 1 : .86; if (bolt < .02) bolt = 0; } else bolt = 0; g.uniform1f(u.flash, bolt * .8);
    g.uniform1f(u.dk, car ? 1.3 : 3.6); const pd = tr ? D > 0 ? x0 < exitKm ? (exitKm - x0) * 1000 : 0 : x0 > portalKm ? (x0 - portalKm) * 1000 : 0 : 0; g.uniform1f(u.Dp, pd > 0 && pd < 9e4 ? pd : 0); g.uniform1f(u.deckEnd, tr ? D > 0 ? Math.max(1, -x0 * 1000) : (x0 - RAIL.to) * 1000 + 260 : 0);
    g.uniform1f(u.spd, speedNow() * (S.playing ? HUM.rate : 0)); g.uniform1f(u.tg, S.k * FRAME); const end = x0 < RAIL.to / 2; g.uniform1f(u.sA, tr && !car ? end ? RAIL.to * 1000 - 70 : -480 : 0); g.uniform1f(u.sB, tr && !car ? end ? RAIL.to * 1000 + 260 : -30 : 0);
    const t = TOWERS[S.site === 4 ? x0 > -13.5 ? 'osaka' : x0 > -32 ? 'hokusetsu' : '' : S.site === 3 ? x0 > -9 ? 'venice' : x0 > -40 ? 'dtla' : '' : S.site === 2 ? x0 > -1.5 && HUM.dir > 0 ? 'mbeach' : x0 > -40 ? 'miami' : 'naples' : S.site ? x0 < -150 ? 'seattle' : x0 > -12 ? 'shores' : '' : x0 > -14 ? 'bertioga' : 'suzano'] || []; g.uniform1i(u.nT, t.length); if (t.length) g.uniform4fv(u.T, t.flat()); }
  finish(time, 1);
}
// label over the first-person picture: how far and how tall
function drawTunnelGL(time) {
  const q = eyeKm(), tb = tubes.find(t => q > t[0] && q < t[1]) || [q - 1, q + 1], v = HUM.spd ? HUM.spd[clampN(Math.floor(S.k), 0, N)] / 3.6 * (S.playing ? HUM.rate : 0) : 0, near = roar(), sh = still ? 0 : .0006 + near * .010;
  R3.cap = Math.min(1.5, devicePixelRatio || 1); const { g, u: U, dpr } = R3.begin('tunnel', 'tunnel', W, Hh);
  g.uniform2f(U.R, W, Hh); g.uniform1f(U.t, time); g.uniform1f(U.dpr, dpr); g.uniform1f(U.yaw, HUM.yaw + sh * Math.sin(time * 37)); g.uniform1f(U.pit, PIT() + sh * Math.sin(time * 53)); g.uniform1f(U.pos, q * 1000 + 60000); g.uniform1f(U.dir, HUM.dir); g.uniform1f(U.spd, v); g.uniform1f(U.mag, isCar() ? 2 : HUM.train === 'maglev' ? 1 : 0);
  g.uniform1f(U.end, HUM.dir > 0 ? (tb[1] - q) * 1000 : (q - tb[0]) * 1000); { const wet = bore && boreAt(bore.L) > 1, W2 = HUM.power ??= drawLots(); g.uniform4f(U.pw, wet && W2.fails && !still ? 1 : 0, W2.seed, bore ? boreFront() * 1000 + 60000 : 1e6, wet ? clampN((waterIn() - W2.trip) / 14, 0, 1) : 0); } g.uniform1f(U.plug, bore && HUM.dir > 0 && boreAt(bore.L) > 3 ? Math.max(3, (boreFront() - q) * 1000) : 1e6); finish(time, 2); soundTick();
}
const inBoreView = () => HUM.veh === 'train' && portalKm != null && inTunnel(eyeKm());
function drawPovText() {
  c.clearRect(0, 0, W, Hh); if (!res) return; const x0 = eyeKm(), k = Math.min(N, Math.floor(S.k)), eye = eyeOf(x0), onTrain = HUM.veh === 'train'; if (plane() && HUM.phase !== 'menu') { hudPlane(); return; } if (onTrain) { if (inTunnel(x0)) { windowFrame(); boreLabel(); hud(); return; } windowFrame(); signs(x0); } let i = cellOf(x0) + 1, best = -1, ang = 0, top = 0, at = 0;
  for (; i < n && km[i] < x0 + 45; i++) { const D = Math.max(5, (km[i] - x0) * 1000), e = z[i] + frames[k * n + i] - 6.727e-8 * D * D; if (frames[k * n + i] > .1 && e - eye > 1 && (e - eye) / D > ang) { ang = (e - eye) / D; best = i; top = e + 6.727e-8 * D * D - eye; at = D; } }
  crest = best > 0 ? [top, at] : null; hud(); }
