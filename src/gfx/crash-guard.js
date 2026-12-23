/**
 * Remembers, across page loads, that a graphics program was being started when the page died.
 * If the note is still there on the next visit, the picture starts one step lighter instead of dying again.
 * Levels: 0 full, 1 light, 2 no first-person picture, 3 no WebGL.
 */
class CrashGuard {
  static KEY = 'tsunami.gpu';
  constructor(store, now = () => Date.now()) {
    this.store = store; this.now = now; this.pending = new Set(); this.recovered = false;
    const d = this.read(); const fresh = d.level && now() - d.at < 7 * 864e5; this.level = fresh ? d.level : 0; this.since = fresh ? d.at : now();
    if (d.pending?.length) { this.level = d.pending.includes('cut') ? 3 : Math.min(2, this.level + 1); this.recovered = true; this.since = now(); this.write(); }
  }
  read() { try { return JSON.parse(this.store.getItem(CrashGuard.KEY)) || {}; } catch { return {}; } }
  write() { try { this.store.setItem(CrashGuard.KEY, JSON.stringify({ level: this.level, at: this.since, pending: [...this.pending] })); } catch { /* storage refused: nothing to remember */ } }
  arm(key) { if (this.pending.has(key)) return; this.pending.add(key); this.write(); }
  disarm(key) { if (this.pending.delete(key)) this.write(); }
  /** The page is closing on purpose. */
  release() { if (this.pending.size) { this.pending.clear(); this.write(); } }
  setLevel(n) { this.level = n; this.since = this.now(); this.write(); }
}
