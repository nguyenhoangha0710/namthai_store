export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  // Refused attempts are not counted, so a caller regains access as old hits leave the window.
  tryAcquire(key: string): boolean {
    const now = this.now();
    this.dropExpired(now);
    const recent = this.hits.get(key) ?? [];
    if (recent.length >= this.limit) return false;
    this.hits.set(key, [...recent, now]);
    return true;
  }

  private dropExpired(now: number): void {
    for (const [key, times] of this.hits) {
      const recent = times.filter((time) => now - time < this.windowMs);
      if (recent.length) this.hits.set(key, recent);
      else this.hits.delete(key);
    }
  }
}
