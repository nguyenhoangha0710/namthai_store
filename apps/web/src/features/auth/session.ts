import { ApiError } from '../../shared/api/errors.ts';
import { request, type RequestOptions } from '../../shared/api/http.ts';
import type { Account, Credentials, Login } from '../../shared/api/schema';

export type SessionState =
  | { readonly status: 'restoring' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'guest' }
  | { readonly status: 'signed-in'; readonly account: Account };

type Access = { readonly token: string; readonly expiresAt: number };

// Says only that this browser has signed in, so guests do not spend refresh attempts.
// It is not a secret. A new value tells the other tabs to read the session again.
const HINT = 'nt-session';
const REFRESH_LOCK = 'nt-session-refresh';
const EARLY_MS = 30_000;

/**
 * Keeps the access token in memory and shares one refresh between all callers.
 * The refresh cookie belongs to the browser. This code never sees it.
 */
class Session {
  private state: SessionState = { status: 'restoring' };
  private access: Access | undefined;
  private refreshing: Promise<void> | undefined;
  private readonly listeners = new Set<() => void>();

  readonly getState = (): SessionState => this.state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Called once when the app starts, and again from the retry button. */
  async restore(): Promise<void> {
    if (localStorage.getItem(HINT) === null) return this.becomeGuest();
    this.publish({ status: 'restoring' });
    try {
      await this.refresh();
    } catch (error) {
      if (this.state.status === 'restoring') {
        this.publish({ status: isSignedOut(error) ? 'guest' : 'unavailable' });
      }
    }
  }

  /** Another tab signed in or out. The browser sends this event to the other tabs only. */
  readonly onStorage = (event: StorageEvent): void => {
    if (event.key !== HINT && event.key !== null) return;
    if (localStorage.getItem(HINT) === null) return this.becomeGuest();
    this.access = undefined;
    void this.restore();
  };

  async signIn(credentials: Credentials): Promise<void> {
    const login = await request<Login>('/sessions', { method: 'POST', body: credentials });
    this.accept(login);
    localStorage.setItem(HINT, crypto.randomUUID());
  }

  async signOut(): Promise<void> {
    try {
      await request('/sessions/current', { method: 'DELETE' });
    } catch (error) {
      // 401 means the session was already over (IDN-Q13).
      if (!isSignedOut(error)) throw error;
    }
    localStorage.removeItem(HINT);
    this.becomeGuest();
  }

  /** A call that needs an account. A 401 was refused before any work, so one repeat is safe. */
  async send<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const owner = this.accountId;
    if (!this.access || this.access.expiresAt - Date.now() < EARLY_MS) await this.refreshFor(owner);
    try {
      return await this.sendOnce<T>(path, options);
    } catch (error) {
      if (!isSignedOut(error)) throw error;
      await this.refreshFor(owner);
      return this.sendOnce<T>(path, options);
    }
  }

  private get accountId(): number | undefined {
    return this.state.status === 'signed-in' ? this.state.account.accountId : undefined;
  }

  // Another tab may have switched accounts. What one person clicked must not run as another.
  private async refreshFor(owner: number | undefined): Promise<void> {
    await this.refresh();
    if (this.accountId !== owner) throw new Error('The account changed during this call');
  }

  private sendOnce<T>(path: string, options: RequestOptions): Promise<T> {
    const headers = { ...options.headers, Authorization: `Bearer ${this.access?.token}` };
    return request<T>(path, { ...options, headers });
  }

  private refresh(): Promise<void> {
    this.refreshing ??= this.rotate().finally(() => {
      this.refreshing = undefined;
    });
    return this.refreshing;
  }

  // Tabs share one cookie. Two refreshes at once would look like a stolen token.
  private async rotate(): Promise<void> {
    try {
      await navigator.locks.request(REFRESH_LOCK, async () => {
        this.accept(await request<Login>('/sessions/refresh', { method: 'POST' }));
      });
    } catch (error) {
      if (isSignedOut(error)) {
        localStorage.removeItem(HINT);
        this.becomeGuest();
      }
      throw error;
    }
  }

  private accept({ account, accessToken, accessExpiresAt }: Login): void {
    this.access = { token: accessToken, expiresAt: Date.parse(accessExpiresAt) };
    if (this.accountId !== account.accountId) this.publish({ status: 'signed-in', account });
  }

  private becomeGuest(): void {
    this.access = undefined;
    if (this.state.status !== 'guest') this.publish({ status: 'guest' });
  }

  private publish(state: SessionState): void {
    this.state = state;
    for (const listener of this.listeners) listener();
  }
}

const isSignedOut = (error: unknown): boolean => error instanceof ApiError && error.status === 401;

export const session = new Session();
