/**
 * Decides how many pixels to draw, from how long the last frames took.
 * Starts small, so that a slow graphics card is never handed a frame it cannot finish, and grows while frames stay smooth.
 * Pure logic: no canvas and no clock of its own.
 */
class FrameGovernor {
  constructor({ start = 5e5, min = 1.2e5, max = 2.4e6, goal = 1000 / 60 } = {}) {
    Object.assign(this, { min, max, goal, start });
    this.reset();
  }
  reset(budget = this.start) {
    this.budget = Math.min(this.max, Math.max(this.min, budget));
    this.ceiling = this.max; this.mean = null; this.count = 0; this.trial = null; this.calm = 0;
  }
  /** ms: time since the previous frame. Returns true when the budget changed. */
  sample(ms) {
    if (!(ms > 0)) return false;
    if (ms > 1500) return false; // the tab was asleep
    this.mean = this.mean == null ? ms : this.mean + (ms - this.mean) * .18;
    if (++this.count < (ms > 90 ? 3 : 12)) return false;
    this.calm++;
    if (this.mean > this.goal * 1.5 && this.budget > this.min) return this.shrink();
    if (this.mean < this.goal * 1.18 && this.budget < this.ceiling) return this.grow();
    if (this.calm > 90 && this.trial) this.trial = null; // the last change has proved itself
    if (this.calm > 1500) { this.ceiling = this.max; this.calm = 0; } // try again now and then: the phone may have cooled down
    return false;
  }
  shrink() {
    const t = this.trial;
    if (t?.dir < 0 && this.mean > t.mean * .93 && t.mean < 45) { // fewer pixels changed nothing: the screen itself runs at this pace
      this.goal = this.mean * 1.02; return this.set(t.budget, null);
    }
    if (t?.dir > 0) this.ceiling = this.budget * .9;
    const k = Math.max(.35, Math.min(.85, this.goal / this.mean * 1.1));
    return this.set(this.budget * k, { dir: -1, mean: this.mean, budget: this.budget });
  }
  grow() { return this.set(Math.min(this.budget * 1.35, this.ceiling), { dir: 1, mean: this.mean, budget: this.budget }); }
  set(b, trial) { const was = this.budget; this.budget = Math.min(this.max, Math.max(this.min, b)); this.trial = trial; this.count = 0; this.calm = 0; this.mean = null; return this.budget !== was; }
  /** Size in pixels for an area of w x h points, never sharper than cap pixels per point. */
  size(w, h, cap) { const s = Math.min(cap, Math.sqrt(this.budget / Math.max(1, w * h))); return { w: Math.max(2, Math.round(w * s)), h: Math.max(2, Math.round(h * s)), scale: s }; }
  /** A slow frame is sent to the card in pieces, because systems restart a card that stays busy too long on one order. */
  get strips() { const m = this.mean ?? 0; return m > 220 ? 8 : m > 90 ? 4 : m > 45 ? 2 : 1; }
}
