import { describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/config', () => ({ appConfig: { apiUrl: 'https://example.com' } }));
vi.mock('../../lib/auth/token', () => ({ getToken: vi.fn(async () => null), removeToken: vi.fn() }));

import { ApiError } from '../../lib/api';
import { retryDelay, shouldRetryQuery } from '../../lib/query/query-client';

describe('shouldRetryQuery', () => {
  it('retries network failures, timeouts, 429 and 5xx', () => {
    for (const status of [0, 408, 429, 500, 503]) {
      expect(shouldRetryQuery(0, new ApiError('x', status, null))).toBe(true);
    }
  });

  it('never retries client errors', () => {
    for (const status of [400, 401, 403, 404, 422]) {
      expect(shouldRetryQuery(0, new ApiError('x', status, null))).toBe(false);
    }
  });

  it('does not retry caller cancellations', () => {
    const cancelled = new ApiError('Request cancelled', 0, null);
    cancelled.name = 'AbortError';
    expect(shouldRetryQuery(0, cancelled)).toBe(false);
  });

  it('stops after two retries', () => {
    expect(shouldRetryQuery(2, new ApiError('x', 503, null))).toBe(false);
  });

  it('backs off exponentially with a cap', () => {
    expect([0, 1, 2, 5].map(retryDelay)).toEqual([1_000, 2_000, 4_000, 8_000]);
  });
});
