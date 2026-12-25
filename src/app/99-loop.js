// one failure in a frame must not stop the next ones
function tick(t) { requestAnimationFrame(tick); if (OceanCity.isOpen()) return; try { frame(t); fails = 0; } catch (e) { if (!fails++) console.error(e); if (fails === 60 && guard.level < 2) { light = true; guard.setLevel(guard.level + 1); setGfxUi(); } } }
let wasPov = false, fails = 0, drawn = { t: 0, kind: '', steady: false }, noteEnd = 0;
const note = (s, ms = 5000) => { const e = $('gpuNote'); if (e.textContent !== s) e.textContent = s; e.hidden = !s; noteEnd = s ? performance.now() + ms : 0; };
// asks for the programs this map and vehicle will need before they are needed
// Frente and Trás after the safe mode turned first person off: the player wants it, so try again with the light picture
function wantView() { if (guard.level < 2) return; light = true; R3.retry(); setGfxUi(); dirty = true; note('A imagem em 3D estava desligada depois de uma queda. Estou tentando de novo, na versão leve.', 6000); }
function warm(t) {
  R3.update(); const now = R3.ready('cut') ? R3 : null; if (now !== GL) { GL = now; dirty = true; $('gl').style.visibility = GL ? '' : 'hidden'; } if (!GL) return;
  if (guard.level < 2 && (HUM.on || t > 2500 && R3.store.parallel)) { R3.ask(viewKeys()); if (HUM.on && HUM.veh === 'train' && !site.flat) R3.request('tunnel'); }
  const need = inBoreView() ? 'tunnel' : viewNow(), wait = HUM.on && HUM.view === 'pov' && frames && !swept() && guard.level < 2 && !R3.ready(need);
  if (wait && noteEnd - performance.now() > 500) { /* a longer notice is being read */ } else if (wait) note(R3.failed(need) ? 'A imagem em primeira pessoa não abriu neste aparelho. O jogo segue de lado.' : 'Preparando a imagem em 3D…', 400); else if (noteEnd && performance.now() > noteEnd) note('');
}
function paint(t, dt) {
  const kind = povOn() ? inBoreView() ? 'tunnel' : 'view' : 'cut', calm = HUM.on ? HUM.phase === 'menu' : !S.playing;
  if (calm && t - drawn.t < 30) return; // nothing is moving fast: half the frames are enough
  const tm = still ? 3 : (t / 1000) % 600; if (kind === 'tunnel') drawTunnelGL(tm); else if (kind === 'view') drawPov(tm); else { drawWater(tm, dt); if (HUM.on) { roar(); soundTick(); } }
  { const ms = t - drawn.t; if (drawn.steady && drawn.kind === kind && (!calm || ms > 55)) R3.pace(kind, ms); } drawn = { t, kind, steady: true };
}
function frame(t) {
  const dt = Math.min(HUM.on ? .4 : .1, (t - last) / 1000); last = t; warm(t);
  if (frames && res && S.playing) { const fast = S.k < arrive && !HUM.on; if (plane() && HUM.phase === 'run') flyStep(dt * HUM.rate); S.k += dt * (HUM.on ? gamePace() : S.speed ? S.speed / FRAME : fast ? Math.max(arrive / 3, FPM) : auto(dt)); if (S.k >= LIM()) { S.k = LIM(); S.playing = false; } dirty = true; }
  if (HUM.on && HUM.phase === 'run') { climbStep(); shelterUI(); } wreckStep(dt); if (!WR) wreckLook(); roundOver(); seeUI(); airStep(dt);
  // camera glides between views; the clock is not touched
  if (HUM.on && !W) { /* the page has not been laid out yet */ }
  else if (WR && HUM.phase === 'run') { const w = WR.kind === 'train' ? clampN(W / 5400, .072, .2) : WR.kind === 'plane' ? clampN(W / 6500 * Math.max(.7, AC().L / 16), .04, .3) : WR.kind === 'car' ? clampN(W / 22000, .0177, .05) : clampN(W / 36000, .0108, .03), span = (Hh - PAD) * w * 1000 / W; S.free = { cx: WR.focus.x / 1000, w, ex: 1, cy: WR.focus.y + span * .02 - BI / 2 * w * 1000 / W }; cam = freeBox(); if (S.playing) dirty = true; } else if (plane()) { const h = FL ? FL.h : lin(START), q = humanAt(S.k), w = clampN(Math.max(W / 3600, (h - lin(q)) * .0019), .1, 4), mp = w * 1000 / W; S.free = { cx: q - w * .06, w, ex: 1, cy: h + (FL && FL.air ? 0 : 6) - (BI + 120) / 2 * mp }; cam = freeBox(); if (S.playing) dirty = true; }
  else if (HUM.on && HUM.watch && !povOn() && seaFront() != null) { let q = frontSmooth() ?? seaFront(); for (let i = 0; i < 80 && depthAt(Math.floor(S.k), q) < 1.5; i++) q += .05; const w = clampN(W / 5200, .07, .2), span = (Hh - PAD) * w * 1000 / W; S.free = { cx: q, w, ex: 1, cy: waterTop(q) + span * .06 - BI / 2 * w * 1000 / W }; cam = freeBox(); if (S.playing) dirty = true; }
  else if (HUM.on) { const q = humanAt(S.k), tr = HUM.veh === 'train', w = tr ? isCar() ? clampN(W / 13000, .028, .07) : clampN(W / 5600, .07, .2) : swept() ? clampN(W / 9000, .045, .1) : upNow() ? clampN(W / 22000, .018, .05) : clampN(W / 15000, .026, .06), span = (Hh - PAD) * w * 1000 / W; S.free = { cx: q + (upNow() ? HUM.up.x / 1000 * (HUM.up.s.half > 9.5 ? 1 : .4) : w * (tr ? .30 : .14)), w, ex: 1, cy: tr ? railZ(q) + span * .02 : swept() ? waterTop(q) - span * .05 : seenFoot(q) + span * (upNow() ? .04 : .18) }; S.free.cy -= BI / 2 * w * 1000 / W; cam = freeBox(); if (S.playing) dirty = true; }
  if (S.follow && S.free && res) { const q = frontKm(Math.floor(S.k)); if (q != null) { const f = S.free, o = Math.floor(S.k) * n; let i = 0; while (i < n - 2 && km[i + 1] < q) i++; let top = z[i]; for (let j = i; j < n && km[j] < q + f.w * .3; j++) if (frames[o + j] > .2) top = Math.max(top, z[j] + frames[o + j]);
    const e = 1 - Math.exp(-dt * 3), h = freeBox(), cy = (z[i] + top) / 2 + (h.hi - h.lo) * .08; f.cx = clampN(f.cx + (q + f.w * .12 - f.cx) * e, km[0] + f.w / 2, km[n - 1] - f.w / 2); f.cy += (cy - f.cy) * e; } }
  const g = target(); if (!cam || still) cam = g; else { const e = 1 - Math.exp(-dt * 9); for (const k of ['a', 'b', 'lo', 'hi']) { const d = g[k] - cam[k]; if (Math.abs(d) > (g.hi - g.lo) * 1e-4) { cam[k] += d * e; dirty = true; } else cam[k] = g[k]; } }
  if (povOn() !== wasPov) { wasPov = !wasPov; dirty = true; } // the view became ready while paused: the drawing over it has to change too
  if (dirty) { dirty = false; if (povOn()) drawPovText(); else draw(); drawMap(); status(); $('scrub').value = S.k; const m = Math.floor(S.k * FRAME), two = v => String(v).padStart(2, '0'); $('clock').textContent = `${Math.floor(m / 3600)}:${two(Math.floor(m / 60) % 60)}:${two(m % 60)}`; $('skip').hidden = !(S.speed && res && S.k < skipTo() - FPM / 2); { const st = S.playing ? 'Pausar' : S.k >= range[1] ? 'Repetir' : 'Tocar'; if ($('pp').ariaLabel !== st || !$('pp').firstChild) { $('pp').ariaLabel = st; $('pp').innerHTML = ICON[st]; } }; }
  if (seen && GL) paint(t, dt);
}
const size = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; Hh = cv.clientHeight; cv.width = W * d; cv.height = Hh * d; c.setTransform(d, 0, 0, d, 0, 0); dirty = true; if (n) { cam = null; if (HUM.on) S.free = null; syncZoom(); } draw(); }); size.observe(cv);
document.fonts?.ready.then(() => dirty = true);
$('pp').onclick = () => { if (!S.playing && S.k >= range[1]) S.k = range[0]; S.playing = !S.playing; dirty = true; };
$('scrub').oninput = e => { S.k = +e.target.value; S.playing = false; dirty = true; };
$('views').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i == null) return; if (HUM.on) setHuman(false); S.view = +b.dataset.i; S.picked = true; S.free = null; S.follow = false; cv.style.touchAction = ''; syncUI(); findArrival(); dirty = true; };
const usePreset = p => { if (p.q) { S.mode = 'quake'; S.q = { ...p.q }; } else { S.mode = 'wave'; S.H = p.H; S.T = p.T; } };
$('presets').onclick = e => { const b = e.target.closest('button'); if (!b) return; const p = PRESETS[b.dataset.i]; usePreset(p); if (!S.picked) S.view = p.view; syncUI(); compute(); };
let wait; function later() { syncUI(); clearTimeout(wait); wait = setTimeout(compute, 300); }
$('H').oninput = $('T').oninput = () => { S.H = toH(+$('H').value); S.T = +$('T').value; later(); };
$('Qx').oninput = $('Qd').oninput = $('Qm').oninput = () => { S.q = { dist: +$('Qx').value, depth: +$('Qd').value, M: +$('Qm').value }; later(); };
$('speed').onchange = e => { S.speed = +e.target.value; if (S.k < range[1]) S.playing = true; dirty = true; };
$('skip').onclick = () => { S.k = skipTo(); S.playing = true; dirty = true; };
const skipTo = () => HUM.on ? Math.max(0, (HUM.arr ?? 0) - 60 / FRAME) : arrive;
$('grow').onclick = () => document.body.classList.toggle('big');
const openTab = t => { document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); for (const k of ['wave', 'cam', 'res', 'about']) $('p-' + k).hidden = k !== t; S.tab = t; dirty = true; };
$('tabs').onclick = e => { const t = e.target.closest('button')?.dataset.t; if (!t) return; openTab(t); syncUI(); const y = $('dock').offsetTop; if (scrollY > y) scrollTo({ top: y }); };
$('sites').onclick = e => { const b = e.target.closest('button'); if (!b || +b.dataset.i === S.site) return; loadSite(+b.dataset.i); S.free = null; S.follow = false; cv.style.touchAction = ''; const p = PRESETS[site.def]; usePreset(p); S.view = p.view; S.picked = false; syncUI(); compute(); if (HUM.on) { HUM.phase = 'menu'; humanUI(); } };
const setHuman = on => { if (on === HUM.on) return; HUM.on = on; S.follow = false; if (on) { HUM.prevSpeed = S.speed; S.speed = 0; HUM.phase = 'menu'; if (res) humanGo(); } else { S.speed = HUM.prevSpeed; S.free = null; cv.style.touchAction = ''; if (res) findArrival(); } if (on) cv.style.touchAction = 'none'; else sound(false); syncUI(); humanUI(); dirty = true; };
$('modes').onclick = e => { const b = e.target.closest('button'); if (!b) return; setHuman(!!+b.dataset.g); scrollTo({ top: 0 }); };
$('gRate').onclick = e => { if (e.target.closest('button')) { HUM.rate = { 1: 5, 5: 20 }[HUM.rate] || 1; humanUI(); $('gRate').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); } };
$('gTrain').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; HUM.train = k; (HUM.pick ??= {})[isCar() ? 'car' : 'train'] = k; if (res) humanGo(); else humanUI(); };
$('gAir').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (!k) return; HUM.air = k; HUM.orbit = S.site ? 0 : AC().orbit; HUM.cmd = AC().cmd[2]; HUM.fm = 'vy'; if (res) humanGo(); else humanUI(); };
$('gVeh').onclick = e => { const v = e.target.closest('button')?.dataset.w; if (!v) return; if (v === 'car' || v === 'train') { if (HUM.pick == null) HUM.pick = {}; HUM.train = HUM.pick[v] || (v === 'car' ? 'hb20' : 'maglev'); } HUM.bike = v === 'bike'; if (HUM.bike) cockpit(COCKPIT_SHADE.dia); HUM.pace0 = null; HUM.veh = v === 'car' ? 'train' : v === 'bike' ? 'foot' : v; if (v !== 'foot') HUM.view = 'pov'; if (res) humanGo(); else humanUI(); };
$('gWave').onchange = e => { const p = PRESETS[e.target.value]; if (!p) return; usePreset(p); syncUI(); compute(); humanUI(); };
$('gLead').oninput = e => { HUM.lead = +e.target.value; $('oL').textContent = HUM.lead + ' min'; $('gSum').textContent = $('gSum').textContent.replace(/\d+ min$/, HUM.lead + ' min'); if (HUM.arr != null) S.k = Math.max(0, HUM.arr - HUM.lead * FPM); dirty = true; };
$('gHelp').onclick = () => { tip = 0; tutorial(); }; $('tutF').onclick = () => { if (tutAt < document.querySelectorAll('.tstep').length - 1) tutStep(tutAt + 1); else $('tut').close(); }; $('tutB').onclick = () => tutStep(tutAt - 1); $('tutX').onclick = () => $('tut').close(); $('tut').onclose = () => learned.set('tutorial'); setInterval(() => { if (HUM.on && HUM.phase === 'run') coach(); }, 500);
$('gSee').onclick = () => seeWater(!HUM.watch); $('gFinish').onclick = () => { if (HUM.done && won()) gameEnd(); };
$('gStop').onclick = () => setStop(!HUM.stop);
for (const i of ['gChange', 'gQuit', 'gAgain']) $(i).addEventListener('click', () => { if (skyPick === 'auto') skyTurn++; });
$('gSky').onchange = e => { skyPick = e.target.value; rainUI(); dirty = true; }; $('gRain').onchange = e => { rainPick = e.target.value; dirty = true; }; const setGfxUi = () => { $('gGfx').value = light ? '0' : '1'; };
$('gGfx').onchange = e => { light = e.target.value !== '1'; guard.setLevel(light ? 1 : 0); if (!R3.gl) R3.start(); R3.gov.view.reset(); dirty = true; };
$('fP').oninput = e => setPace(+e.target.value);
$('hPace').onclick = e => { const p = e.target.closest('button')?.dataset.p; if (!p) return; if (HUM.bike) HUM.watts = +p; else HUM.pace = +p; if (res) humanGo(); else humanUI(); };
$('gView').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; HUM.watch = false; if (v === 'side') HUM.view = v; else { HUM.view = 'pov'; HUM.dir = v === 'front' ? -1 : 1; HUM.yaw = 0; wantView(); } humanUI(); dirty = true; };
$('gStart').onclick = $('gAgain').onclick = () => { if (res) { humanGo(true); sound(!HUM.mute); scrollTo({ top: 0 }); try { document.documentElement.requestFullscreen?.()?.catch(() => {}); } catch {} } };
const leaveFull = () => { try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch {} };
$('gTurn').onclick = () => { HUM.dir *= -1; HUM.yaw = 0; if (HUM.veh !== 'foot') HUM.view = 'pov'; humanUI(); dirty = true; }; $('gSnd').onclick = () => { HUM.mute = !HUM.mute; sound(!HUM.mute); $('gSnd').setAttribute('aria-pressed', !HUM.mute); }; $('gQuit').onclick = $('gChange').onclick = () => { sound(false); leaveFull(); humanGo(); };
$('gUp').onclick = goUp; $('gOcean').onclick = () => { let q = null; OceanCity.open({ on(play, splash) { if (!play && splash && snd?.A.state === 'running') { snd.slosh(1); snd.hush(); q = null; setTimeout(() => { if (OceanCity.resting()) sound(false); }, 1500); } else { q = null; sound(play && !HUM.mute); } }, update(s, shake) { if (!snd || snd.A.state !== 'running') return; snd.update(s); q ??= snd.hiss('quake', snd.brown, ['lowpass', 75]); snd.to(q.g, 2.6 * shake, .5); } }, () => { dirty = true; $('gOcean').focus({ preventScroll: true }); }); };
for (const [id, d] of [['gCu', 1], ['gCd', -1]]) { const b = $(id); b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); b.held = true; climbPress(d); }; b.onpointerup = b.onpointercancel = () => climbRelease(); b.onclick = () => { if (b.held) b.held = false; else { climbPress(d); climbRelease(); } }; b.oncontextmenu = e => e.preventDefault(); }
$('hRun').onclick = () => { if (HUM.runK != null || !res) return; if (plane()) { FL = newFlight(-.02); FL.mode = HUM.fm; FL.cmd = HUM.cmd; FL.thr = HUM.thr; HUM.runK = S.k; S.playing = true; humanUI(); return; } const k = Math.floor(S.k), pl = HUM.veh === 'train' ? trainPlan(k) : footPlan(k, HUM.pos?.[k], null, HUM.bal?.[k]); HUM.runK = k; HUM.bal = pl.bal || null; HUM.bk = pl.bk || null; HUM.pos = pl.pos; HUM.caught = pl.caught; HUM.spd = pl.spd || null; HUM.endK = pl.endK ?? null; S.playing = true; humanUI(); };
$('mode').onclick = e => { const m = e.target.closest('button')?.dataset.m; if (!m || m === S.mode) return; S.mode = m; if (m === 'quake' && !S.free) S.view = 4; syncUI(); compute(); };
function boot(d) { loadSite(SITES[d?.site] ? d.site : 0); setGfxUi(); if (guard.recovered) note(guard.level >= 3 ? 'O navegador fechou da última vez, então usei o desenho simples.' : guard.level === 2 ? 'O navegador fechou duas vezes, então desliguei a imagem em 3D. Toque em Frente para tentar de novo.' : 'O navegador fechou da última vez, então comecei com a imagem leve. Dá para mudar em Céu e qualidade da imagem.', 12000); if (d && d.H) for (const k of ['speed', 'mode', 'H', 'T', 'q', 'view', 'picked', 'free', 'follow']) if (d[k] != null) S[k] = d[k]; openTab(['cam', 'res', 'about'].includes(d?.tab) ? d.tab : 'wave'); if (d?.game !== false) setHuman(true); syncUI(); compute(); humanUI(); requestAnimationFrame(tick); if (HUM.on && !learned.get('tutorial')) tutorial(); }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ game: HUM.on, tab: S.tab, site: S.site, speed: S.speed, mode: S.mode, H: S.H, T: S.T, q: S.q, view: S.view, picked: S.picked, free: HUM.on ? null : S.free, follow: S.follow })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
