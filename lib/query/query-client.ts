import { QueryClient } from '@tanstack/react-query';

export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Lists/catalogs stay fresh briefly; avoid burst refetch when switching tabs.
        staleTime: 60_000,
        gcTime: 30 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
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
