import { rateLimited } from '../../../http/api-error';
import { InvalidCredentialsError } from '../application/log-in';
import { SlidingWindowLimiter } from './sliding-window-limiter';

const WINDOW_MS = 15 * 60_000;
const FAILURES_PER_EMAIL = 5;
const FAILURES_PER_ADDRESS = 30;

// Limits wrong passwords only (IDN-Q9). Each attempt holds a place while it runs, so sending many
// at once cannot exceed the limit, and gives it back unless the credentials were wrong.
export class LoginAttempts {
  private readonly byEmail: SlidingWindowLimiter;
  private readonly byAddress: SlidingWindowLimiter;

  constructor(now: () => number = Date.now) {
    this.byEmail = new SlidingWindowLimiter(FAILURES_PER_EMAIL, WINDOW_MS, now);
    this.byAddress = new SlidingWindowLimiter(FAILURES_PER_ADDRESS, WINDOW_MS, now);
  }

  async run<T>(address: string, emailKey: string, attempt: () => Promise<T>): Promise<T> {
    const release = this.reserve(address, emailKey);
    try {
      const result = await attempt();
      release();
      return result;
    } catch (error) {
      if (!(error instanceof InvalidCredentialsError)) release();
      throw error;
    }
  }

  private reserve(address: string, emailKey: string): () => void {
    const releaseAddress = this.byAddress.reserve(address);
    if (!releaseAddress) throw rateLimited();
    const releaseEmail = this.byEmail.reserve(emailKey);
    if (!releaseEmail) {
      releaseAddress();
      throw rateLimited();
    }
    return () => {
      releaseAddress();
      releaseEmail();
    };
  }
}
