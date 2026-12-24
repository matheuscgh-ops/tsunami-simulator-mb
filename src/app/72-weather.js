// --- weather of the escape: how hard it rains, and the low cloud a plane has to cross
const RAINS = { variavel: 'Variável', moderada: 'Moderada', forte: 'Forte' }; let rainPick = 'variavel';
const drift = t => { const f = v => { const i = Math.floor(v), u = smooth01(v - i); return h1(i * 1.7 + 11) * (1 - u) + h1((i + 1) * 1.7 + 11) * u; }; return f(t) * .75 + f(t * 2.7 + 40) * .25; }; // slow, never repeats
// 0 dry, 0.5 moderate, 1 heavy, up to 1.3 in a downpour. The variable one swings between a drizzle and a downpour in half a minute or so
function rainLevel(t = performance.now() / 1000) { if (!SKY().rain) return 0; const w = still ? .5 : drift(t / 14), r = rainPick === 'forte' ? .98 + .32 * w : rainPick === 'moderada' ? .42 + .18 * w : .12 + 1.15 * smooth01((w - .15) / .7); return plane() ? r * (1 - aloft(FL ? FL.h : 0)) : r; }
// one layer of low cloud, in metres above the sea. It thickens little by little from its base; inside you see some 60 to 150 m, and above it the sky is clear
const CLOUD = { lo: 380, hi: 760, ext: 1 / 38 };
const thick = h => smooth01((h - CLOUD.lo + 110) / 230) * (1 - smooth01((h - CLOUD.hi + 70) / 150)), aloft = h => smooth01((h - CLOUD.hi + 80) / 110);
const cloudy = () => plane() && !!SKY().rain;
const sightIn = h => Math.min(9999, 3 / Math.max(1e-6, CLOUD.ext * thick(h))); // metres
function skyMix(h) { const A = SKY(); if (!cloudy()) return A; const a = aloft(h), B = SKIES[A.night ? 'noite' : 'dia']; if (a <= 0) return A; const o = {}; for (const k in A) o[k] = Array.isArray(A[k]) ? A[k].map((v, i) => v + (B[k][i] - v) * a) : typeof A[k] === 'number' ? A[k] + (B[k] - A[k]) * a : A[k]; const m = Math.hypot(...o.S); o.S = o.S.map(v => v / m); return o; }
const rainUI = () => { const k = skyPick === 'auto' || SKIES[skyPick].rain; $('gRainBox').hidden = !k; };
// side view: streaks of rain, slanted by the speed you go, and the layer of cloud when you fly
function weatherSide(X, Y, v) {
  const t = performance.now() / 1000, r = rainLevel(t), nt = SKY().night; if (cloudy()) { const y1 = Y(CLOUD.hi + 40), y2 = Y(CLOUD.lo - 90); if (y2 > 0 && y1 < Hh) { const g = c.createLinearGradient(0, y1, 0, y2), k = nt ? '92,104,130' : '150,160,168'; for (const [p, a] of [[0, 0], [.18, .85], [.7, .92], [1, 0]]) g.addColorStop(p, `rgba(${k},${a})`); c.fillStyle = g; c.fillRect(0, y1, W, y2 - y1); } }
  if (r < .04 || HUM.phase === 'menu') return; const m = Math.round(110 * Math.min(1.3, r)), s = still ? 0 : t, lean = clampN(speedNow() / 40, 0, .9) + .12, top = cloudy() ? Math.max(0, Y(CLOUD.lo)) : 0; if (top > Hh) return; c.strokeStyle = nt ? 'rgba(190,210,235,.30)' : 'rgba(235,245,250,.42)'; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < m; i++) { const d = .6 + .7 * h1(i), y = top + ((h1(i + 300) + s * 1.5 * d) % 1) * (Hh - top), x = (((h1(i + 700) + s * lean * d) % 1) + 1) % 1 * (W + 80) - 40, l = 16 * d * (.6 + .5 * r); c.moveTo(x, y); c.lineTo(x + l * lean, y + l); } c.stroke(); if (S.playing && !still) dirty = true; }
