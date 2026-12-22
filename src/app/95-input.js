// picture: drag to move, pinch or wheel to zoom, tap to read a point
const pts = new Map(); let grab = null;
cv.onpointerdown = e => { pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); try { cv.setPointerCapture(e.pointerId); } catch {} grab = { x: e.offsetX, y: e.offsetY, moved: false }; if (e.pointerType !== 'mouse') { hover = e.offsetX; dirty = true; } };
cv.onpointermove = e => {
  const p = pts.get(e.pointerId), x1 = e.offsetX, y1 = e.offsetY; if (!p) { hover = x1; dirty = true; return; }
  if (pts.size === 2) { const o = [...pts.entries()].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(x1 - o.x, y1 - o.y), mx = (x1 + o.x) / 2, my = (y1 + o.y) / 2; hover = null; S.follow = false; if (d0 > 8 && d1 > 8) zoomAt(d0 / d1, mx, my, true); pan((x1 - p.x) / 2, (y1 - p.y) / 2); grab = { moved: true }; }
  else if (grab?.moved || Math.abs(x1 - grab.x) > 7 || ((S.free || HUM.on) && Math.abs(y1 - grab.y) > 7)) { grab.moved = true; hover = null; S.follow = false; pan(x1 - p.x, S.free || HUM.on ? y1 - p.y : 0); }
  p.x = x1; p.y = y1;
};
const pan = (dx, dy) => { if (HUM.on) { if (HUM.view === 'pov') { HUM.yaw = clampN(HUM.yaw - dx / W * 1.3, -1, 1); HUM.pit = clampN(HUM.pit + dy / Hh * .9, -.35, .6); } return; } const c = S.free ? freeBox() : cam, f = toFree(c); setFree({ cx: f.cx - dx / W * (c.b - c.a), cy: f.cy + dy / (Hh - PAD) * (c.hi - c.lo) }, true); };
cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); if (grab?.moved) { if (e.pointerType !== 'mouse') hover = null; if (!pts.size) findArrival(); } dirty = true; };
cv.onpointerleave = e => { if (e.pointerType === 'mouse') hover = null; dirty = true; };
let wheelEnd; cv.addEventListener('wheel', e => { if (!S.free && !e.ctrlKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) return; e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { S.follow = false; pan(-e.deltaX, 0); } else zoomAt(Math.exp(clampN(e.deltaY, -60, 60) * .006), e.offsetX, Math.max(PAD, e.offsetY), true); clearTimeout(wheelEnd); wheelEnd = setTimeout(findArrival, 250); }, { passive: false });
cv.ondblclick = e => { zoomAt(.5, e.offsetX, Math.max(PAD, e.offsetY)); findArrival(); };
const ICON = { Pausar: `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.500z"/></svg>`, Tocar: `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>`, Repetir: `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 5V1.500L6.500 6.500 12 11.500V8a5 5 0 1 1-5 5H4a8 8 0 1 0 8-8z"/></svg>` };
let pace = 30; const auto = dt => { const max = (range[1] - arrive) / 16, want = Math.min(max, Math.max(3, 26 / Math.max(.01, act))); pace += (want - pace) * Math.min(1, dt * 3); return pace; };
let last = 0, dirty = true, seen = true;
const eye = new IntersectionObserver(q => seen = q[q.length - 1].isIntersecting); eye.observe($('stage'));
