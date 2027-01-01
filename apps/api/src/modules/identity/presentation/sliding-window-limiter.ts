export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  tryAcquire(key: string): boolean {
    return this.reserve(key) !== null;
  }

  // Counts one hit and returns a function that takes it back, or null when the limit is reached.
  // Refused attempts are not counted, so a caller regains access as old hits leave the window.
  reserve(key: string): (() => void) | null {
    const now = this.now();
    this.dropExpired(now);
    const recent = this.hits.get(key) ?? [];
    if (recent.length >= this.limit) return null;
    this.hits.set(key, [...recent, now]);
    return () => this.release(key, now);
  }

  private release(key: string, time: number): void {
    const times = this.hits.get(key) ?? [];
    const index = times.indexOf(time);
    if (index >= 0) this.hits.set(key, times.toSpliced(index, 1));
  }

  private dropExpired(now: number): void {
    for (const [key, times] of this.hits) {
      const recent = times.filter((time) => now - time < this.windowMs);
      if (recent.length) this.hits.set(key, recent);
      else this.hits.delete(key);
    }
  }
}
