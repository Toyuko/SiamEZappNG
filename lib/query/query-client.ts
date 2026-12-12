import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '../api';

const MAX_RETRIES = 2;

/**
 * Retry only failures that can succeed on a second attempt: network errors,
 * timeouts (status 0), rate limits and 5xx. 4xx responses are final.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) {
    return false;
  }
  if (error instanceof ApiError) {
    if (error.name === 'AbortError') {
      return false;
    }
    return error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500;
  }
  return true;
}

/** Exponential backoff: 1 s, 2 s, capped at 8 s. */
export function retryDelay(attempt: number) {
  return Math.min(1_000 * 2 ** attempt, 8_000);
}

export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Keep unused data for 10 minutes so back-navigation renders instantly.
        gcTime: 10 * 60_000,
        retry: shouldRetryQuery,
        retryDelay,
        // Show cached data offline instead of an error screen; refetch when back online.
        networkMode: 'offlineFirst',
        refetchOnReconnect: true,
        refetchOnWindowFocus: true,
      },
      mutations: {
        retry: false,
        networkMode: 'online',
      },
    },
  });
}

let appQueryClient: QueryClient | null = null;

export function getAppQueryClient() {
  if (!appQueryClient) {
    appQueryClient = createAppQueryClient();
  }
  return appQueryClient;
}

/** Test helper — do not use in app code. */
export function resetAppQueryClientForTests() {
  appQueryClient?.clear();
  appQueryClient = null;
}
