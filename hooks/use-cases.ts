import { useQuery } from '@tanstack/react-query';

import { getMyCases } from '../features/cases/cases.api';
import { useSessionQueryEnabled } from './use-session-query-enabled';

export const CASES_QUERY_KEY = ['my-cases'] as const;

export function useCases() {
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: CASES_QUERY_KEY,
    queryFn: ({ signal }) => getMyCases({ signal }),
    enabled,
    // Case status changes are staff-driven and infrequent; refetch on focus/reconnect covers freshness.
    staleTime: 60_000,
  });
}
