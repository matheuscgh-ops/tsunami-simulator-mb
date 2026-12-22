// --- computation: in a worker, or in slices on the main thread if workers are refused
function compute() {
  const id = ++job, watch = { gate: site.gate, stops: site.stops.map(q => q[0]) }, quake = S.mode === 'quake' ? { ...S.q } : null;
  // back to t = 0 with the sea as it stands right after the source acts
  z.set(z0); fault = quake ? applyQuake(grid, quake) : null; if (!quake) delete grid.z0; if (worker) { worker.terminate(); worker = null; }
  const buf = new Float32Array((N + 1) * n); for (let i = 0; i < n; i++) buf[i] = Math.max(0, -(quake ? grid.z0 : z0)[i]);
  res = null; HUM.runK = null; done = 0; frames = buf; fx = null; S.k = 0; S.playing = !still; dirty = true; for (const i of ['rB', 'rR', 'rK', 'rS']) $(i).textContent = '–'; shown = $('verdict').textContent = 'Calculando a onda…';
  const wave = quake ? { H: 0, T: 1 } : { H: S.H, T: S.T * 60 };
  drawStops();
  const finish = r => { if (id !== job) return; frames = buf; fx = lfx; res = r; done = N; setRange(); if (HUM.on) humanGo(); report(); };
  let lfx; const local = () => { lfx = makeFx(grid, N); grid.cover = landCover(grid, site); grid.side = site.side; const { r, go } = runScenario(grid, wave, HOURS, (k, h, q) => { buf.set(h, k * n); lfx.add(k, h, q); }, watch), it = go();
    (function slice() { if (id !== job) return; const t = performance.now(); let d; do d = it.next(); while (!d.done && performance.now() - t < 30); if (d.done) return finish(r); progress(d.value); setTimeout(slice, 0); })(); };
  const progress = k => { if (id === job) shown = $('verdict').textContent = `Calculando a onda… ${Math.round(k / N * 100)}%`; };
  try {
    const src = `const G=9.81,FRAME=${FRAME};${makeGrid}${landCover}${dragOf}const besideRiver=${besideRiver};${valleyFlow}${makeSide}${makeSolver}${quakeFault}${applyQuake}${runScenario}${makeFx}
onmessage=({data:{p,wave,hours,quake,watch,cover}})=>{const g=makeGrid(p);g.cover=landCover(g,cover);g.side=cover.side;if(quake)applyQuake(g,quake);const N=hours*3600/FRAME,buf=new Float32Array((N+1)*g.n),f=makeFx(g,N);const{r,go}=runScenario(g,wave,hours,(k,h,q)=>{buf.set(h,k*g.n);f.add(k,h,q);if(k%120===0)postMessage({k})},watch);for(const _ of go());const{vel,foam,mud}=f;postMessage({r,buf,vel,foam,mud},[buf.buffer,vel.buffer,foam.buffer,mud.buffer])}`;
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); const w = worker = new Worker(url);
    w.onmessage = ({ data: d }) => { if (id !== job) return; if (d.r) { d.buf.set(buf.subarray(0, n)); frames = d.buf; fx = d; res = d.r; done = N; setRange(); if (HUM.on) humanGo(); report(); w.terminate(); } else progress(d.k); };
    w.onerror = e => { e.preventDefault(); w.terminate(); if (id === job) local(); };
    w.postMessage({ p: PROFILE, wave, hours: HOURS, quake, watch, cover: { towns: site.towns, veg: site.veg, tree: site.tree, side: site.side, rivers: site.rivers } });
  } catch { local(); }
}
// One timeline per scenario, whatever the view: it starts at t = 0 and ends 30 min after the peak.
function setRange() {
  peakSea = 0; for (let i = 0; i < n; i++) if (x[i] > 20000) peakSea = Math.max(peakSea, res.top[i]);
  range = [0, Math.min(N, (res.tPeak || 2 * 60 * FPM) + 30 * FPM)]; $('scrub').max = range[1]; findArrival();
  if (still) { S.k = res.tPeak; S.playing = false; }
}
// first moment when the current view shows something moving; playback runs fast until then
function findArrival() {
  arrive = 0; if (!res || S.follow) return; const v = target(), tol = (v.hi - v.lo) * .012; let a = 0, b = n - 1; while (km[a] < v.a) a++; while (km[b] > v.b) b--;
  for (let k = 0; k < range[1]; k += FPM / 2) for (let i = a; i <= b; i += 2) if (Math.abs(frames[k * n + i] - frames[i]) > tol) { arrive = Math.max(0, k - 2 * FPM); return; }
}
let shown = '';
let sayKey = '', sayT = 0;
const say = t => { if (t === shown) return; shown = t; const v = $('verdict'), key = t.replace(/[\d.,]+/g, '').replace(/(Você correu| m| km| atrás| rodados).*/, '$1').split(':')[0]; if (key !== sayKey) { sayKey = key; v.textContent = t; v.classList.add('pop'); clearTimeout(sayT); sayT = setTimeout(() => v.classList.remove('pop'), 4200); } else if (!v.classList.contains('pop') || !document.body.classList.contains('running')) v.textContent = t; };
function status() {
  if (!res) return; if (HUM.on) return say(humanText()); if (S.k >= res.tPeak || !res.tPeak) return say(S.k >= res.tPeak ? final : final);
  const k = Math.floor(S.k), o = k * n, tol = Math.max(.1, peakSea * .08); if (k < FPM && fault) return say(`Terremoto. O fundo do mar sobe ${nf(fault.up, 1)} m e empurra a água.`);
  let f = -1; for (let i = 0; i < n; i++) if (x[i] > 0 && Math.abs(frames[o + i] - frames[i]) > tol) { f = km[i]; break; }
  say(res.runK[k] > .5 ? `A água entra em terra e já chegou a ${nf(res.runK[k], res.runK[k] < 10 ? 1 : 0)} m de altitude.` : f < 0 ? 'A onda está vindo do alto-mar.' : f < 5 ? `A onda está chegando à praia de ${site.beach}.` : `A frente da onda está a ${Math.round(f / 5) * 5} km da praia.`);
}
let final = '';
function report() {
  const r = res, c = r.stops[site.cityStop];
  $('rB').textContent = nf(r.beach, r.beach < 10 ? 1 : 0) + ' m'; $('rR').textContent = nf(r.run, r.run < 10 ? 1 : 0) + ' m'; $('rK').textContent = nf(r.reach, r.reach < 20 ? 1 : 0) + ' km'; $('rS').textContent = c.t ? (c.water ? '+' : '') + nf(c.d, c.d < 10 ? 1 : 0) + ' m' : c.water ? 'não muda' : 'nenhuma';
  final = site.verdict(r); drawStops();
  status();
}
