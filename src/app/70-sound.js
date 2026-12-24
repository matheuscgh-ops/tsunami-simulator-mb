// how threatening the water is right now, 0 to 1: drives the sound and the shaking
let roarV = 0; function roar() { if (!res || !frames) return 0; const x0 = humanAt(S.k), k = Math.min(N, Math.floor(S.k)); let best = 0; for (let i = cellOf(x0); i < n && km[i] < x0 + 15; i++) { const o = k * n + i, h = frames[o]; if (h < .3) continue; const u = fx ? Math.abs(fx.vel[o] / 80) : 0; best = Math.max(best, clampN(u / 9, 0, 1) * clampN(h / 14, .12, 1) * Math.exp(-Math.max(0, km[i] - x0) / 1.3)); } if (HUM.veh === 'train' && bore && inTunnel(eyeKm())) best = boreAt(bore.L) > 3 ? clampN(boreAt(bore.V) / 45, 0, 1) * Math.exp(-Math.max(0, boreFront() - eyeKm()) / .8) : 0; roarV += (best - roarV) * .06; return roarV; }
// what the ears get: the stage makes the sound, this file tells it what is going on
let snd = null, sndOn = false;
function sound(on) {
  sndOn = on; try {
    // iPhones silence web audio with the ring switch unless the page says it is there to play
    if (on && navigator.audioSession) navigator.audioSession.type = 'playback';
    if (on && !snd) snd = new SoundStage(new (window.AudioContext || window.webkitAudioContext)());
    if (snd) { if (on) snd.A.resume(); else { snd.hush(); snd.A.suspend(); } }
  } catch { snd = null; } }
// a call, a lock or another app can stop the audio: the next touch, or coming back to the page, starts it again
for (const e of ['pointerdown', 'keydown', 'pageshow']) addEventListener(e, () => { if (sndOn && snd && snd.A.state !== 'running') snd.A.resume(); }, true);
document.addEventListener('visibilitychange', () => { if (snd && sndOn) document.hidden ? snd.A.suspend() : snd.A.resume(); });
// how much of the wave is heard, 0 to 1. It starts as a far rumble some kilometres away; roar() is the part that shakes the ground
const heardWave = () => { const g = waveGap(); return Math.min(1, Math.max(roarV * 1.25, !g || g.d > 9000 ? 0 : .34 * Math.exp(-Math.max(0, g.d) / 2400) * clampN(crestNow() / 6, .25, 1))); };
const crestNow = () => { const f = frontKm(S.k); return f == null ? 0 : depthAt(Math.min(N, S.k), f + .3); };
// wind of the wave where you are, 0 to 1 (1 is hurricane force and beyond)
const galeNow = (fl, x) => { if (HUM.veh === 'train' && portalKm != null && inTunnel(x)) return 0; const a = fl?.gust || waveAir(x, lin(x) + 2); return clampN(Math.hypot(a.mu ?? a.u, a.mw ?? a.w) / 45, 0, 1); };
function soundState() {
  const k = clampN(Math.floor(S.k), 0, N - 1), run = HUM.runK != null && S.k >= HUM.runK, gone = HUM.caught != null && S.k >= HUM.caught, x = humanAt(S.k), tr = HUM.veh === 'train', fl = plane() ? FL : null;
  const v = fl ? (fl.ias || fl.v || 0) * 3.6 : tr && HUM.spd && run && !gone ? HUM.spd[k] + (HUM.spd[k + 1] - HUM.spd[k]) * clampN(S.k - k, 0, 1) : HUM.bk && run && !gone ? HUM.bk.v[k] * 3.6 : 0;
  return { veh: plane() ? 'plane' : !tr ? HUM.bike ? 'bike' : 'foot' : isCar() ? 'car' : 'train', kind: tr ? HUM.train : fl ? HUM.air : '', gale: galeNow(fl, x), v, a: tr && HUM.spd && run && !gone ? (HUM.spd[k + 1] - HUM.spd[k]) / FRAME : 0, buzz: !!(HUM.power?.fails && bore && boreAt(bore.L) > 1 && tr && inTunnel(x) && Math.abs(x - boreFront()) < 1.2), max: tr ? TR().max : 200, pace: climbing() ? 9 : HUM.pace, watts: HUM.watts, tired: HUM.bk ? 1 - HUM.bk.w[k] / BIKE.w : 0, moving: run && !gone && (!upNow() || climbing()) && !(HUM.endK != null && S.k >= HUM.endK),
    tunnel: tr && portalKm != null && inTunnel(x), water: heardWave(), surf: Math.exp(Math.min(0, x) * 2.5), rain: tr && portalKm != null && inTunnel(x) ? 0 : rainLevel(), thr: fl ? fl.thr : 0, air: !!fl?.air, stall: !!fl?.air && fl.v < (fl.vst || 0) * 1.09, under: !plane() && (run ? gone : HUM.idle != null && S.k >= HUM.idle) };
}
function thunder() { if (snd && snd.A.state === 'running') snd.thunder(); }
function soundTick() { if (!snd || snd.A.state !== 'running') return; if (HUM.phase !== 'run' || !S.playing || !res) { snd.hush(); return; } snd.update(soundState()); }
const shp = new Float32Array(160 * 8 * 4); 
