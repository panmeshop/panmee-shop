/** Request-count progress: 100 is reserved for confirmed completion. */
export class SectionLoadingProgress {
  private started = 0;
  private finished = 0;
  private displayed = 1;
  failed = false;

  get pending() { return this.started - this.finished; }
  get percent() { return this.displayed; }

  begin() {
    this.started += 1;
  }

  settle(ok: boolean) {
    this.finished += 1;
    if (!ok) this.failed = true;
    this.displayed = Math.max(this.displayed, Math.min(99, Math.floor(this.finished / this.started * 100)));
  }

  complete() {
    if (this.pending > 0 || this.failed) return false;
    this.displayed = 100;
    return true;
  }
}