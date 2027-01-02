import { describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/config', () => ({ appConfig: { apiUrl: 'https://example.com' } }));
vi.mock('../../lib/auth/token', () => ({ getToken: vi.fn(async () => null), removeToken: vi.fn() }));

import { ApiError } from '../../lib/api';
import { resolveBootstrap } from '../../lib/session/bootstrap-session';

const user = { id: 'u1', email: 'a@b.co', name: 'Ann' };

describe('resolveBootstrap', () => {
  it('is signed out without a stored token', async () => {
    const getMe = vi.fn();
    const outcome = await resolveBootstrap({ getToken: async () => null, getMe, getCachedUser: async () => null });
    expect(outcome).toEqual({ kind: 'signed-out' });
    expect(getMe).not.toHaveBeenCalled();
  });

  it('verifies the token with the server', async () => {
    const outcome = await resolveBootstrap({
      getToken: async () => 'jwt',
      getMe: async () => user,
      getCachedUser: async () => null,
    });
    expect(outcome).toEqual({ kind: 'verified', token: 'jwt', user });
  });

  it('rejects only on 401/403', async () => {
    for (const status of [401, 403]) {
      const outcome = await resolveBootstrap({
        getToken: async () => 'jwt',
        getMe: async () => {
          throw new ApiError('nope', status, null);
        },
        getCachedUser: async () => user,
      });
      expect(outcome).toEqual({ kind: 'rejected' });
    }
  });

  it('keeps the session on the cached profile when the network fails (regression: offline logout)', async () => {
    const outcome = await resolveBootstrap({
      getToken: async () => 'jwt',
      getMe: async () => {
        throw new ApiError('Request timed out. Please try again.', 0, null);
      },
      getCachedUser: async () => user,
    });
    expect(outcome).toEqual({ kind: 'unverified', token: 'jwt', user });
  });

  it('keeps the session on a 5xx even without a cached profile', async () => {
    const outcome = await resolveBootstrap({
      getToken: async () => 'jwt',
      getMe: async () => {
        throw new ApiError('Server error', 503, null);
      },
      getCachedUser: async () => null,
    });
    expect(outcome.kind).toBe('unverified');
  });
});
