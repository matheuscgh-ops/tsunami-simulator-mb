function loadSite(i) {
  i0Sea = null; portalKm = null; tubes = []; site = SITES[i]; S.site = i; HUM.orbit = i ? 0 : AC().orbit; PROFILE = site.profile; grid = makeGrid(PROFILE); ({ x, z, n } = grid); km = x.map(v => v / 1000); z0 = z.slice(); ({ presets: PRESETS, views: VIEWS, marks: MARKS } = site); cam = null; res = null; HUM.runK = null;
  $('ttl').textContent = HUM.on ? 'Fuja da onda' : site.title; $('sites').innerHTML = SITES.map((q, j) => `<button data-i="${j}" aria-pressed="${j === i}">${q.name}</button>`).join('');
  $('lB').textContent = `Nível na praia de ${site.beach}`; $('lS').textContent = site.city; $('nWave').textContent = site.note; $('Qx').max = site.maxQ; S.q.dist = Math.min(S.q.dist, site.maxQ);
  const c = site.cmp; $('cT').textContent = c.title; $('cA').textContent = c.axis; $('cP').textContent = c.text;
  $('views').innerHTML = VIEWS.map((v, i) => `<button data-i="${i}">${v.name}</button>`).join('');
  $('presets').innerHTML = PRESETS.map((p, i) => `<button data-i="${i}">${p.name}<small>${p.sub}</small></button>`).join('');
  $('rows').innerHTML = c.rows.map(([t, v]) => { const w = v / c.max * 100; return `<div class="row"><span>${t}</span><div class="track"><div class="bar" style="width:${w}%"></div><i style="left:${c.line / c.max * 100}%"></i><b style="${w > 45 ? `right:${100 - w}%;color:#06303c` : `left:${w}%`}">${nf(v)} ${c.unit}</b></div></div>`; }).join('');
  drawStops();
}
function drawStops() { $('stops').innerHTML = site.stops.map(([, t], j) => { const w = res?.stops[j]; return `<div class="stop"><span>${t}</span><b>${!w ? '–' : w.t ? dep(w.d, w.water) : w.water ? 'não muda' : 'seco'}</b><span>${w?.t ? nf(w.t / FPM) + ' min' : ''}</span></div>`; }).join(''); }

function syncUI() {
  $('H').value = fromH(S.H); $('T').value = S.T; $('oH').textContent = nf(S.H, 1) + ' m'; $('oT').textContent = S.T + ' min';
  document.querySelectorAll('#views button').forEach((b, i) => b.setAttribute('aria-pressed', !S.free && i === S.view));
  document.querySelectorAll('#presets button').forEach((b, i) => { const p = PRESETS[i]; b.setAttribute('aria-pressed', p.q ? S.mode === 'quake' && ['dist', 'depth', 'M'].every(k => p.q[k] === S.q[k]) : S.mode === 'wave' && p.H === S.H && p.T === S.T); });
  document.querySelectorAll('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === S.mode)); $('speed').value = S.speed; $('fQuake').hidden = S.mode !== 'quake'; $('fWave').hidden = S.mode === 'quake'; syncZoom(); syncQuake();
}
// --- earthquake panel: true-scale crustal section
const xs = $('xs'), xsBox = { a: -60, b: 300 };
function syncQuake() {
  const q = S.q, f = quakeFault(q); $('Qx').value = q.dist; $('Qd').value = q.depth; $('Qm').value = q.M; $('oX').textContent = q.dist + ' km'; $('oD').textContent = q.depth + ' km'; $('oM').textContent = q.M.toFixed(1).replace('.', ',');
  const w = xs.clientWidth; if (!w) return; const k = w / (xsBox.b - xsBox.a), X = v => (v - xsBox.a) * k, y0 = 46, Y = d => y0 + d * k, hx = X(q.dist), hy = Y(q.depth), H = Math.max(170, Math.round(Y(98))); xs.style.height = H + 'px'; xs.setAttribute('viewBox', `0 0 ${w} ${H}`);
  const right = hx > w * .55, star = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 5 : 12; return `${hx + R * Math.cos(a)},${hy + R * Math.sin(a)}`; }).join(' ');
  xs.innerHTML = `<rect width="${w}" height="${y0}" fill="#9fd0de"/><rect x="${X(0)}" y="${y0 - 2}" width="${w}" height="5" fill="#1f8ea6"/><rect y="${y0 - 5}" width="${X(0)}" height="6" fill="#1f6b43"/>
<line x1="${X(f.x1)}" y1="${Y(f.d1)}" x2="${X(f.x2)}" y2="${Y(f.d2)}" stroke="#ff9a5c" stroke-width="5" stroke-linecap="round"/>
<line x1="${hx}" x2="${hx}" y1="${y0}" y2="${hy}" stroke="#fdeee0" stroke-width="1.5" stroke-dasharray="4 4"/>
<line x1="${X(0)}" x2="${hx}" y1="${y0 - 12}" y2="${y0 - 12}" stroke="#0a3440" stroke-width="1.5"/><circle cx="${X(0)}" cy="${y0 - 12}" r="3" fill="#0a3440"/><circle cx="${hx}" cy="${y0 - 12}" r="4" fill="#b3261e"/>
<text x="${X(0) - 4}" y="${y0 - 20}" text-anchor="end" style="fill:#0a3440">Praia</text><text x="${Math.min(Math.max(hx, X(0) + 45), w - 80)}" y="${y0 - 20}" text-anchor="${right ? 'end' : 'start'}" style="fill:#0a3440">Epicentro, ${q.dist} km</text>
<polygon points="${star}" fill="#fff" stroke="#b3261e" stroke-width="2"/><text x="${hx + (right ? -17 : 17)}" y="${Math.min(H - 8, hy + (q.depth < 14 ? 20 : 5))}" text-anchor="${right ? 'end' : 'start'}" style="paint-order:stroke;stroke:#38160f;stroke-width:4px">Hipocentro, ${q.depth} km</text>`;
  const def = quakeShift(); $('qInfo').textContent = `Falha de ${nf(f.L)} km por ${nf(f.W)} km, com ${nf(f.slip, 1)} m de escorregamento médio. O fundo do mar sobe até ${nf(def.up, 1)} m e afunda até ${nf(-def.down, 1)} m.` + (q.M > 9.5 ? ' Magnitude hipotética: o maior terremoto já medido foi 9,5, no Chile, em 1960.' : '');
}
const quakeShift = () => applyQuake({ x, n, z: new Float64Array(n) }, S.q);
const xsResize = new ResizeObserver(() => syncQuake()); xsResize.observe($('panel'));
const dragQ = e => { const b = xs.getBoundingClientRect(), k = b.width / (xsBox.b - xsBox.a); S.q = { ...S.q, dist: Math.min(site.maxQ, Math.max(5, Math.round(((e.clientX - b.left) / k + xsBox.a) / 5) * 5)), depth: Math.min(80, Math.max(5, Math.round((e.clientY - b.top - 46) / k))) }; later(); };
xs.onpointerdown = e => { xs.setPointerCapture(e.pointerId); dragQ(e); }; xs.onpointermove = e => { if (xs.hasPointerCapture(e.pointerId)) dragQ(e); };
