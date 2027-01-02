import { ApiError } from '../api';
import type { AuthUser } from '../../store/auth-store';

export type BootstrapOutcome =
  | { kind: 'signed-out' }
  /** Token verified with the server. */
  | { kind: 'verified'; token: string; user: AuthUser }
  /** Server unreachable — keep the session on the cached profile and verify later. */
  | { kind: 'unverified'; token: string; user: AuthUser }
  /** Server rejected the token — the session must end. */
  | { kind: 'rejected' };

type Deps = {
  getToken: () => Promise<string | null>;
  getMe: (token: string) => Promise<AuthUser>;
  getCachedUser: () => Promise<AuthUser | null>;
};

/** Only an explicit auth rejection ends a session; network/5xx failures never do. */
export function isAuthRejection(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

/**
 * Decide how to restore a session at cold start.
 *
 * Previously any `getMe` failure (timeout, DNS, 5xx) wiped the token, so
 * opening the app offline logged customers out and deleted their drafts.
 */
export async function resolveBootstrap({ getToken, getMe, getCachedUser }: Deps): Promise<BootstrapOutcome> {
  const token = await getToken();
  if (!token) {
    return { kind: 'signed-out' };
  }
  try {
    const user = await getMe(token);
    return { kind: 'verified', token, user };
  } catch (error) {
    if (isAuthRejection(error)) {
      return { kind: 'rejected' };
    }
    const cached = await getCachedUser();
    // No cached profile (first launch after upgrade): keep the token with a
    // minimal identity; the profile refreshes as soon as the network returns,
    // and any 401 from a later request still ends the session.
    return { kind: 'unverified', token, user: cached ?? { id: '', email: '' } };
  }
}
